# Plan: Demo Mode Completo con Datos Ricos y Aislamiento Local

## Problema central

Actualmente hay 1 asamblea, 1 pregunta activa y sin votos. Los usuarios demo que editen, muevan o cierren cosas afectan a todos los demás. La solución tiene dos partes:

1. **Datos ricos en la BD**: Poblar con asambleas en todos los estados, preguntas en todos los estados y votos simulados.
2. **Demo Mode (escritura local)**: Cuando el usuario es `admin@demo.asamblea360.com` o `auditor@demo.asamblea360.com`, todas las operaciones de escritura (crear, editar, mover, eliminar, abrir/cerrar votación) se aplican solo al estado local de React. Al recargar, la BD real se restaura limpia.

---

## Parte 1 — Datos a insertar en la BD (SQL)

### 1.1 Asamblea finalizada con preguntas cerradas y votos

```sql
-- Asamblea CERRADA con resultados históricos
INSERT INTO public.asambleas (
  id, copropiedad_id, nombre_evento, fecha_hora_inicio, fecha_hora_fin,
  estado, admin_nombre, admin_email, admin_telefono, quorum_minimo_pct, total_unidades
) VALUES (
  'a1111111-0000-0000-0000-000000000001',
  '7180e9ae-5aa0-47fa-91e7-312e3a111a24',
  'Asamblea Extraordinaria 2025',
  '2025-11-15 09:00:00+00',
  '2025-11-15 13:30:00+00',
  'CERRADA',
  'Mateo Piza',
  'mateopiza@s360.tech',
  '+573001234567',
  50.00, 100
);

-- 3 preguntas cerradas con resultados para asamblea histórica
INSERT INTO public.preguntas (id, asamblea_id, texto, estado, tipo_calculo, orden, fecha_apertura, fecha_cierre_ronda, opciones_json)
VALUES
  ('b1111111-0000-0000-0000-000000000001','a1111111-0000-0000-0000-000000000001',
   '¿Aprobar el presupuesto de mantenimiento 2025?','Cerrada','COEFICIENTE',1,
   '2025-11-15 09:30:00+00','2025-11-15 10:00:00+00','["SI","NO","ABSTENCION"]'),
  ('b1111111-0000-0000-0000-000000000002','a1111111-0000-0000-0000-000000000001',
   '¿Contratar empresa de vigilancia por 1 año?','Cerrada','NOMINAL',2,
   '2025-11-15 10:15:00+00','2025-11-15 10:45:00+00','["SI","NO","ABSTENCION"]'),
  ('b1111111-0000-0000-0000-000000000003','a1111111-0000-0000-0000-000000000001',
   '¿Renovar el cuarto de basuras?','Cerrada','NOMINAL',3,
   '2025-11-15 11:00:00+00','2025-11-15 11:30:00+00','["SI","NO","ABSTENCION"]');

-- 80 participantes para asamblea histórica (usando los mismos del censo)
-- Votos en registro_votos para simular resultados (30 SI, 10 NO, 5 ABSTENCION por pregunta)
```

### 1.2 Asamblea EN_SESION actual — agregar más preguntas

```sql
-- Agregar preguntas pendientes y cerrada a la asamblea actual
INSERT INTO public.preguntas (asamblea_id, texto, estado, tipo_calculo, orden, opciones_json)
VALUES
  ('b04914af-5058-4ffc-81d1-f5e5e5d5e56a',
   '¿Aprobar el reglamento interno de zonas comunes?','Borrador','NOMINAL',2,'["SI","NO","ABSTENCION"]'),
  ('b04914af-5058-4ffc-81d1-f5e5e5d5e56a',
   '¿Autorizar cuota extraordinaria de $500.000 para reparación de fachada?','Borrador','COEFICIENTE',3,'["SI","NO","ABSTENCION"]'),
  ('b04914af-5058-4ffc-81d1-f5e5e5d5e56a',
   '¿Renovar contrato de administración por 2 años?','Cerrada','NOMINAL',4,'["SI","NO","ABSTENCION"]');

-- Votos para la pregunta cerrada de la asamblea actual (pregunta ID que se genera)
-- y votos simulados para la pregunta activa de presupuesto 2026
```

### 1.3 Asamblea CONVOCADA (próxima)

```sql
INSERT INTO public.asambleas (
  id, copropiedad_id, nombre_evento, fecha_hora_inicio,
  estado, admin_nombre, admin_email, quorum_minimo_pct, total_unidades
) VALUES (
  'a2222222-0000-0000-0000-000000000002',
  '7180e9ae-5aa0-47fa-91e7-312e3a111a24',
  'Asamblea General Ordinaria 2026 - Segunda Convocatoria',
  '2026-04-10 08:00:00+00',
  'CONVOCADA', 'Mateo Piza', 'mateopiza@s360.tech', 40.00, 100
);

-- Preguntas en borrador para la próxima asamblea
INSERT INTO public.preguntas (asamblea_id, texto, estado, tipo_calculo, orden, opciones_json)
VALUES
  ('a2222222-0000-0000-0000-000000000002',
   '¿Aprobar el presupuesto anual 2026-2027?','Borrador','COEFICIENTE',1,'["SI","NO","ABSTENCION"]'),
  ('a2222222-0000-0000-0000-000000000002',
   '¿Elegir nuevo representante ante el Consejo de Administración?','Borrador','NOMINAL',2,'["SI","NO","ABSTENCION"]');
```

### 1.4 Votos simulados para dar vida a los resultados

Insertar votos en `registro_votos` para:

- Las 3 preguntas de la asamblea histórica (CERRADA)
- La pregunta "¿Renovar contrato de administración?" (CERRADA) de la asamblea en curso
- La pregunta activa actual "¿Presupuesto 2026?" con 20 votos ya registrados

---

## Parte 2 — Demo Mode (sin persistencia al servidor)

### Concepto

Se crea un **contexto global `DemoModeContext**` que detecta si el usuario autenticado es un usuario demo. Cuando es demo:

- Las operaciones de **lectura** van a la BD real normalmente (los datos ricos existen allí).
- Las operaciones de **escritura** (insert, update, delete) se **interceptan** y aplican solo al estado local de React usando un override en memoria.
- Un **banner amarillo** visible avisa: "Modo Demo — los cambios no se guardan".

### Archivos a crear/modificar

`**src/contexts/DemoModeContext.tsx**` (nuevo)

- `isDemoMode: boolean` — true si el email del usuario es `admin@demo.asamblea360.com` o `auditor@demo.asamblea360.com`
- `useDemoMode()` hook exportado
- Lógica: almacena overrides locales por entidad (`preguntas`, `asambleas`, `participantes_asamblea`)

`**src/hooks/useDemoPreguntas.ts**` (nuevo)

- Wraps `usePreguntas` pero en modo demo intercepta las mutaciones
- `localPreguntas`: estado local que parte de los datos reales de la BD
- `updateLocalPregunta(id, changes)`, `deleteLocalPregunta(id)`, `addLocalPregunta(pregunta)`
- `swapLocalPreguntas(idxA, idxB)` para reordenar
- `openVotacionLocal(id)`, `closeVotacionLocal(id)` actualizan estado local con votos simulados

**Modificar `src/components/asamblea/TabPreguntas.tsx**`

- Si `isDemoMode`: reemplazar todas las llamadas a `supabase.from('preguntas').update/insert/delete` con llamadas al hook local
- Si `isDemoMode`: `handleOpenVotacion` cambia estado localmente y simula algunos votos
- Si `isDemoMode`: `handleCloseVotacion` cambia estado localmente
- Si `isDemoMode`: `swap` intercambia posiciones localmente

**Modificar `src/components/asamblea/PreguntaFormModal.tsx**`

- Si `isDemoMode`: el submit llama a `onDemoSave(payload)` en lugar de `supabase.from('preguntas').insert/update`

**Modificar `src/components/asamblea/AsambleaFormModal.tsx**`

- Si `isDemoMode`: el submit llama al callback local

**Agregar banner demo en `src/components/AdminLayout.tsx**`

- Si `isDemoMode`: mostrar banner amarillo fijo en top con ícono ⚠️ "Modo Demo Activo — Los cambios no se guardan al servidor"

### Flujo visual del Demo Mode

```text
Usuario demo inicia sesión
        ↓
DemoModeContext detecta email demo
        ↓
Banner amarillo visible en toda la app
        ↓
Datos reales de la BD se cargan normalmente (lectura)
        ↓
Usuario edita pregunta / mueve orden / abre votación
        ↓
Hook intercepta → aplica cambio solo en useState local
        ↓
UI refleja el cambio inmediatamente
        ↓
Al recargar → BD real restaura el estado original
```

---

## Resumen de archivos a modificar/crear


| Archivo                                         | Acción    | Detalle                                                                    |
| ----------------------------------------------- | --------- | -------------------------------------------------------------------------- |
| **SQL**                                         | Ejecutar  | Asambleas CERRADA y CONVOCADA, preguntas en todos estados, votos simulados |
| `src/contexts/DemoModeContext.tsx`              | Crear     | Context + hook isDemoMode + store local por entidad                        |
| `src/hooks/useDemoPreguntas.ts`                 | Crear     | Hook que gestiona preguntas locales en modo demo                           |
| `src/components/asamblea/TabPreguntas.tsx`      | Modificar | Usar hook demo para todas las mutaciones                                   |
| `src/components/asamblea/PreguntaFormModal.tsx` | Modificar | Prop `onDemoSave` para modo demo                                           |
| `src/components/asamblea/AsambleaFormModal.tsx` | Modificar | Skip supabase write en modo demo                                           |
| `src/components/AdminLayout.tsx`                | Modificar | Agregar banner amarillo si isDemoMode                                      |
| `src/App.tsx`                                   | Modificar | Wrappear con DemoModeProvider                                              |


## Seccion Tecnica

### Detección de usuario demo

```typescript
// En DemoModeContext.tsx
const DEMO_EMAILS = ['admin@demo.asamblea360.com', 'auditor@demo.asamblea360.com'];
const isDemoMode = DEMO_EMAILS.includes(authUser?.user.email ?? '');
```

### Local store por entidad

```typescript
// Store en memoria (no localStorage para no persistir entre sesiones)
const [localOverrides, setLocalOverrides] = useState<{
  preguntas: Record<string, Partial<GestionPregunta>>;    // id → override fields
  deletedPreguntas: Set<string>;                          // ids eliminados localmente
  addedPreguntas: GestionPregunta[];                     // nuevas preguntas locales
}>({ preguntas: {}, deletedPreguntas: new Set(), addedPreguntas: [] });
```

### Votos simulados al abrir/cerrar votación (demo)

Cuando un usuario demo abre y luego cierra una votación, el sistema simula automáticamente votos para que los resultados se vean con datos (p.ej. 65% SI, 25% NO, 10% ABSTENCIÓN) directamente en el estado local, sin tocar el servidor.

### SQL a ejecutar manualmente (Cloud View → Run SQL)

Se deben ejecutar 4 bloques SQL:

1. Asamblea CERRADA 2025 + 3 preguntas cerradas
2. Votos simulados para asamblea histórica (usando participante IDs existentes)
3. Preguntas adicionales para asamblea EN_SESION actual
4. Asamblea CONVOCADA 2026 + 2 preguntas en borrador  
  
  
AGREGA QUE CHAT DE IA DEBE RECONOCER SI LE HABLAN DE DEL PERFIL DE ADMIN O AUDITOR Y RESPONDERLES EN BASE A ESE ROL Y NO COMO SI FUERAN PROPIETARIOS OFRECIENDOLE COSAS COMO EDITAR O TALES PERO NO DEBE SABER HACERLAS ES SOLO DEM