-- ============================================================
-- Migration: Sistema de Invitaciones para Administradores
-- Ejecutar en Supabase SQL Editor (Cloud View > Run SQL)
-- ============================================================

-- 1. Tabla de invitaciones
CREATE TABLE IF NOT EXISTS public.invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token UUID UNIQUE NOT NULL DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  rol TEXT NOT NULL CHECK (rol IN ('admin', 'viewer')),
  copropiedad_id UUID NOT NULL REFERENCES public.copropiedades(id) ON DELETE CASCADE,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  used BOOLEAN NOT NULL DEFAULT false,
  used_at TIMESTAMPTZ,
  used_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '7 days'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;

-- RLS: Solo super_admin puede ver/crear invitaciones
CREATE POLICY "super_admin_select_invitations"
  ON public.invitations FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "super_admin_insert_invitations"
  ON public.invitations FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "super_admin_update_invitations"
  ON public.invitations FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'::app_role));

-- 2. RPC: create_invitation (solo super_admin)
CREATE OR REPLACE FUNCTION public.create_invitation(
  p_email TEXT,
  p_rol TEXT,
  p_copropiedad_id UUID
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_token UUID;
  v_id UUID;
BEGIN
  -- Validar que el caller sea super_admin
  IF NOT public.has_role(auth.uid(), 'super_admin'::app_role) THEN
    RETURN json_build_object('error', 'No autorizado');
  END IF;

  -- Validar rol
  IF p_rol NOT IN ('admin', 'viewer') THEN
    RETURN json_build_object('error', 'Rol inválido. Use admin o viewer.');
  END IF;

  -- Verificar que no exista invitación pendiente para ese email
  IF EXISTS (
    SELECT 1 FROM public.invitations
    WHERE email = lower(p_email)
      AND used = false
      AND expires_at > now()
  ) THEN
    RETURN json_build_object('error', 'Ya existe una invitación pendiente para este email.');
  END IF;

  -- Crear invitación
  INSERT INTO public.invitations (email, rol, copropiedad_id, created_by)
  VALUES (lower(p_email), p_rol, p_copropiedad_id, auth.uid())
  RETURNING id, token INTO v_id, v_token;

  RETURN json_build_object(
    'ok', true,
    'token', v_token::text,
    'invitation_id', v_id::text
  );
END;
$$;

-- 3. RPC: validate_invitation_token (acceso anónimo)
CREATE OR REPLACE FUNCTION public.validate_invitation_token(p_token UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_inv RECORD;
BEGIN
  SELECT i.*, c.nombre AS copropiedad_nombre
  INTO v_inv
  FROM public.invitations i
  JOIN public.copropiedades c ON c.id = i.copropiedad_id
  WHERE i.token = p_token;

  IF NOT FOUND THEN
    RETURN json_build_object('valid', false, 'error', 'Token no encontrado');
  END IF;

  IF v_inv.used THEN
    RETURN json_build_object('valid', false, 'error', 'Esta invitación ya fue utilizada');
  END IF;

  IF v_inv.expires_at < now() THEN
    RETURN json_build_object('valid', false, 'error', 'Esta invitación ha expirado');
  END IF;

  RETURN json_build_object(
    'valid', true,
    'email', v_inv.email,
    'rol', v_inv.rol,
    'copropiedad_id', v_inv.copropiedad_id::text,
    'copropiedad_nombre', v_inv.copropiedad_nombre
  );
END;
$$;

-- Permitir acceso anónimo a validate_invitation_token
GRANT EXECUTE ON FUNCTION public.validate_invitation_token(UUID) TO anon;
GRANT EXECUTE ON FUNCTION public.validate_invitation_token(UUID) TO authenticated;

-- 4. RPC: accept_invitation (usuario autenticado)
CREATE OR REPLACE FUNCTION public.accept_invitation(
  p_token UUID,
  p_nombre_completo TEXT,
  p_telefono TEXT DEFAULT NULL,
  p_cargo TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_inv RECORD;
  v_user_email TEXT;
BEGIN
  -- Obtener email del usuario autenticado
  SELECT email INTO v_user_email FROM auth.users WHERE id = auth.uid();

  -- Buscar invitación válida
  SELECT * INTO v_inv
  FROM public.invitations
  WHERE token = p_token AND used = false AND expires_at > now();

  IF NOT FOUND THEN
    RETURN json_build_object('ok', false, 'error', 'Invitación inválida o expirada');
  END IF;

  -- Verificar que el email coincida
  IF lower(v_user_email) != lower(v_inv.email) THEN
    RETURN json_build_object('ok', false, 'error', 'El email de tu cuenta no coincide con la invitación');
  END IF;

  -- Marcar invitación como usada
  UPDATE public.invitations
  SET used = true, used_at = now(), used_by = auth.uid()
  WHERE id = v_inv.id;

  -- Actualizar user_profiles
  UPDATE public.user_profiles
  SET nombre_completo = p_nombre_completo,
      telefono = p_telefono,
      cargo = p_cargo,
      onboarding_completado = true,
      copropiedad_id = v_inv.copropiedad_id
  WHERE user_id = auth.uid();

  -- Asegurar que user_roles tenga el rol correcto
  INSERT INTO public.user_roles (user_id, role)
  VALUES (auth.uid(), v_inv.rol::app_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN json_build_object('ok', true);
END;
$$;

-- 5. Actualizar trigger handle_new_user para manejar invitaciones
-- NOTA: Revisa tu trigger actual y agrega esta lógica al final del bloque:
/*
  -- Verificar si hay invitación pendiente para este email
  DECLARE v_inv RECORD;
  BEGIN
    SELECT * INTO v_inv
    FROM public.invitations
    WHERE email = lower(NEW.email) AND used = false AND expires_at > now()
    LIMIT 1;

    IF FOUND THEN
      -- Asignar copropiedad de la invitación
      UPDATE public.user_profiles
      SET copropiedad_id = v_inv.copropiedad_id
      WHERE user_id = NEW.id;

      -- Asignar rol de la invitación
      INSERT INTO public.user_roles (user_id, role)
      VALUES (NEW.id, v_inv.rol::app_role)
      ON CONFLICT (user_id, role) DO NOTHING;
    END IF;
  END;
*/

-- 6. Índices para rendimiento
CREATE INDEX IF NOT EXISTS idx_invitations_token ON public.invitations(token);
CREATE INDEX IF NOT EXISTS idx_invitations_email ON public.invitations(email);
CREATE INDEX IF NOT EXISTS idx_invitations_used ON public.invitations(used) WHERE used = false;
