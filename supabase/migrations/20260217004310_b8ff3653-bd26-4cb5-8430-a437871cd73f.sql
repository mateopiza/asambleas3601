
-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
-- MIGRACIÓN CONSOLIDADA ASAMBLEA 360
-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS "pgcrypto" SCHEMA extensions;

-- 2. ENUMS
DO $$ BEGIN CREATE TYPE public.app_role AS ENUM ('super_admin', 'admin', 'viewer'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE public.estado_asamblea AS ENUM ('CONVOCADA', 'EN_SESION', 'CERRADA', 'CANCELADA'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE public.estado_pregunta AS ENUM ('Borrador', 'Activa', 'Cerrada'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE public.tipo_calculo_voto AS ENUM ('NOMINAL', 'COEFICIENTE'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE public.tipo_usuario_censo AS ENUM ('propietario', 'delegado'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE public.estado_acreditacion AS ENUM ('sin_acreditar', 'acreditado', 'pendiente_otp', 'datos_incorrectos'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE public.origen_voto AS ENUM ('CONFIRMADO', 'ABSTENCION_AUTO'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE public.nivel_soporte AS ENUM ('NORMAL', 'URGENTE'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE public.estado_ticket AS ENUM ('ABIERTO', 'EN_PROCESO', 'CERRADO'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE public.estado_dlq AS ENUM ('pending', 'retrying', 'scheduled_retry', 'resolved', 'discarded', 'manual_review_required'); EXCEPTION WHEN duplicate_object THEN null; END $$;

-- 3. TABLAS CORE

-- 3.1 COPROPIEDADES
CREATE TABLE IF NOT EXISTS public.copropiedades (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre TEXT NOT NULL,
    nit TEXT,
    direccion TEXT,
    ciudad TEXT DEFAULT 'Colombia',
    telefono_admin TEXT,
    email_admin TEXT,
    logo_url TEXT,
    activo BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 3.2 ASAMBLEAS
CREATE TABLE IF NOT EXISTS public.asambleas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    copropiedad_id UUID NOT NULL REFERENCES public.copropiedades(id) ON DELETE CASCADE,
    nombre_evento TEXT NOT NULL,
    fecha_hora_inicio TIMESTAMPTZ NOT NULL,
    fecha_hora_fin TIMESTAMPTZ,
    estado public.estado_asamblea DEFAULT 'CONVOCADA',
    nit_copropiedad TEXT,
    admin_nombre TEXT NOT NULL,
    admin_email TEXT NOT NULL,
    admin_telefono TEXT,
    url_documentacion TEXT,
    template_hsm_id TEXT,
    salt_hash TEXT,
    asamblea_uuid UUID DEFAULT gen_random_uuid(),
    total_unidades INTEGER DEFAULT 0,
    quorum_minimo_pct NUMERIC(5,2) DEFAULT 50.00,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 3.3 UNIDADES
CREATE TABLE IF NOT EXISTS public.unidades (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    copropiedad_id UUID NOT NULL REFERENCES public.copropiedades(id) ON DELETE CASCADE,
    codigo TEXT NOT NULL,
    nombre_unidad TEXT,
    tipo TEXT DEFAULT 'apartamento' CHECK (tipo IN ('apartamento', 'penthouse', 'local_comercial', 'parqueadero', 'deposito', 'oficina')),
    propietario_nombre TEXT NOT NULL,
    propietario_telefono TEXT,
    propietario_email TEXT,
    celular_propietario TEXT,
    email_propietario TEXT,
    coeficiente NUMERIC(10,4) DEFAULT 1.0000 NOT NULL,
    activo BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(copropiedad_id, codigo)
);

-- 3.4 PARTICIPANTES_ASAMBLEA
CREATE TABLE IF NOT EXISTS public.participantes_asamblea (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asamblea_id UUID NOT NULL REFERENCES public.asambleas(id) ON DELETE CASCADE,
    unidad_id UUID REFERENCES public.unidades(id) ON DELETE SET NULL,
    codigo_acceso VARCHAR(5) UNIQUE CHECK (codigo_acceso ~ '^[A-Z0-9]{5}$'),
    telefono_id TEXT,
    telefono_vinculado TEXT,
    nombre_completo TEXT,
    nombre_unidad TEXT,
    coeficiente NUMERIC(10,4) DEFAULT 1.0,
    cedula_propietario TEXT,
    tipo_persona public.tipo_usuario_censo DEFAULT 'propietario',
    tipo_usuario TEXT CHECK (tipo_usuario IN ('PROPIETARIO', 'DELEGADO')),
    es_delegado BOOLEAN DEFAULT false,
    estado_acreditacion public.estado_acreditacion DEFAULT 'sin_acreditar',
    fecha_acreditacion TIMESTAMPTZ,
    email_acreditacion TEXT,
    email_confirmado BOOLEAN DEFAULT false,
    email_token TEXT UNIQUE DEFAULT encode(extensions.gen_random_bytes(32), 'hex'),
    email_token_expires_at TIMESTAMPTZ,
    celular_confirmado BOOLEAN DEFAULT false,
    celular_otp VARCHAR(6),
    celular_otp_expires_at TIMESTAMPTZ,
    celular_intentos_otp INTEGER DEFAULT 0,
    qr_token TEXT UNIQUE DEFAULT encode(extensions.gen_random_bytes(32), 'hex'),
    qr_generado BOOLEAN DEFAULT false,
    qr_generado_at TIMESTAMPTZ,
    qr_invalidado BOOLEAN DEFAULT false,
    qr_escaneado_presencial BOOLEAN DEFAULT false,
    bloqueado_por_delegacion BOOLEAN DEFAULT false,
    delegacion_tipo TEXT CHECK (delegacion_tipo IN ('DIGITAL', 'PRESENCIAL')),
    delegacion_pendiente BOOLEAN DEFAULT false,
    delegado_nombre TEXT,
    delegado_telefono TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_participantes_asamblea_id ON public.participantes_asamblea(asamblea_id);
CREATE INDEX IF NOT EXISTS idx_participantes_unidad_id ON public.participantes_asamblea(unidad_id);
CREATE INDEX IF NOT EXISTS idx_participantes_telefono ON public.participantes_asamblea(telefono_vinculado) WHERE telefono_vinculado IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_participantes_codigo ON public.participantes_asamblea(codigo_acceso) WHERE codigo_acceso IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_participantes_qr_token ON public.participantes_asamblea(qr_token) WHERE qr_token IS NOT NULL;

-- 3.5 PREGUNTAS
CREATE TABLE IF NOT EXISTS public.preguntas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asamblea_id UUID NOT NULL REFERENCES public.asambleas(id) ON DELETE CASCADE,
    texto TEXT NOT NULL,
    descripcion TEXT,
    opciones_json JSONB DEFAULT '["SI", "NO", "ABSTENCION"]'::jsonb,
    orden INTEGER DEFAULT 0,
    ronda_numero INTEGER DEFAULT 1,
    tipo_calculo public.tipo_calculo_voto DEFAULT 'NOMINAL',
    duracion_minutos INTEGER,
    estado public.estado_pregunta DEFAULT 'Borrador',
    fecha_apertura TIMESTAMPTZ,
    fecha_cierre_ronda TIMESTAMPTZ,
    visible_en_proyeccion BOOLEAN DEFAULT true,
    creado_por TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_preguntas_asamblea ON public.preguntas(asamblea_id);
CREATE INDEX IF NOT EXISTS idx_preguntas_orden ON public.preguntas(asamblea_id, orden);
CREATE INDEX IF NOT EXISTS idx_preguntas_estado ON public.preguntas(estado) WHERE estado = 'Activa';

-- 3.6 REGISTRO_VOTOS
CREATE TABLE IF NOT EXISTS public.registro_votos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    voto_uuid UUID UNIQUE DEFAULT gen_random_uuid(),
    pregunta_id UUID NOT NULL REFERENCES public.preguntas(id) ON DELETE CASCADE,
    participante_id UUID NOT NULL REFERENCES public.participantes_asamblea(id) ON DELETE CASCADE,
    valor_voto TEXT NOT NULL CHECK (valor_voto IN ('SI', 'NO', 'ABSTENCION')),
    peso_aplicado NUMERIC(10,4) DEFAULT 1.0,
    coeficiente_momento NUMERIC(10,4),
    tipo_calculo TEXT,
    origen_voto public.origen_voto DEFAULT 'CONFIRMADO',
    es_abstencion_automatica BOOLEAN DEFAULT false,
    hash_seguridad TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(pregunta_id, participante_id)
);

CREATE INDEX IF NOT EXISTS idx_votos_pregunta ON public.registro_votos(pregunta_id);
CREATE INDEX IF NOT EXISTS idx_votos_participante ON public.registro_votos(participante_id);
CREATE INDEX IF NOT EXISTS idx_votos_valor ON public.registro_votos(pregunta_id, valor_voto);

-- 3.7 DELEGACIONES
CREATE TABLE IF NOT EXISTS public.delegaciones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asamblea_id UUID NOT NULL REFERENCES public.asambleas(id) ON DELETE CASCADE,
    copropiedad_id UUID REFERENCES public.copropiedades(id) ON DELETE SET NULL,
    propietario_participante_id UUID NOT NULL REFERENCES public.participantes_asamblea(id) ON DELETE CASCADE,
    delegado_participante_id UUID REFERENCES public.participantes_asamblea(id) ON DELETE SET NULL,
    nombre_delegado TEXT,
    cedula_delegado TEXT,
    correo_delegado TEXT,
    celular_delegado TEXT,
    cupo INTEGER,
    coeficiente NUMERIC(10,4),
    tipo TEXT CHECK (tipo IN ('DIGITAL', 'PRESENCIAL')),
    estado TEXT DEFAULT 'PENDIENTE' CHECK (estado IN ('PENDIENTE', 'CONFIRMADO', 'RECHAZADO')),
    documento_enviado_at TIMESTAMPTZ,
    documento_confirmado_at TIMESTAMPTZ,
    notas_admin TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_delegaciones_asamblea ON public.delegaciones(asamblea_id);
CREATE INDEX IF NOT EXISTS idx_delegaciones_estado ON public.delegaciones(estado);
CREATE INDEX IF NOT EXISTS idx_delegaciones_propietario ON public.delegaciones(propietario_participante_id);

-- 4. TABLAS DE BACKEND

-- 4.1 SESIONES_ACTIVAS
CREATE TABLE IF NOT EXISTS public.sesiones_activas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    participante_id UUID UNIQUE NOT NULL REFERENCES public.participantes_asamblea(id) ON DELETE CASCADE,
    telefono TEXT NOT NULL,
    fecha_ultimo_acceso TIMESTAMPTZ DEFAULT now(),
    var_acceso_valido BOOLEAN DEFAULT true,
    primera_vez BOOLEAN DEFAULT true,
    habeas_data_aceptado BOOLEAN DEFAULT false,
    habeas_data_timestamp TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sesiones_telefono ON public.sesiones_activas(telefono);
CREATE INDEX IF NOT EXISTS idx_sesiones_validas ON public.sesiones_activas(fecha_ultimo_acceso) WHERE var_acceso_valido = true;

-- 4.2 MESSAGE_QUEUE
CREATE TABLE IF NOT EXISTS public.message_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    telefono TEXT NOT NULL,
    mensaje TEXT,
    tipo_mensaje TEXT DEFAULT 'text',
    audio_id TEXT,
    audio_transcrito TEXT,
    message_id TEXT UNIQUE,
    nombre_contacto TEXT,
    timestamp_origen BIGINT,
    estado TEXT DEFAULT 'pending' CHECK (estado IN ('pending', 'processing', 'done', 'error')),
    intento INTEGER DEFAULT 0,
    error_msg TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    procesado_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_queue_estado ON public.message_queue(estado, created_at);
CREATE INDEX IF NOT EXISTS idx_queue_telefono ON public.message_queue(telefono);

-- 4.3 DEAD_LETTER_QUEUE
CREATE TABLE IF NOT EXISTS public.dead_letter_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message_id TEXT,
    telefono TEXT,
    payload_json JSONB NOT NULL,
    error_type TEXT,
    error_message TEXT,
    error_stack TEXT,
    retry_count INTEGER DEFAULT 0,
    max_retries INTEGER DEFAULT 5,
    context_json JSONB DEFAULT '{}'::jsonb,
    status public.estado_dlq DEFAULT 'pending',
    scheduled_retry_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_dlq_status ON public.dead_letter_queue(status, scheduled_retry_at);

-- 4.4 CONVERSATIONS_HISTORY (without vector for now)
CREATE TABLE IF NOT EXISTS public.conversations_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    telefono TEXT NOT NULL,
    participante_id UUID REFERENCES public.participantes_asamblea(id) ON DELETE SET NULL,
    mensaje_usuario TEXT NOT NULL,
    respuesta_vera TEXT NOT NULL,
    intencion TEXT,
    tokens_usados INTEGER,
    modelo_llm TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_conversations_telefono ON public.conversations_history(telefono);
CREATE INDEX IF NOT EXISTS idx_conversations_participante ON public.conversations_history(participante_id) WHERE participante_id IS NOT NULL;

-- 4.5 DOCUMENTOS_ASAMBLEA (without vector for now)
CREATE TABLE IF NOT EXISTS public.documentos_asamblea (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asamblea_id UUID NOT NULL REFERENCES public.asambleas(id) ON DELETE CASCADE,
    tipo_documento TEXT CHECK (tipo_documento IN ('agenda', 'presupuesto', 'reglamento', 'acta_anterior', 'convocatoria', 'otro')),
    titulo TEXT NOT NULL,
    url_publica TEXT,
    contenido TEXT NOT NULL,
    contenido_texto TEXT,
    metadata_json JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_docs_asamblea ON public.documentos_asamblea(asamblea_id);
CREATE INDEX IF NOT EXISTS idx_docs_tipo ON public.documentos_asamblea(tipo_documento);

-- 4.6 USER_LOCKS
CREATE TABLE IF NOT EXISTS public.user_locks (
    telefono TEXT PRIMARY KEY,
    locked BOOLEAN DEFAULT false,
    locked_at TIMESTAMPTZ,
    queue_item_id UUID,
    expires_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_locks_expires ON public.user_locks(expires_at) WHERE locked = true;

-- 5. TABLAS DE GESTIÓN Y AUDITORÍA

-- 5.1 SOPORTE_TICKETS
CREATE TABLE IF NOT EXISTS public.soporte_tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    telefono TEXT,
    participante_id UUID REFERENCES public.participantes_asamblea(id) ON DELETE SET NULL,
    asamblea_id UUID REFERENCES public.asambleas(id) ON DELETE SET NULL,
    copropiedad_id UUID REFERENCES public.copropiedades(id) ON DELETE SET NULL,
    asunto TEXT NOT NULL,
    descripcion TEXT,
    prioridad TEXT DEFAULT 'media' CHECK (prioridad IN ('baja', 'media', 'alta')),
    estado TEXT DEFAULT 'abierto' CHECK (estado IN ('abierto', 'en_proceso', 'cerrado')),
    asignado_a TEXT,
    notas_internas TEXT,
    resuelto_por TEXT,
    cerrado_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tickets_estado ON public.soporte_tickets(estado);
CREATE INDEX IF NOT EXISTS idx_tickets_copropiedad ON public.soporte_tickets(copropiedad_id);

-- 5.2 AUDIT_LOGS
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    accion TEXT NOT NULL,
    entidad TEXT,
    entidad_id UUID,
    asamblea_id UUID,
    copropiedad_id UUID REFERENCES public.copropiedades(id) ON DELETE SET NULL,
    participante_id UUID,
    usuario_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    telefono TEXT,
    datos_json JSONB DEFAULT '{}'::jsonb,
    ip_origen TEXT,
    user_agent TEXT,
    nivel TEXT DEFAULT 'INFO' CHECK (nivel IN ('INFO', 'WARNING', 'ERROR', 'CRITICAL')),
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_accion ON public.audit_logs(accion);
CREATE INDEX IF NOT EXISTS idx_audit_asamblea ON public.audit_logs(asamblea_id) WHERE asamblea_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_audit_copropiedad ON public.audit_logs(copropiedad_id) WHERE copropiedad_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_audit_created ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_user ON public.audit_logs(usuario_id) WHERE usuario_id IS NOT NULL;

-- 6. USER_PROFILES
CREATE TABLE IF NOT EXISTS public.user_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    nombre_completo TEXT,
    telefono TEXT,
    cargo TEXT,
    avatar_url TEXT,
    rol TEXT DEFAULT 'admin' CHECK (rol IN ('super_admin', 'admin', 'viewer')),
    copropiedad_id UUID REFERENCES public.copropiedades(id) ON DELETE SET NULL,
    onboarding_completado BOOLEAN DEFAULT false,
    invitado_por UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    activo BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_copropiedad ON public.user_profiles(copropiedad_id) WHERE copropiedad_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_profiles_rol ON public.user_profiles(rol);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.user_profiles(email);

-- 6.2 INVITATIONS
CREATE TABLE IF NOT EXISTS public.invitations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    token UUID UNIQUE DEFAULT gen_random_uuid(),
    email TEXT NOT NULL,
    rol public.app_role DEFAULT 'admin',
    copropiedad_id UUID NOT NULL REFERENCES public.copropiedades(id) ON DELETE CASCADE,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    used BOOLEAN DEFAULT false,
    used_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ DEFAULT (now() + interval '7 days'),
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_invitations_token ON public.invitations(token) WHERE used = false;
CREATE INDEX IF NOT EXISTS idx_invitations_email ON public.invitations(email);

-- 6.3 USER_ROLES (separate table for role checking)
CREATE TABLE IF NOT EXISTS public.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    role public.app_role NOT NULL,
    copropiedad_id UUID REFERENCES public.copropiedades(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(user_id, role)
);

-- 7. VIEWS

CREATE OR REPLACE VIEW public.preguntas_con_resultados AS
SELECT 
    p.id AS pregunta_id, p.asamblea_id, p.texto, p.estado, p.tipo_calculo, p.opciones_json,
    p.fecha_apertura, p.fecha_cierre_ronda, p.orden, p.visible_en_proyeccion,
    COALESCE(SUM(CASE WHEN rv.valor_voto = 'SI' THEN 1 ELSE 0 END), 0)::INTEGER AS votos_si,
    COALESCE(SUM(CASE WHEN rv.valor_voto = 'NO' THEN 1 ELSE 0 END), 0)::INTEGER AS votos_no,
    COALESCE(SUM(CASE WHEN rv.valor_voto = 'ABSTENCION' THEN 1 ELSE 0 END), 0)::INTEGER AS votos_abstencion,
    COUNT(rv.id)::INTEGER AS total_votos,
    COALESCE(SUM(CASE WHEN rv.valor_voto = 'SI' THEN rv.peso_aplicado ELSE 0 END), 0) AS peso_si,
    COALESCE(SUM(CASE WHEN rv.valor_voto = 'NO' THEN rv.peso_aplicado ELSE 0 END), 0) AS peso_no,
    COALESCE(SUM(CASE WHEN rv.valor_voto = 'ABSTENCION' THEN rv.peso_aplicado ELSE 0 END), 0) AS peso_abstencion,
    COALESCE(SUM(rv.peso_aplicado), 0) AS peso_total,
    CASE WHEN p.fecha_cierre_ronda IS NULL OR p.estado != 'Activa' THEN 0
         ELSE GREATEST(0, EXTRACT(EPOCH FROM (p.fecha_cierre_ronda - NOW())))::INTEGER END AS segundos_restantes,
    a.nombre_evento AS nombre_asamblea, c.nombre AS nombre_edificio, c.id AS copropiedad_id
FROM public.preguntas p
JOIN public.asambleas a ON p.asamblea_id = a.id
JOIN public.copropiedades c ON a.copropiedad_id = c.id
LEFT JOIN public.registro_votos rv ON p.id = rv.pregunta_id
GROUP BY p.id, p.asamblea_id, p.texto, p.estado, p.tipo_calculo, p.opciones_json,
         p.fecha_apertura, p.fecha_cierre_ronda, p.orden, p.visible_en_proyeccion,
         a.nombre_evento, c.nombre, c.id;

-- 8. FUNCTIONS

-- 8.1 get_my_profile
CREATE OR REPLACE FUNCTION public.get_my_profile()
RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_result JSON;
BEGIN
    SELECT json_build_object(
        'user_id', up.id, 'email', up.email, 'nombre_completo', up.nombre_completo,
        'telefono', up.telefono, 'cargo', up.cargo, 'rol', up.rol,
        'copropiedad_id', up.copropiedad_id, 'copropiedad_nombre', c.nombre,
        'onboarding_completado', up.onboarding_completado, 'activo', up.activo,
        'avatar_url', up.avatar_url
    ) INTO v_result
    FROM public.user_profiles up
    LEFT JOIN public.copropiedades c ON c.id = up.copropiedad_id
    WHERE up.id = auth.uid();
    RETURN v_result;
END; $$;

-- 8.2 has_role
CREATE OR REPLACE FUNCTION public.has_role(user_id UUID, required_role public.app_role)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.user_profiles 
        WHERE id = user_id AND rol::text = required_role::text AND activo = true
    );
END; $$;

-- 8.3 complete_onboarding
CREATE OR REPLACE FUNCTION public.complete_onboarding(
    p_nombre_completo TEXT, p_telefono TEXT DEFAULT NULL, p_cargo TEXT DEFAULT NULL,
    p_copropiedad_nit TEXT DEFAULT NULL, p_copropiedad_direccion TEXT DEFAULT NULL,
    p_copropiedad_email_contacto TEXT DEFAULT NULL
) RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_user_id UUID; v_copropiedad_id UUID;
BEGIN
    v_user_id := auth.uid();
    SELECT copropiedad_id INTO v_copropiedad_id FROM public.user_profiles WHERE id = v_user_id;
    UPDATE public.user_profiles SET nombre_completo = p_nombre_completo, telefono = p_telefono,
        cargo = p_cargo, onboarding_completado = true, updated_at = NOW() WHERE id = v_user_id;
    IF v_copropiedad_id IS NOT NULL THEN
        UPDATE public.copropiedades SET nit = COALESCE(p_copropiedad_nit, nit),
            direccion = COALESCE(p_copropiedad_direccion, direccion),
            email_admin = COALESCE(p_copropiedad_email_contacto, email_admin), updated_at = NOW()
        WHERE id = v_copropiedad_id;
    END IF;
    INSERT INTO public.audit_logs (accion, usuario_id, copropiedad_id, datos_json)
    VALUES ('ONBOARDING_DONE', v_user_id, v_copropiedad_id, json_build_object('nombre', p_nombre_completo, 'cargo', p_cargo));
    RETURN json_build_object('success', true);
END; $$;

-- 8.4 create_invitation
CREATE OR REPLACE FUNCTION public.create_invitation(p_email TEXT, p_rol public.app_role, p_copropiedad_id UUID)
RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_token UUID; v_invitation_id UUID;
BEGIN
    IF NOT public.has_role(auth.uid(), 'super_admin') THEN RETURN json_build_object('error', 'No autorizado'); END IF;
    INSERT INTO public.invitations (email, rol, copropiedad_id, created_by)
    VALUES (p_email, p_rol, p_copropiedad_id, auth.uid()) RETURNING token, id INTO v_token, v_invitation_id;
    INSERT INTO public.audit_logs (accion, usuario_id, copropiedad_id, datos_json)
    VALUES ('INVITE_ADMIN', auth.uid(), p_copropiedad_id, json_build_object('email', p_email, 'rol', p_rol, 'invitation_id', v_invitation_id));
    RETURN json_build_object('ok', true, 'token', v_token, 'invitation_id', v_invitation_id);
END; $$;

-- 8.5 validate_invitation_token
CREATE OR REPLACE FUNCTION public.validate_invitation_token(p_token UUID)
RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_result JSON;
BEGIN
    SELECT json_build_object('valid', true, 'email', i.email, 'rol', i.rol, 'copropiedad_id', i.copropiedad_id, 'copropiedad_nombre', c.nombre)
    INTO v_result FROM public.invitations i JOIN public.copropiedades c ON c.id = i.copropiedad_id
    WHERE i.token = p_token AND i.used = false AND i.expires_at > NOW();
    IF v_result IS NULL THEN RETURN json_build_object('valid', false, 'error', 'Token inválido o expirado'); END IF;
    RETURN v_result;
END; $$;

-- 8.6 accept_invitation
CREATE OR REPLACE FUNCTION public.accept_invitation(p_token UUID, p_nombre_completo TEXT, p_telefono TEXT DEFAULT NULL, p_cargo TEXT DEFAULT NULL)
RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_invitation RECORD;
BEGIN
    SELECT * INTO v_invitation FROM public.invitations WHERE token = p_token AND used = false AND expires_at > NOW();
    IF v_invitation IS NULL THEN RETURN json_build_object('ok', false, 'error', 'Token inválido o expirado'); END IF;
    UPDATE public.invitations SET used = true, used_at = NOW() WHERE id = v_invitation.id;
    UPDATE public.user_profiles SET nombre_completo = p_nombre_completo, telefono = p_telefono, cargo = p_cargo,
        rol = v_invitation.rol::text, copropiedad_id = v_invitation.copropiedad_id, onboarding_completado = true,
        invitado_por = v_invitation.created_by, updated_at = NOW() WHERE id = auth.uid();
    RETURN json_build_object('ok', true);
END; $$;

-- 8.7 list_admins
CREATE OR REPLACE FUNCTION public.list_admins()
RETURNS TABLE (user_id UUID, email TEXT, nombre_completo TEXT, rol TEXT, copropiedad_id UUID, copropiedad_nombre TEXT, onboarding_completado BOOLEAN, activo BOOLEAN, created_at TIMESTAMPTZ)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF NOT public.has_role(auth.uid(), 'super_admin') THEN RAISE EXCEPTION 'No autorizado'; END IF;
    RETURN QUERY SELECT up.id, up.email, up.nombre_completo, up.rol, up.copropiedad_id, c.nombre, up.onboarding_completado, up.activo, up.created_at
    FROM public.user_profiles up LEFT JOIN public.copropiedades c ON c.id = up.copropiedad_id ORDER BY up.created_at DESC;
END; $$;

-- 8.8 cerrar_ronda_con_abstenciones
CREATE OR REPLACE FUNCTION public.cerrar_ronda_con_abstenciones(p_pregunta_id UUID)
RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_asamblea_id UUID; v_tipo_calculo TEXT; v_participante RECORD; v_count INTEGER := 0;
BEGIN
    SELECT asamblea_id, tipo_calculo::text INTO v_asamblea_id, v_tipo_calculo FROM public.preguntas WHERE id = p_pregunta_id;
    FOR v_participante IN (
        SELECT pa.id, pa.coeficiente FROM public.participantes_asamblea pa
        WHERE pa.asamblea_id = v_asamblea_id AND pa.qr_escaneado_presencial = true AND pa.bloqueado_por_delegacion = false
        AND NOT EXISTS (SELECT 1 FROM public.registro_votos rv WHERE rv.pregunta_id = p_pregunta_id AND rv.participante_id = pa.id)
    ) LOOP
        INSERT INTO public.registro_votos (pregunta_id, participante_id, valor_voto, peso_aplicado, coeficiente_momento, tipo_calculo, origen_voto, es_abstencion_automatica)
        VALUES (p_pregunta_id, v_participante.id, 'ABSTENCION', CASE WHEN v_tipo_calculo = 'COEFICIENTE' THEN v_participante.coeficiente ELSE 1.0 END,
                v_participante.coeficiente, v_tipo_calculo, 'ABSTENCION_AUTO', true);
        v_count := v_count + 1;
    END LOOP;
    UPDATE public.preguntas SET estado = 'Cerrada', fecha_cierre_ronda = NOW(), updated_at = NOW() WHERE id = p_pregunta_id;
    INSERT INTO public.audit_logs (accion, usuario_id, asamblea_id, entidad, entidad_id, datos_json)
    VALUES ('PREGUNTA_CERRAR', auth.uid(), v_asamblea_id, 'preguntas', p_pregunta_id, json_build_object('abstenciones_auto', v_count));
    RETURN json_build_object('success', true, 'abstenciones_generadas', v_count);
END; $$;

-- 9. TRIGGERS

CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END; $$;

DO $$
DECLARE t TEXT;
BEGIN
    FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename IN (
        'copropiedades', 'asambleas', 'unidades', 'participantes_asamblea', 'preguntas', 'delegaciones', 'user_profiles', 'sesiones_activas'
    ) LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS set_updated_at ON public.%I; CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();', t, t);
    END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.trigger_audit_asamblea_estado() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF OLD.estado IS DISTINCT FROM NEW.estado THEN
        INSERT INTO public.audit_logs (accion, entidad, entidad_id, asamblea_id, copropiedad_id, usuario_id, datos_json)
        VALUES ('ASAMBLEA_ESTADO', 'asambleas', NEW.id, NEW.id, NEW.copropiedad_id, auth.uid(), jsonb_build_object('estado_anterior', OLD.estado, 'estado_nuevo', NEW.estado));
    END IF; RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS audit_asamblea_estado ON public.asambleas;
CREATE TRIGGER audit_asamblea_estado AFTER UPDATE ON public.asambleas FOR EACH ROW EXECUTE FUNCTION public.trigger_audit_asamblea_estado();

CREATE OR REPLACE FUNCTION public.trigger_audit_pregunta_estado() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF OLD.estado IS DISTINCT FROM NEW.estado THEN
        INSERT INTO public.audit_logs (accion, entidad, entidad_id, asamblea_id, usuario_id, datos_json)
        VALUES (CASE NEW.estado WHEN 'Activa' THEN 'PREGUNTA_ABRIR' WHEN 'Cerrada' THEN 'PREGUNTA_CERRAR' ELSE 'PREGUNTA_ESTADO' END,
                'preguntas', NEW.id, NEW.asamblea_id, auth.uid(), jsonb_build_object('estado_anterior', OLD.estado, 'estado_nuevo', NEW.estado, 'texto', NEW.texto));
    END IF; RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS audit_pregunta_estado ON public.preguntas;
CREATE TRIGGER audit_pregunta_estado AFTER UPDATE ON public.preguntas FOR EACH ROW EXECUTE FUNCTION public.trigger_audit_pregunta_estado();

CREATE OR REPLACE FUNCTION public.trigger_audit_voto() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_asamblea_id UUID;
BEGIN
    SELECT asamblea_id INTO v_asamblea_id FROM public.preguntas WHERE id = NEW.pregunta_id;
    INSERT INTO public.audit_logs (accion, entidad, entidad_id, asamblea_id, participante_id, datos_json, nivel)
    VALUES ('VOTO', 'registro_votos', NEW.id, v_asamblea_id, NEW.participante_id,
            jsonb_build_object('pregunta_id', NEW.pregunta_id, 'valor_voto', NEW.valor_voto, 'peso_aplicado', NEW.peso_aplicado, 'origen', NEW.origen_voto, 'voto_uuid', NEW.voto_uuid), 'INFO');
    RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS audit_voto ON public.registro_votos;
CREATE TRIGGER audit_voto AFTER INSERT ON public.registro_votos FOR EACH ROW EXECUTE FUNCTION public.trigger_audit_voto();

-- 10.5 handle_new_user trigger
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_is_super_admin BOOLEAN;
BEGIN
    v_is_super_admin := (NEW.email LIKE '%@s360.tech');
    INSERT INTO public.user_profiles (id, email, rol, onboarding_completado, activo)
    VALUES (NEW.id, NEW.email, CASE WHEN v_is_super_admin THEN 'super_admin' ELSE 'admin' END, v_is_super_admin, true);
    INSERT INTO public.audit_logs (accion, usuario_id, datos_json)
    VALUES ('USER_CREATED', NEW.id, jsonb_build_object('email', NEW.email, 'is_super_admin', v_is_super_admin));
    RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 11. RLS POLICIES

ALTER TABLE public.copropiedades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asambleas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.unidades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.participantes_asamblea ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.preguntas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registro_votos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delegaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sesiones_activas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dead_letter_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documentos_asamblea ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_locks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.soporte_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitations DISABLE ROW LEVEL SECURITY;

-- COPROPIEDADES policies
CREATE POLICY "copropiedades_select_admin" ON public.copropiedades FOR SELECT TO authenticated
    USING (public.has_role(auth.uid(), 'super_admin') OR id IN (SELECT copropiedad_id FROM public.user_profiles WHERE user_profiles.id = auth.uid()));

CREATE POLICY "copropiedades_update_super_admin" ON public.copropiedades FOR UPDATE TO authenticated
    USING (public.has_role(auth.uid(), 'super_admin')) WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "copropiedades_update_admin" ON public.copropiedades FOR UPDATE TO authenticated
    USING (public.has_role(auth.uid(), 'admin') AND id IN (SELECT copropiedad_id FROM public.user_profiles WHERE user_profiles.id = auth.uid()))
    WITH CHECK (public.has_role(auth.uid(), 'admin') AND id IN (SELECT copropiedad_id FROM public.user_profiles WHERE user_profiles.id = auth.uid()));

-- ASAMBLEAS policies
CREATE POLICY "asambleas_select_admin" ON public.asambleas FOR SELECT TO authenticated
    USING (public.has_role(auth.uid(), 'super_admin') OR copropiedad_id IN (SELECT copropiedad_id FROM public.user_profiles WHERE id = auth.uid()));

CREATE POLICY "asambleas_insert_admin" ON public.asambleas FOR INSERT TO authenticated
    WITH CHECK (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "asambleas_update_admin" ON public.asambleas FOR UPDATE TO authenticated
    USING (public.has_role(auth.uid(), 'super_admin') OR (public.has_role(auth.uid(), 'admin') AND copropiedad_id IN (SELECT copropiedad_id FROM public.user_profiles WHERE id = auth.uid())));

-- UNIDADES policies
CREATE POLICY "unidades_select_admin" ON public.unidades FOR SELECT TO authenticated
    USING (public.has_role(auth.uid(), 'super_admin') OR copropiedad_id IN (SELECT copropiedad_id FROM public.user_profiles WHERE id = auth.uid()));

CREATE POLICY "unidades_insert_admin" ON public.unidades FOR INSERT TO authenticated
    WITH CHECK (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "unidades_update_admin" ON public.unidades FOR UPDATE TO authenticated
    USING (public.has_role(auth.uid(), 'super_admin') OR (public.has_role(auth.uid(), 'admin') AND copropiedad_id IN (SELECT copropiedad_id FROM public.user_profiles WHERE id = auth.uid())));

CREATE POLICY "unidades_delete_admin" ON public.unidades FOR DELETE TO authenticated
    USING (public.has_role(auth.uid(), 'super_admin') OR (public.has_role(auth.uid(), 'admin') AND copropiedad_id IN (SELECT copropiedad_id FROM public.user_profiles WHERE id = auth.uid())));

-- PARTICIPANTES policies
CREATE POLICY "participantes_select_admin" ON public.participantes_asamblea FOR SELECT TO authenticated
    USING (public.has_role(auth.uid(), 'super_admin') OR asamblea_id IN (SELECT a.id FROM public.asambleas a JOIN public.user_profiles up ON up.copropiedad_id = a.copropiedad_id WHERE up.id = auth.uid()));

CREATE POLICY "participantes_insert_admin" ON public.participantes_asamblea FOR INSERT TO authenticated
    WITH CHECK (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "participantes_update_admin" ON public.participantes_asamblea FOR UPDATE TO authenticated
    USING (public.has_role(auth.uid(), 'super_admin') OR (public.has_role(auth.uid(), 'admin') AND asamblea_id IN (SELECT a.id FROM public.asambleas a JOIN public.user_profiles up ON up.copropiedad_id = a.copropiedad_id WHERE up.id = auth.uid())));

-- PREGUNTAS policies
CREATE POLICY "preguntas_select_admin" ON public.preguntas FOR SELECT TO authenticated
    USING (public.has_role(auth.uid(), 'super_admin') OR asamblea_id IN (SELECT a.id FROM public.asambleas a JOIN public.user_profiles up ON up.copropiedad_id = a.copropiedad_id WHERE up.id = auth.uid()));

CREATE POLICY "preguntas_insert_admin" ON public.preguntas FOR INSERT TO authenticated
    WITH CHECK (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "preguntas_update_admin" ON public.preguntas FOR UPDATE TO authenticated
    USING (public.has_role(auth.uid(), 'super_admin') OR (public.has_role(auth.uid(), 'admin') AND asamblea_id IN (SELECT a.id FROM public.asambleas a JOIN public.user_profiles up ON up.copropiedad_id = a.copropiedad_id WHERE up.id = auth.uid())));

CREATE POLICY "preguntas_delete_admin" ON public.preguntas FOR DELETE TO authenticated
    USING (public.has_role(auth.uid(), 'super_admin') OR (public.has_role(auth.uid(), 'admin') AND asamblea_id IN (SELECT a.id FROM public.asambleas a JOIN public.user_profiles up ON up.copropiedad_id = a.copropiedad_id WHERE up.id = auth.uid())));

-- REGISTRO_VOTOS policies
CREATE POLICY "votos_select_admin" ON public.registro_votos FOR SELECT TO authenticated
    USING (public.has_role(auth.uid(), 'super_admin') OR pregunta_id IN (SELECT p.id FROM public.preguntas p JOIN public.asambleas a ON a.id = p.asamblea_id JOIN public.user_profiles up ON up.copropiedad_id = a.copropiedad_id WHERE up.id = auth.uid()));

-- DELEGACIONES policies
CREATE POLICY "delegaciones_select_admin" ON public.delegaciones FOR SELECT TO authenticated
    USING (public.has_role(auth.uid(), 'super_admin') OR copropiedad_id IN (SELECT copropiedad_id FROM public.user_profiles WHERE id = auth.uid()));

CREATE POLICY "delegaciones_insert_admin" ON public.delegaciones FOR INSERT TO authenticated
    WITH CHECK (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "delegaciones_update_admin" ON public.delegaciones FOR UPDATE TO authenticated
    USING (public.has_role(auth.uid(), 'super_admin') OR (public.has_role(auth.uid(), 'admin') AND copropiedad_id IN (SELECT copropiedad_id FROM public.user_profiles WHERE id = auth.uid())));

-- SOPORTE_TICKETS policies
CREATE POLICY "tickets_select_admin" ON public.soporte_tickets FOR SELECT TO authenticated
    USING (public.has_role(auth.uid(), 'super_admin') OR copropiedad_id IN (SELECT copropiedad_id FROM public.user_profiles WHERE id = auth.uid()));

CREATE POLICY "tickets_insert_admin" ON public.soporte_tickets FOR INSERT TO authenticated
    WITH CHECK (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "tickets_update_admin" ON public.soporte_tickets FOR UPDATE TO authenticated
    USING (public.has_role(auth.uid(), 'super_admin') OR (public.has_role(auth.uid(), 'admin') AND copropiedad_id IN (SELECT copropiedad_id FROM public.user_profiles WHERE id = auth.uid())));

-- SERVICE ROLE backend policies
CREATE POLICY "backend_full_access_sesiones" ON public.sesiones_activas FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "backend_full_access_queue" ON public.message_queue FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "backend_full_access_dlq" ON public.dead_letter_queue FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "backend_full_access_conversations" ON public.conversations_history FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "backend_full_access_locks" ON public.user_locks FOR ALL TO service_role USING (true) WITH CHECK (true);

-- AUDIT_LOGS policies
CREATE POLICY "audit_logs_insert_all" ON public.audit_logs FOR INSERT TO authenticated, service_role WITH CHECK (true);
CREATE POLICY "audit_logs_select_admin" ON public.audit_logs FOR SELECT TO authenticated
    USING (public.has_role(auth.uid(), 'super_admin') OR copropiedad_id IN (SELECT copropiedad_id FROM public.user_profiles WHERE id = auth.uid()));

-- USER_PROFILES policies
CREATE POLICY "profiles_select_own" ON public.user_profiles FOR SELECT TO authenticated
    USING (id = auth.uid() OR public.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "profiles_update_own" ON public.user_profiles FOR UPDATE TO authenticated
    USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- USER_ROLES policies
CREATE POLICY "user_roles_select" ON public.user_roles FOR SELECT TO authenticated USING (true);
CREATE POLICY "user_roles_insert_super" ON public.user_roles FOR INSERT TO authenticated
    WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

-- DOCUMENTOS policies
CREATE POLICY "docs_select_admin" ON public.documentos_asamblea FOR SELECT TO authenticated
    USING (public.has_role(auth.uid(), 'super_admin') OR asamblea_id IN (SELECT a.id FROM public.asambleas a JOIN public.user_profiles up ON up.copropiedad_id = a.copropiedad_id WHERE up.id = auth.uid()));

-- 12. GRANTS
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON public.copropiedades TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.asambleas TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.unidades TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.participantes_asamblea TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.preguntas TO authenticated;
GRANT SELECT, INSERT ON public.registro_votos TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.delegaciones TO authenticated;
GRANT SELECT ON public.audit_logs TO authenticated;
GRANT SELECT, UPDATE ON public.user_profiles TO authenticated;
GRANT SELECT ON public.user_roles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.soporte_tickets TO authenticated;
GRANT SELECT ON public.documentos_asamblea TO authenticated;
GRANT SELECT ON public.preguntas_con_resultados TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.invitations TO authenticated;

GRANT EXECUTE ON FUNCTION public.get_my_profile() TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(UUID, app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_onboarding(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_invitation(TEXT, app_role, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.validate_invitation_token(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.accept_invitation(UUID, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_admins() TO authenticated;
GRANT EXECUTE ON FUNCTION public.cerrar_ronda_con_abstenciones(UUID) TO authenticated;

-- Additional indexes
CREATE INDEX IF NOT EXISTS idx_asambleas_fecha ON public.asambleas(fecha_hora_inicio DESC);
CREATE INDEX IF NOT EXISTS idx_asambleas_estado ON public.asambleas(estado);
CREATE INDEX IF NOT EXISTS idx_unidades_copropiedad ON public.unidades(copropiedad_id);
