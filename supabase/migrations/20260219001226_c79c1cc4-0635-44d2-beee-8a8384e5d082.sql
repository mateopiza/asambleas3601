
-- ============================================================
-- DATOS DEMO: Asambleas, preguntas y votos simulados
-- ============================================================

-- 1. Asamblea CERRADA histórica 2025
INSERT INTO public.asambleas (
  id, copropiedad_id, nombre_evento, fecha_hora_inicio, fecha_hora_fin,
  estado, admin_nombre, admin_email, admin_telefono, quorum_minimo_pct, total_unidades
) VALUES (
  'a1111111-0000-0000-0000-000000000001'::uuid,
  '7180e9ae-5aa0-47fa-91e7-312e3a111a24'::uuid,
  'Asamblea Extraordinaria Nov 2025',
  '2025-11-15 09:00:00+00',
  '2025-11-15 13:30:00+00',
  'CERRADA',
  'Mateo Piza',
  'mateopiza@s360.tech',
  '+573001234567',
  50.00,
  100
)
ON CONFLICT (id) DO NOTHING;

-- 2. Preguntas cerradas con resultados para asamblea histórica
INSERT INTO public.preguntas (id, asamblea_id, texto, estado, tipo_calculo, orden, ronda_numero, fecha_apertura, fecha_cierre_ronda, opciones_json, visible_en_proyeccion)
VALUES
  ('b1111111-0000-0000-0000-000000000001'::uuid, 'a1111111-0000-0000-0000-000000000001'::uuid,
   '¿Aprobar el presupuesto de mantenimiento 2025?', 'Cerrada', 'COEFICIENTE', 1, 1,
   '2025-11-15 09:30:00+00', '2025-11-15 10:00:00+00', '["SI","NO","ABSTENCION"]'::jsonb, true),
  ('b1111111-0000-0000-0000-000000000002'::uuid, 'a1111111-0000-0000-0000-000000000001'::uuid,
   '¿Contratar empresa de vigilancia por 1 año?', 'Cerrada', 'NOMINAL', 2, 1,
   '2025-11-15 10:15:00+00', '2025-11-15 10:45:00+00', '["SI","NO","ABSTENCION"]'::jsonb, true),
  ('b1111111-0000-0000-0000-000000000003'::uuid, 'a1111111-0000-0000-0000-000000000001'::uuid,
   '¿Renovar el cuarto de basuras con presupuesto de $8M?', 'Cerrada', 'NOMINAL', 3, 1,
   '2025-11-15 11:00:00+00', '2025-11-15 11:30:00+00', '["SI","NO","ABSTENCION"]'::jsonb, true)
ON CONFLICT (id) DO NOTHING;

-- 3. Preguntas adicionales para asamblea EN_SESION actual
INSERT INTO public.preguntas (asamblea_id, texto, estado, tipo_calculo, orden, ronda_numero, opciones_json, visible_en_proyeccion)
VALUES
  ('b04914af-5058-4ffc-81d1-f5e5e5d5e56a'::uuid,
   '¿Aprobar el reglamento interno de zonas comunes?', 'Borrador', 'NOMINAL', 2, 1,
   '["SI","NO","ABSTENCION"]'::jsonb, true),
  ('b04914af-5058-4ffc-81d1-f5e5e5d5e56a'::uuid,
   '¿Autorizar cuota extraordinaria de $500.000 para reparación de fachada?', 'Borrador', 'COEFICIENTE', 3, 1,
   '["SI","NO","ABSTENCION"]'::jsonb, true),
  ('b04914af-5058-4ffc-81d1-f5e5e5d5e56a'::uuid,
   '¿Renovar contrato de administración por 2 años?', 'Cerrada', 'NOMINAL', 4, 1,
   '["SI","NO","ABSTENCION"]'::jsonb, true);

-- Update fecha_cierre_ronda for the newly closed question
UPDATE public.preguntas
SET fecha_apertura = '2026-02-19 08:00:00+00', fecha_cierre_ronda = '2026-02-19 09:00:00+00'
WHERE asamblea_id = 'b04914af-5058-4ffc-81d1-f5e5e5d5e56a'::uuid
  AND texto = '¿Renovar contrato de administración por 2 años?'
  AND fecha_apertura IS NULL;

-- 4. Asamblea CONVOCADA futura 2026
INSERT INTO public.asambleas (
  id, copropiedad_id, nombre_evento, fecha_hora_inicio,
  estado, admin_nombre, admin_email, quorum_minimo_pct, total_unidades
) VALUES (
  'a2222222-0000-0000-0000-000000000002'::uuid,
  '7180e9ae-5aa0-47fa-91e7-312e3a111a24'::uuid,
  'Asamblea General Ordinaria 2026 - Segunda Convocatoria',
  '2026-04-10 08:00:00+00',
  'CONVOCADA',
  'Mateo Piza',
  'mateopiza@s360.tech',
  40.00,
  100
)
ON CONFLICT (id) DO NOTHING;

-- 5. Preguntas borrador para asamblea convocada
INSERT INTO public.preguntas (asamblea_id, texto, estado, tipo_calculo, orden, ronda_numero, opciones_json)
VALUES
  ('a2222222-0000-0000-0000-000000000002'::uuid,
   '¿Aprobar el presupuesto anual 2026-2027?', 'Borrador', 'COEFICIENTE', 1, 1,
   '["SI","NO","ABSTENCION"]'::jsonb),
  ('a2222222-0000-0000-0000-000000000002'::uuid,
   '¿Elegir nuevo representante ante el Consejo de Administración?', 'Borrador', 'NOMINAL', 2, 1,
   '["SI","NO","ABSTENCION"]'::jsonb);

-- 6. Votos simulados para preguntas cerradas de la asamblea histórica
-- Usamos participantes de la asamblea actual como base (solo UUIDs existentes)
-- Insertamos votos sintéticos usando un bloque PL/pgSQL

DO $$
DECLARE
  v_part_ids uuid[];
  v_pid uuid;
  i integer;
  v_pregunta_ids uuid[] := ARRAY[
    'b1111111-0000-0000-0000-000000000001'::uuid,
    'b1111111-0000-0000-0000-000000000002'::uuid,
    'b1111111-0000-0000-0000-000000000003'::uuid
  ];
  v_qid uuid;
  v_opciones text[] := ARRAY['SI','SI','SI','SI','SI','SI','SI','NO','NO','NO','ABSTENCION','ABSTENCION'];
  v_idx integer;
  -- coeficientes para pesos
  v_coef numeric;
BEGIN
  -- Tomar primeros 45 participantes propietarios con qr_escaneado de la asamblea actual
  SELECT ARRAY(
    SELECT id FROM public.participantes_asamblea
    WHERE asamblea_id = 'b04914af-5058-4ffc-81d1-f5e5e5d5e56a'::uuid
      AND tipo_usuario = 'PROPIETARIO'
      AND bloqueado_por_delegacion = false
    ORDER BY codigo_acceso
    LIMIT 45
  ) INTO v_part_ids;

  IF array_length(v_part_ids, 1) IS NULL THEN RETURN; END IF;

  FOREACH v_qid IN ARRAY v_pregunta_ids LOOP
    FOR i IN 1..array_length(v_part_ids, 1) LOOP
      v_pid := v_part_ids[i];
      v_idx := ((i - 1) % array_length(v_opciones, 1)) + 1;
      -- skip if already voted
      IF NOT EXISTS (SELECT 1 FROM public.registro_votos WHERE pregunta_id = v_qid AND participante_id = v_pid) THEN
        SELECT COALESCE(coeficiente, 1.0) INTO v_coef FROM public.participantes_asamblea WHERE id = v_pid;
        INSERT INTO public.registro_votos (pregunta_id, participante_id, valor_voto, peso_aplicado, coeficiente_momento, tipo_calculo, origen_voto)
        VALUES (v_qid, v_pid, v_opciones[v_idx], v_coef, v_coef, 'NOMINAL', 'CONFIRMADO');
      END IF;
    END LOOP;
  END LOOP;
END $$;

-- 7. Votos para la pregunta cerrada "¿Renovar contrato de administración?" de la asamblea EN_SESION
DO $$
DECLARE
  v_qid uuid;
  v_part_ids uuid[];
  v_pid uuid;
  i integer;
  v_opciones text[] := ARRAY['SI','SI','SI','SI','SI','SI','NO','NO','ABSTENCION'];
  v_idx integer;
  v_coef numeric;
BEGIN
  SELECT id INTO v_qid FROM public.preguntas
  WHERE asamblea_id = 'b04914af-5058-4ffc-81d1-f5e5e5d5e56a'::uuid
    AND texto ILIKE '%Renovar contrato%'
  LIMIT 1;

  IF v_qid IS NULL THEN RETURN; END IF;

  SELECT ARRAY(
    SELECT id FROM public.participantes_asamblea
    WHERE asamblea_id = 'b04914af-5058-4ffc-81d1-f5e5e5d5e56a'::uuid
      AND tipo_usuario = 'PROPIETARIO'
      AND bloqueado_por_delegacion = false
    ORDER BY codigo_acceso
    LIMIT 25
  ) INTO v_part_ids;

  IF array_length(v_part_ids, 1) IS NULL THEN RETURN; END IF;

  FOR i IN 1..array_length(v_part_ids, 1) LOOP
    v_pid := v_part_ids[i];
    v_idx := ((i - 1) % array_length(v_opciones, 1)) + 1;
    IF NOT EXISTS (SELECT 1 FROM public.registro_votos WHERE pregunta_id = v_qid AND participante_id = v_pid) THEN
      SELECT COALESCE(coeficiente, 1.0) INTO v_coef FROM public.participantes_asamblea WHERE id = v_pid;
      INSERT INTO public.registro_votos (pregunta_id, participante_id, valor_voto, peso_aplicado, coeficiente_momento, tipo_calculo, origen_voto)
      VALUES (v_qid, v_pid, v_opciones[v_idx], v_coef, v_coef, 'NOMINAL', 'CONFIRMADO');
    END IF;
  END LOOP;
END $$;
