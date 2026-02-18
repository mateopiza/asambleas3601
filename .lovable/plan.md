
# Plan: Poblar Asamblea con Participantes, Delegados y Actualizar VERA V4-2

## Qué falta y por qué

La asamblea "Asamblea General Ordinaria 2026" existe pero tiene 0 participantes en la tabla `participantes_asamblea`. Esta tabla es el "censo" de la asamblea — es lo que VERA consulta para saber quién es quién, su celular vinculado, su estado de acreditación y si tiene delegación. Sin esto, la asamblea no funciona.

Adicionalmente, el System Prompt de VERA está en la versión anterior y el chat web no envía contexto de asamblea ni participante al agente.

---

## Parte 1 — Insertar participantes en la asamblea (SQL via Cloud View)

Generar el censo completo de la asamblea a partir de las 100 unidades ya existentes. Cada unidad genera un participante con:

- `nombre_completo`: el propietario de la unidad
- `telefono_id`: en formato E.164 (`+57` + el celular de la unidad)
- `codigo_acceso`: código único de 5 caracteres (ej: `P001A`)
- `nombre_unidad`: el código de la unidad (APT-001, etc.)
- `coeficiente`: 1.0000 (igual que la unidad)
- `tipo_usuario`: `PROPIETARIO`
- `estado_acreditacion`: `sin_acreditar`
- `asamblea_id`: el UUID de la asamblea

SQL a ejecutar en Cloud View > Run SQL:

```sql
INSERT INTO public.participantes_asamblea (
  asamblea_id, unidad_id, nombre_completo, telefono_id, codigo_acceso,
  nombre_unidad, coeficiente, tipo_usuario, tipo_persona,
  estado_acreditacion, email_acreditacion, es_delegado, bloqueado_por_delegacion
)
SELECT
  'b04914af-5058-4ffc-81d1-f5e5e5d5e56a'::uuid,
  u.id,
  u.propietario_nombre,
  '+57' || u.propietario_telefono,
  'P' || LPAD(ROW_NUMBER() OVER (ORDER BY u.codigo)::text, 3, '0') || 'A',
  u.codigo,
  u.coeficiente,
  'PROPIETARIO',
  'propietario',
  'sin_acreditar',
  u.propietario_email,
  false,
  false
FROM public.unidades u
WHERE u.copropiedad_id = '7180e9ae-5aa0-47fa-91e7-312e3a111a24'
ORDER BY u.codigo;
```

Esto crea **100 participantes** con teléfonos únicos, códigos de acceso y vinculación a su unidad.

---

## Parte 2 — Crear 5 delegaciones demo

Crear delegaciones realistas: 5 propietarios delegan a otro participante. Esto implica:
1. Marcar al propietario delegante como `bloqueado_por_delegacion = true`
2. Insertar un participante de tipo `DELEGADO` vinculado a la unidad del propietario
3. Crear el registro en la tabla `delegaciones`

SQL para crear los delegados y delegaciones:

```sql
-- Primero: crear 5 participantes delegados
INSERT INTO public.participantes_asamblea (
  asamblea_id, nombre_completo, telefono_id, codigo_acceso,
  nombre_unidad, coeficiente, tipo_usuario, tipo_persona,
  estado_acreditacion, es_delegado, bloqueado_por_delegacion
)
SELECT
  'b04914af-5058-4ffc-81d1-f5e5e5d5e56a'::uuid,
  'Delegado de ' || p.nombre_completo,
  '+573009' || LPAD(ROW_NUMBER() OVER (ORDER BY p.codigo_acceso)::text, 6, '0'),
  'D' || LPAD(ROW_NUMBER() OVER (ORDER BY p.codigo_acceso)::text, 3, '0') || 'B',
  p.nombre_unidad,
  p.coeficiente,
  'DELEGADO',
  'delegado',
  'sin_acreditar',
  true,
  false
FROM public.participantes_asamblea p
WHERE p.asamblea_id = 'b04914af-5058-4ffc-81d1-f5e5e5d5e56a'
  AND p.tipo_usuario = 'PROPIETARIO'
ORDER BY p.codigo_acceso
LIMIT 5;

-- Segundo: bloquear a los 5 propietarios que delegan
UPDATE public.participantes_asamblea
SET bloqueado_por_delegacion = true,
    delegacion_pendiente = false
WHERE asamblea_id = 'b04914af-5058-4ffc-81d1-f5e5e5d5e56a'
  AND tipo_usuario = 'PROPIETARIO'
  AND codigo_acceso IN ('P001A','P002A','P003A','P004A','P005A');

-- Tercero: insertar delegaciones en tabla delegaciones
INSERT INTO public.delegaciones (
  asamblea_id, copropiedad_id, estado, coeficiente,
  nombre_delegado, celular_delegado, tipo,
  propietario_participante_id, delegado_participante_id
)
SELECT
  'b04914af-5058-4ffc-81d1-f5e5e5d5e56a'::uuid,
  '7180e9ae-5aa0-47fa-91e7-312e3a111a24'::uuid,
  'CONFIRMADO',
  prop.coeficiente,
  del.nombre_completo,
  del.telefono_id,
  'Digital',
  prop.id,
  del.id
FROM public.participantes_asamblea prop
JOIN public.participantes_asamblea del
  ON del.asamblea_id = prop.asamblea_id
  AND del.nombre_unidad = prop.nombre_unidad
  AND del.tipo_usuario = 'DELEGADO'
WHERE prop.asamblea_id = 'b04914af-5058-4ffc-81d1-f5e5e5d5e56a'
  AND prop.tipo_usuario = 'PROPIETARIO'
  AND prop.codigo_acceso IN ('P001A','P002A','P003A','P004A','P005A');
```

---

## Parte 3 — Acreditar algunos participantes para demo visible

Para que el dashboard de la asamblea muestre quórum real, acreditar 30 participantes (30%):

```sql
UPDATE public.participantes_asamblea
SET estado_acreditacion = 'acreditado',
    fecha_acreditacion = NOW(),
    qr_generado = true,
    qr_generado_at = NOW(),
    qr_escaneado_presencial = true
WHERE asamblea_id = 'b04914af-5058-4ffc-81d1-f5e5e5d5e56a'
  AND tipo_usuario = 'PROPIETARIO'
  AND bloqueado_por_delegacion = false
  AND id IN (
    SELECT id FROM public.participantes_asamblea
    WHERE asamblea_id = 'b04914af-5058-4ffc-81d1-f5e5e5d5e56a'
      AND tipo_usuario = 'PROPIETARIO'
      AND bloqueado_por_delegacion = false
    ORDER BY codigo_acceso
    LIMIT 30
  );
```

---

## Parte 4 — Actualizar System Prompt de VERA V4-2

El nuevo System Prompt V4-2 (archivo subido) es más completo. Actualizar `supabase/functions/vera-chat/index.ts` con:

- El prompt completo V4-2 que incluye historial de conversación, árbol de decisión completo (Pasos 0-5), flujo de delegación digital/presencial, y reglas inamovibles.
- Mejorar el `copropiedadContext` que se inyecta: agregar también `nombre_asamblea`, `fecha_asamblea`, `estado_asamblea`.
- El VeraChatBubble debe pasar contexto enriquecido desde el perfil del usuario autenticado (asamblea activa de la copropiedad).

---

## Parte 5 — Enriquecer VeraChatBubble con contexto de asamblea

Modificar `src/components/VeraChatBubble.tsx` y `src/components/AdminLayout.tsx`:

- El `AdminLayout` ya pasa `copropiedadContext` a `VeraChatBubble`. Enriquecer ese objeto con la asamblea activa consultando la BD al cargar.
- Pasar: nombre del edificio, nombre de la asamblea, fecha, estado de la asamblea al prompt de VERA.

---

## Resumen de lo que se ejecuta

| Acción | Método | Resultado |
|---|---|---|
| 100 participantes en asamblea | SQL en Cloud View | Censo completo |
| 5 delegados + delegaciones | SQL en Cloud View | Demo de delegaciones |
| 30 participantes acreditados | SQL en Cloud View | Quórum visible del 30% |
| System Prompt V4-2 | Edición de código | VERA actualizada |
| Contexto enriquecido en chat | Edición de código | VERA con datos reales |

## Seccion Tecnica

### Archivos de código a modificar:
- `supabase/functions/vera-chat/index.ts` — Prompt V4-2 completo + contexto enriquecido
- `src/components/AdminLayout.tsx` — Pasar asamblea activa al chat de VERA
- `src/components/VeraChatBubble.tsx` — Recibir y mostrar contexto de asamblea

### SQL a ejecutar manualmente en Cloud View > Run SQL (en orden):
1. Insertar 100 participantes desde unidades
2. Crear 5 delegados y bloquear propietarios
3. Insertar registros en tabla delegaciones
4. Acreditar 30 participantes para quórum demo

### Nota sobre mateopiza@s360.tech:
El trigger `handle_new_user()` ya asigna rol `super_admin` automáticamente a cualquier email que termine en `@s360.tech`. Si el usuario ya existe en Auth, se puede insertar manualmente:
```sql
UPDATE public.user_profiles SET rol = 'super_admin' WHERE email = 'mateopiza@s360.tech';
```
