

# Plan: Adaptar el Aplicativo Web al Esquema V4

## Resumen del Cambio

La guia tecnica V4 redefine el esquema de base de datos con cambios importantes en nombres de columnas, tipos de ID (integer a UUID), estados de asamblea, y nuevas tablas. El codigo actual no coincide con este esquema nuevo.

---

## 1. Diagnostico: Diferencias Detectadas

### 1.1 Tabla `asambleas` - Columnas renombradas

| Campo actual en codigo | Campo V4 real | Accion |
|---|---|---|
| `nombre_edificio` | `nombre_evento` | Renombrar en queries |
| `fecha_asamblea` | `fecha_hora_inicio` | Renombrar en queries |
| `estado_asamblea` | `estado` | Renombrar en queries |
| `id` (integer) | `id` (uuid) | Cambiar tipos a string |
| — | `fecha_hora_fin` | Agregar soporte |
| — | `total_unidades` | Agregar soporte |
| — | `quorum_minimo_pct` | Agregar soporte (critico) |

### 1.2 Estados de asamblea - Valores diferentes

| Estado actual | Estado V4 |
|---|---|
| `Registro` | `CONVOCADA` |
| `En Sesion` | `EN_SESION` |
| `Votacion Abierta` | (no existe, se controla por pregunta Activa) |
| `Finalizada` | `CERRADA` |
| — | `CANCELADA` (nuevo) |

### 1.3 Tabla `participantes_asamblea` - Campos nuevos criticos

Campos que el panel necesita para funcionar correctamente:
- `codigo_acceso` (varchar 5) - codigo de acceso WhatsApp
- `tipo_persona` (propietario/delegado)
- `bloqueado_por_delegacion` (boolean)
- `qr_escaneado_presencial` (boolean) - reemplaza el concepto anterior
- `email_acreditacion`, `email_confirmado`
- `celular_otp`, `celular_otp_expires_at`, `celular_intentos_otp`
- `qr_invalidado`, `qr_generado`, `qr_generado_at`
- IDs ahora son UUID, no integer

### 1.4 Tabla `preguntas` - Columnas renombradas

| Campo actual | Campo V4 |
|---|---|
| `texto_pregunta` | `texto` |
| `orden_presentacion` | `orden` |
| `ronda_numero` | `ronda_numero` (igual) |
| — | `fecha_apertura` (nuevo) |
| — | `fecha_cierre_ronda` (nuevo) |

### 1.5 Tablas nuevas que el panel necesita

- `delegaciones` - gestion de poderes (pantalla Delegaciones ya existe pero hay que conectarla)
- `sesiones_activas` - lectura para el admin
- `soporte_tickets` - pantalla nueva
- `conversations_history` - pantalla nueva
- `documentos_asamblea` - asociar documentos a asambleas
- `audit_logs` - ya existe parcialmente, ajustar campos (`entidad`, `entidad_id`, `datos_json`)

### 1.6 Calculo de Quorum - Cambio fundamental

**Actual**: `acreditados / total_participantes * 100` (conteo simple)

**V4**: `SUM(coeficiente) WHERE qr_escaneado_presencial=true / SUM(coeficiente) total * 100`

Esto requiere que las queries de quorum obtengan los coeficientes desde la tabla `unidades` via el FK `unidad_id`.

---

## 2. Recomendacion: Donde hacer cada calculo

### En Supabase (vistas SQL o RPCs):
- Quorum por coeficientes: crear una vista o RPC `calcular_quorum_v4(asamblea_id)` que haga el JOIN con unidades y sume coeficientes
- Resultados de votacion: la vista `resultados_pregunta` ya existe, solo verificar que coincida con el schema V4
- Estado de acreditacion completo: la vista `estado_acreditacion_completo` ya existe

### En el frontend (Lovable):
- Visualizacion de barras de progreso y porcentajes
- Filtrado y busqueda de participantes
- Logica de UI para estados del QR
- Agrupacion de resultados para la proyeccion

---

## 3. Plan de Implementacion (por fases)

### Fase 1: Actualizar tipos TypeScript y mapeos de columnas

**Archivo: `src/types/database.ts`**
- Cambiar todos los `id: number` a `id: string` (UUID)
- Renombrar interfaces para reflejar columnas V4
- Agregar tipos para `delegaciones`, `sesiones_activas`, `soporte_tickets`
- Actualizar el enum `EstadoAsamblea` a `'CONVOCADA' | 'EN_SESION' | 'CERRADA' | 'CANCELADA'`

### Fase 2: Actualizar queries en paginas existentes

**Archivos afectados:**
- `src/pages/admin/Asambleas.tsx` - Cambiar `nombre_edificio` a `nombre_evento`, `fecha_asamblea` a `fecha_hora_inicio`, `estado_asamblea` a `estado`. Actualizar calculo de quorum para usar coeficientes.
- `src/pages/admin/AsambleaDetalle.tsx` - Mismos cambios de columnas, agregar `quorum_minimo_pct` al dashboard.
- `src/pages/Proyeccion.tsx` - Actualizar columnas en queries y realtime subscriptions.
- `src/pages/admin/QRAcreditacion.tsx` - Ya usa `qr_escaneado_presencial`, verificar que los campos coincidan con V4. Actualizar `audit_logs` para usar `entidad`/`entidad_id` en lugar de los campos actuales.
- `src/components/asamblea/TabParticipantes.tsx` - Actualizar columnas y agregar campos nuevos (tipo_persona, bloqueado_por_delegacion, etc.)
- `src/components/asamblea/TabPreguntas.tsx` - Cambiar `texto_pregunta` a `texto`, `orden_presentacion` a `orden`.
- `src/components/asamblea/EstadoAsambleaControl.tsx` - Actualizar transiciones de estado a CONVOCADA/EN_SESION/CERRADA/CANCELADA.
- `src/components/asamblea/AsambleaFormModal.tsx` - Actualizar campos del formulario.
- `src/components/asamblea/ImportarCSVModal.tsx` - Ajustar mapeo de columnas CSV.
- `src/components/asamblea/ResultadosVotacion.tsx` - Verificar compatibilidad con vista V4.

### Fase 3: Nuevas pantallas segun la guia

- **Gestion de Delegaciones** (ya existe ruta `/admin/delegaciones`): Conectar con tabla `delegaciones` real. Mostrar pendientes/confirmadas/rechazadas. Boton para confirmar que bloquee al propietario.
- **Tickets de Soporte**: Nueva pantalla para ver tickets creados por VERA.
- **Historial de Conversaciones**: Lectura de `conversations_history` por participante.
- **Reportes post-asamblea**: Exportar acreditados, votos, resultados a CSV.

### Fase 4: Indicador de quorum mejorado

- Agregar `quorum_minimo_pct` al dashboard con alerta visual cuando no se alcanza
- Barra de progreso con marca del minimo requerido
- Calcular quorum por coeficientes (requiere JOIN con unidades o RPC en Supabase)

---

## 4. Prerequisitos en Supabase

Antes de implementar, se necesita verificar que las tablas en Supabase ya tienen el esquema V4. Si no:
- Crear migraciones para renombrar columnas o crear tablas faltantes
- Crear/actualizar la vista `resultados_pregunta` con el esquema correcto
- Crear un RPC `calcular_quorum_v4` si no existe

---

## 5. Detalle tecnico: Ejemplo de cambio en query principal

```text
// ANTES (codigo actual)
supabase.from('asambleas').select('*')
// Usa: nombre_edificio, fecha_asamblea, estado_asamblea, id (integer)

// DESPUES (V4)
supabase.from('asambleas').select('*')
// Usa: nombre_evento, fecha_hora_inicio, estado, id (uuid)
// + quorum_minimo_pct, total_unidades, fecha_hora_fin
```

```text
// QUORUM ANTES
porcentaje = acreditados / total * 100

// QUORUM V4
porcentaje = SUM(coeficiente WHERE qr_escaneado_presencial=true) / SUM(coeficiente total) * 100
```

---

## 6. Orden de ejecucion recomendado

1. Verificar esquema real en Supabase (confirmar que las tablas V4 ya existen)
2. Actualizar `types/database.ts` con tipos V4
3. Actualizar paginas core (Asambleas, AsambleaDetalle, Proyeccion)
4. Actualizar componentes de tabs (Participantes, Preguntas)
5. Actualizar QRAcreditacion y EstadoAsambleaControl
6. Conectar pantalla de Delegaciones
7. Agregar pantallas nuevas (Soporte, Historial, Reportes)

---

## 7. Pregunta clave para avanzar

Antes de implementar, necesito confirmar: las tablas en Supabase ya tienen el esquema V4 descrito en la guia (con UUIDs, columnas renombradas como `nombre_evento`, `estado`, etc.)? O el esquema actual en Supabase todavia usa los nombres antiguos (`nombre_edificio`, `estado_asamblea`, etc.)?

Esto determina si hay que crear migraciones SQL primero o si solo se actualiza el codigo frontend.

