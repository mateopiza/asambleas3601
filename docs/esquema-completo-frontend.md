# Esquema Completo: Lo que el Frontend Necesita de la Base de Datos

> Documento generado para homologar el esquema de Supabase con lo que el código frontend consume.
> Fecha: 2026-02-15

---

## 📋 ÍNDICE

1. [Tablas consultadas directamente](#1-tablas)
2. [Vistas consultadas](#2-vistas)
3. [RPCs (funciones remotas)](#3-rpcs)
4. [Realtime (suscripciones)](#4-realtime)
5. [Storage (buckets)](#5-storage)
6. [Enums personalizados](#6-enums)
7. [Funciones auxiliares (usadas en RLS/triggers)](#7-funciones-auxiliares)

---

## 1. TABLAS

### 1.1 `asambleas`
**Usada en:** `Asambleas.tsx`, `AsambleaDetalle.tsx`, `AsambleaFormModal.tsx`, `EstadoAsambleaControl.tsx`, `Proyeccion.tsx`, `Auditoria.tsx`

| Columna | Tipo | Requerida | Dónde se usa |
|---|---|---|---|
| `id` | UUID PK | ✅ | Everywhere (filtros, joins) |
| `nombre_evento` | TEXT | ✅ | Listado, detalle, proyección |
| `fecha_hora_inicio` | TIMESTAMPTZ | ✅ | Ordenamiento, listado |
| `fecha_hora_fin` | TIMESTAMPTZ | ❌ | Detalle |
| `estado` | TEXT | ✅ | Listado, detalle, control de estado. Valores: `CONVOCADA`, `EN_SESION`, `CERRADA`, `CANCELADA` |
| `copropiedad_id` | UUID FK→copropiedades | ✅ | Filtro por admin |
| `nit_copropiedad` | TEXT | ❌ | Formulario |
| `admin_nombre` | TEXT | ✅ | Formulario |
| `admin_email` | TEXT | ✅ | Formulario |
| `admin_telefono` | TEXT | ❌ | Formulario |
| `url_documentacion` | TEXT | ❌ | Formulario |
| `template_hsm_id` | TEXT | ❌ | Formulario |
| `salt_hash` | TEXT | ❌ | Interno |
| `total_unidades` | INTEGER | ❌ | Detalle |
| `quorum_minimo_pct` | NUMERIC | ❌ | Barra de quórum en detalle |
| `created_at` | TIMESTAMPTZ | ❌ | Listado |
| `updated_at` | TIMESTAMPTZ | ❌ | — |
| `asamblea_uuid` | UUID | ❌ | Tipo legacy |

**Operaciones:**
- `SELECT *` con filtro `copropiedad_id` (admin) o sin filtro (super_admin)
- `INSERT` (crear asamblea, con `estado = 'CONVOCADA'`)
- `UPDATE` (editar datos, cambiar estado)
- `ORDER BY fecha_hora_inicio DESC`

---

### 1.2 `participantes_asamblea`
**Usada en:** `AsambleaDetalle.tsx`, `TabParticipantes.tsx`, `ParticipanteFormModal.tsx`, `ImportarCSVModal.tsx`, `QRAcreditacion.tsx`, `Delegaciones.tsx`, `Asambleas.tsx`

| Columna | Tipo | Requerida | Dónde se usa |
|---|---|---|---|
| `id` | UUID PK | ✅ | CRUD, QR, delegaciones |
| `asamblea_id` | UUID FK→asambleas | ✅ | Filtro principal |
| `nombre_completo` | TEXT | ✅ | Tabla, QR |
| `nombre_unidad` | TEXT | ✅ | Tabla, QR |
| `coeficiente` | NUMERIC | ✅ | Quórum, tabla |
| `tipo_usuario` | TEXT | ✅ | Tabla. Valores: `PROPIETARIO`, `DELEGADO` |
| `tipo_persona` | TEXT | ❌ | Formulario. Valores: `propietario`, `delegado` |
| `estado_acreditacion` | TEXT | ✅ | Quórum, tabla. Valores: `sin_acreditar`, `acreditado` |
| `telefono_id` | TEXT | ❌ | Formulario |
| `codigo_acceso` | TEXT(5) | ❌ | Formulario |
| `fecha_acreditacion` | TIMESTAMPTZ | ❌ | — |
| `qr_token` | UUID | ❌ | QR acreditación |
| `qr_generado` | BOOLEAN | ❌ | — |
| `qr_generado_at` | TIMESTAMPTZ | ❌ | — |
| `qr_invalidado` | BOOLEAN | ❌ | QR acreditación |
| `qr_escaneado_presencial` | BOOLEAN | ❌ | QR acreditación |
| `bloqueado_por_delegacion` | BOOLEAN | ❌ | Delegaciones |
| `delegado_nombre` | TEXT | ❌ | Formulario |
| `delegado_telefono` | TEXT | ❌ | Formulario |
| `unidad_id` | UUID FK→unidades | ❌ | Formulario |
| `email_acreditacion` | TEXT | ❌ | Formulario |
| `email_confirmado` | BOOLEAN | ❌ | — |
| `celular_otp` | TEXT | ❌ | — |
| `celular_otp_expires_at` | TIMESTAMPTZ | ❌ | — |
| `celular_intentos_otp` | INTEGER | ❌ | — |
| `created_at` | TIMESTAMPTZ | ❌ | — |
| `updated_at` | TIMESTAMPTZ | ❌ | — |

**Operaciones:**
- `SELECT` con filtro `asamblea_id` (columnas: `estado_acreditacion, coeficiente` para quórum)
- `SELECT` con filtro `id` y columnas específicas para QR
- `INSERT` (crear participante, importar CSV)
- `UPDATE` (editar, acreditar QR, bloquear por delegación)

---

### 1.3 `preguntas`
**Usada en:** `TabPreguntas.tsx`, `PreguntaFormModal.tsx`

| Columna | Tipo | Requerida | Dónde se usa |
|---|---|---|---|
| `id` | UUID PK | ✅ | CRUD |
| `asamblea_id` | UUID FK→asambleas | ✅ | Filtro |
| `texto` | TEXT | ✅ | Tabla, formulario |
| `opciones_json` | JSONB (array strings) | ✅ | Formulario |
| `orden` | INTEGER | ✅ | Ordenamiento, reordenar |
| `ronda_numero` | INTEGER | ✅ | Tabla |
| `tipo_calculo` | TEXT | ✅ | Formulario. Valores: `COEFICIENTE`, `NOMINAL` |
| `estado` | TEXT | ✅ | Tabla, control. Valores: `Borrador`, `Activa`, `Cerrada` |
| `visible_en_proyeccion` | BOOLEAN | ✅ | Toggle visibilidad |
| `fecha_apertura` | TIMESTAMPTZ | ❌ | Al abrir pregunta |
| `fecha_cierre_ronda` | TIMESTAMPTZ | ❌ | Al cerrar pregunta |
| `creado_por` | UUID | ❌ | — |
| `created_at` | TIMESTAMPTZ | ❌ | Tabla |
| `updated_at` | TIMESTAMPTZ | ❌ | — |

**Operaciones:**
- `SELECT *` con filtro `asamblea_id`, `ORDER BY orden`
- `INSERT` (nueva pregunta con `estado='Borrador'`)
- `UPDATE` (editar, cambiar estado, toggle visibilidad, reordenar)

**Realtime:** Suscripción a `UPDATE` en tabla `preguntas` filtrado por `asamblea_id`

---

### 1.4 `copropiedades`
**Usada en:** `AsambleaFormModal.tsx`, `UnidadFormModal.tsx`, `Usuarios.tsx`, `Logs.tsx`

| Columna | Tipo | Requerida | Dónde se usa |
|---|---|---|---|
| `id` | UUID PK | ✅ | FK, selectors |
| `nombre` | TEXT | ✅ | Selectors, listados |
| `nit` | TEXT | ❌ | Onboarding |
| `direccion` | TEXT | ❌ | Onboarding |
| `ciudad` | TEXT | ❌ | — |
| `telefono_admin` | TEXT | ❌ | — |
| `email_admin` | TEXT | ❌ | Onboarding |
| `logo_url` | TEXT | ❌ | — |
| `created_at` | TIMESTAMPTZ | ❌ | — |
| `updated_at` | TIMESTAMPTZ | ❌ | — |

**Operaciones:**
- `SELECT id, nombre` para dropdowns (ordenado por `nombre`)
- `SELECT *` para formularios de super_admin

---

### 1.5 `unidades`
**Usada en:** `Unidades.tsx`, `UnidadFormModal.tsx`, `ImportarUnidadesCSVModal.tsx`, `ParticipanteFormModal.tsx`

| Columna | Tipo | Requerida | Dónde se usa |
|---|---|---|---|
| `id` | UUID PK | ✅ | CRUD |
| `copropiedad_id` | UUID FK→copropiedades | ✅ | Filtro |
| `codigo` | TEXT | ✅ | Tabla, formulario |
| `tipo` | TEXT | ✅ | Tabla. Valores: `apartamento`, `penthouse`, `local_comercial`, `parqueadero`, `deposito`, `oficina` |
| `propietario_nombre` | TEXT | ❌ | Tabla, formulario |
| `propietario_telefono` | TEXT | ❌ | Formulario |
| `propietario_email` | TEXT | ❌ | Formulario |
| `coeficiente` | NUMERIC | ✅ | Tabla, validación suma=100% |
| `created_at` | TIMESTAMPTZ | ❌ | — |
| `updated_at` | TIMESTAMPTZ | ❌ | — |

**Operaciones:**
- `SELECT *` con filtro `copropiedad_id`, `ORDER BY codigo`
- `SELECT id, coeficiente` para validación de suma
- `INSERT` (crear, importar CSV)
- `UPDATE` (editar)

---

### 1.6 `audit_logs`
**Usada en:** `Auditoria.tsx`, `Logs.tsx`, `TabPreguntas.tsx`, `QRAcreditacion.tsx`, `Delegaciones.tsx`

| Columna | Tipo | Requerida | Dónde se usa |
|---|---|---|---|
| `id` | UUID PK | ✅ | Listado |
| `accion` | TEXT | ✅ | Filtro, tabla. Valores usados: `PREGUNTA_ABRIR`, `PREGUNTA_CERRAR`, `QR_ESCANEADO`, `DELEGACION_CONFIRMADA`, `DELEGACION_RECHAZADA` |
| `usuario_id` | UUID | ❌ | Insert |
| `entidad` | TEXT | ❌ | Insert |
| `entidad_id` | UUID | ❌ | Insert |
| `asamblea_id` | UUID | ❌ | Filtro, insert |
| `copropiedad_id` | UUID | ❌ | Insert |
| `datos_json` | JSONB | ❌ | Detalle, trazabilidad |
| `ip_origen` | TEXT | ❌ | — |
| `created_at` | TIMESTAMPTZ | ❌ | Ordenamiento, tabla |

**Operaciones:**
- `SELECT *` con filtros (acción, asamblea_id), `ORDER BY created_at DESC`, `LIMIT`
- `SELECT accion` (para obtener lista única de acciones)
- `INSERT` (registrar eventos)

---

### 1.7 `delegaciones`
**Usada en:** `Delegaciones.tsx`

| Columna | Tipo | Requerida | Dónde se usa |
|---|---|---|---|
| `id` | UUID PK | ✅ | CRUD |
| `estado` | TEXT | ✅ | Filtro, tabs. Valores: `PENDIENTE`, `CONFIRMADO`, `RECHAZADO` |
| `asamblea_id` | UUID | ❌ | Display |
| `propietario_participante_id` | UUID FK→participantes_asamblea | ❌ | Join, lógica |
| `delegado_participante_id` | UUID FK→participantes_asamblea | ❌ | Join, lógica |
| `notas_admin` | TEXT | ❌ | Formulario |
| `cupo` | INTEGER | ❌ | Display |
| `coeficiente` | NUMERIC | ❌ | Display |
| `copropiedad_id` | UUID | ❌ | Filtro |
| `created_at` | TIMESTAMPTZ | ❌ | Ordenamiento |
| `updated_at` | TIMESTAMPTZ | ❌ | — |

**Operaciones:**
- `SELECT *` con filtro `copropiedad_id`, `ORDER BY created_at DESC`
- `UPDATE` (cambiar estado, notas_admin)

---

### 1.8 `invitations`
**Usada en:** `useInvitations.ts`, `Usuarios.tsx`, `AcceptInvitation.tsx`

| Columna | Tipo | Requerida | Dónde se usa |
|---|---|---|---|
| `id` | UUID PK | ✅ | Listado |
| `token` | UUID UNIQUE | ✅ | Link de invitación, validación |
| `email` | TEXT | ✅ | Tabla |
| `rol` | TEXT | ✅ | Tabla. Valores: `admin`, `viewer` |
| `copropiedad_id` | UUID FK→copropiedades | ✅ | Join |
| `created_by` | UUID FK→auth.users | ❌ | — |
| `used` | BOOLEAN | ✅ | Estado (pendiente/usada) |
| `used_at` | TIMESTAMPTZ | ❌ | — |
| `used_by` | UUID FK→auth.users | ❌ | — |
| `expires_at` | TIMESTAMPTZ | ✅ | Estado (expirada), tabla |
| `created_at` | TIMESTAMPTZ | ✅ | Tabla, ordenamiento |

**Operaciones:**
- `SELECT *, copropiedades(nombre)` — join con copropiedades, `ORDER BY created_at DESC`
- (INSERT y UPDATE se hacen via RPCs, no directamente)

**RLS requerida:** Solo `super_admin` puede SELECT/INSERT/UPDATE

---

### 1.9 `soporte_tickets`
**Usada en:** `SoporteTickets.tsx`

| Columna | Tipo | Requerida | Dónde se usa |
|---|---|---|---|
| `id` | UUID PK | ✅ | Listado |
| `participante_id` | UUID | ❌ | — |
| `asamblea_id` | UUID | ❌ | — |
| `asunto` | TEXT | ✅ | Tabla, búsqueda |
| `descripcion` | TEXT | ❌ | Tabla, búsqueda |
| `estado` | TEXT | ✅ | Filtro. Valores: `abierto`, `en_proceso`, `cerrado` |
| `prioridad` | TEXT | ✅ | Tabla. Valores: `baja`, `media`, `alta` |
| `copropiedad_id` | UUID | ❌ | Filtro |
| `created_at` | TIMESTAMPTZ | ❌ | Tabla, ordenamiento |
| `updated_at` | TIMESTAMPTZ | ❌ | — |

**Operaciones:**
- `SELECT *` con filtro `copropiedad_id`, `ORDER BY created_at DESC`

---

### 1.10 `conversations_history`
**Usada en:** `HistorialConversaciones.tsx`

| Columna | Tipo | Requerida | Dónde se usa |
|---|---|---|---|
| `id` | UUID PK | ✅ | Listado |
| `*` (todas las columnas) | — | — | `SELECT *` |
| `copropiedad_id` | UUID | ❌ | Filtro |
| `created_at` | TIMESTAMPTZ | ❌ | Ordenamiento |

**Operaciones:**
- `SELECT *` con filtro `copropiedad_id`, `ORDER BY created_at DESC`, `LIMIT`

---

### 1.11 `user_profiles`
**Usada en:** `Usuarios.tsx` (toggle activo)

| Columna | Tipo | Requerida | Dónde se usa |
|---|---|---|---|
| `user_id` | UUID PK / FK→auth.users | ✅ | Filtro |
| `activo` | BOOLEAN | ✅ | Toggle activar/desactivar |
| `nombre_completo` | TEXT | ❌ | Via RPC |
| `telefono` | TEXT | ❌ | Via RPC |
| `cargo` | TEXT | ❌ | Via RPC |
| `onboarding_completado` | BOOLEAN | ❌ | Via RPC |
| `copropiedad_id` | UUID FK→copropiedades | ❌ | Via RPC |

**Operaciones directas:**
- `UPDATE activo` con filtro `user_id` (desde Usuarios.tsx)

> ⚠️ La mayoría de lecturas/escrituras de user_profiles se hacen via RPCs (`get_my_profile`, `complete_onboarding`, `accept_invitation`), NO directamente.

---

### 1.12 `user_roles`
**NO se consulta directamente desde el frontend.** Se gestiona via RPCs y triggers.

| Columna | Tipo | Requerida | Descripción |
|---|---|---|---|
| `id` | UUID PK | ✅ | — |
| `user_id` | UUID FK→auth.users | ✅ | UNIQUE(user_id, role) |
| `role` | app_role (ENUM) | ✅ | Valores: `super_admin`, `admin`, `viewer` |
| `created_at` | TIMESTAMPTZ | ❌ | — |

---

### 1.13 `resultados_pregunta`
**Usada en:** `ResultadosVotacion.tsx`

| Columna | Tipo | Requerida | Dónde se usa |
|---|---|---|---|
| `pregunta_id` | UUID | ✅ | Filtro |
| `valor_voto` | TEXT | ✅ | Display |
| `total_votos` | INTEGER | ✅ | Display |
| `total_peso` | NUMERIC | ✅ | Barra de progreso |

**Operaciones:**
- `SELECT *` con filtro `pregunta_id`

> Nota: puede ser una tabla o una vista materializada.

---

### 1.14 `registro_votos`
**NO se consulta directamente**, pero se suscribe via Realtime.

**Realtime:** Suscripción a `INSERT` en `registro_votos` (para refrescar resultados)

---

## 2. VISTAS

### 2.1 `preguntas_con_resultados`
**Usada en:** `usePreguntas.ts` → `Proyeccion.tsx`

| Columna | Tipo | Descripción |
|---|---|---|
| `pregunta_id` | UUID | ID de la pregunta |
| `asamblea_id` | UUID | Filtro |
| `texto` | TEXT | Texto de la pregunta |
| `estado` | TEXT | `Pendiente`, `Activa`, `Cerrada` |
| `tipo_calculo` | TEXT | `COEFICIENTE`, `NOMINAL` |
| `opciones_json` | JSONB | Array de opciones |
| `fecha_apertura` | TIMESTAMPTZ | — |
| `fecha_cierre_ronda` | TIMESTAMPTZ | — |
| `orden` | INTEGER | Ordenamiento |
| `votos_si` | INTEGER | Conteo de votos SI |
| `votos_no` | INTEGER | Conteo de votos NO |
| `votos_abstencion` | INTEGER | Conteo de abstenciones |
| `total_votos` | INTEGER | Total |
| `peso_si` | NUMERIC | Peso SI |
| `peso_no` | NUMERIC | Peso NO |
| `peso_abstencion` | NUMERIC | Peso abstenciones |
| `peso_total` | NUMERIC | Peso total |
| `segundos_restantes` | INTEGER | Countdown |
| `nombre_asamblea` | TEXT | Nombre del evento |
| `nombre_edificio` | TEXT | — |
| `copropiedad_id` | UUID | — |

**Operaciones:**
- `SELECT *` con filtro `asamblea_id`, `ORDER BY orden`

**Acceso:** Debe permitir `anon` (proyección pública)

---

## 3. RPCs (Funciones Remotas)

### 3.1 `get_my_profile()`
**Usada en:** `AuthContext.tsx`, `useProfile.ts`
**Acceso:** `authenticated`
**Retorna:** JSON con los datos del usuario autenticado

| Campo retornado | Tipo | Dónde se usa |
|---|---|---|
| `rol` | TEXT | AuthContext → role |
| `copropiedad_id` | UUID | AuthContext → copropiedadId |
| `nombre_completo` | TEXT | AuthContext, useProfile |
| `onboarding_completado` | BOOLEAN | AuthContext, guards |
| `email` | TEXT | useProfile |
| `activo` | BOOLEAN | useProfile |
| `copropiedad_nombre` | TEXT | Onboarding |
| `user_id` | UUID | useProfile |

---

### 3.2 `complete_onboarding(p_nombre_completo, p_telefono, p_cargo, p_copropiedad_nit, p_copropiedad_direccion, p_copropiedad_email_contacto)`
**Usada en:** `Onboarding.tsx` (paso 3)
**Acceso:** `authenticated`

| Parámetro | Tipo | Requerido |
|---|---|---|
| `p_nombre_completo` | TEXT | ✅ |
| `p_telefono` | TEXT | ❌ |
| `p_cargo` | TEXT | ✅ |
| `p_copropiedad_nit` | TEXT | ❌ |
| `p_copropiedad_direccion` | TEXT | ❌ |
| `p_copropiedad_email_contacto` | TEXT | ❌ |

**Debe:** Actualizar `user_profiles` (nombre, telefono, cargo, onboarding_completado=true) y opcionalmente `copropiedades` (nit, dirección, email).

---

### 3.3 `list_admins()`
**Usada en:** `Usuarios.tsx`
**Acceso:** `authenticated` (solo super_admin)
**Retorna:** Array de objetos

| Campo retornado | Tipo |
|---|---|
| `user_id` | UUID |
| `email` | TEXT |
| `nombre_completo` | TEXT |
| `rol` | TEXT |
| `copropiedad_id` | UUID |
| `copropiedad_nombre` | TEXT |
| `onboarding_completado` | BOOLEAN |
| `activo` | BOOLEAN |
| `created_at` | TIMESTAMPTZ |

---

### 3.4 `create_invitation(p_email, p_rol, p_copropiedad_id)`
**Usada en:** `useInvitations.ts`
**Acceso:** `authenticated` (solo super_admin)

| Parámetro | Tipo | Requerido |
|---|---|---|
| `p_email` | TEXT | ✅ |
| `p_rol` | TEXT | ✅ (`admin` o `viewer`) |
| `p_copropiedad_id` | UUID | ✅ |

**Retorna:** `{ ok: true, token: "uuid-string", invitation_id: "uuid-string" }` o `{ error: "mensaje" }`

---

### 3.5 `validate_invitation_token(p_token)`
**Usada en:** `AcceptInvitation.tsx`
**Acceso:** `anon` + `authenticated`

| Parámetro | Tipo | Requerido |
|---|---|---|
| `p_token` | UUID | ✅ |

**Retorna:** `{ valid: true, email, rol, copropiedad_id, copropiedad_nombre }` o `{ valid: false, error: "mensaje" }`

---

### 3.6 `accept_invitation(p_token, p_nombre_completo, p_telefono, p_cargo)`
**Usada en:** `AcceptInvitation.tsx`
**Acceso:** `authenticated`

| Parámetro | Tipo | Requerido |
|---|---|---|
| `p_token` | UUID | ✅ |
| `p_nombre_completo` | TEXT | ✅ |
| `p_telefono` | TEXT | ❌ |
| `p_cargo` | TEXT | ❌ |

**Debe:** Marcar invitación como `used`, actualizar `user_profiles`, insertar en `user_roles`.
**Retorna:** `{ ok: true }` o `{ ok: false, error: "mensaje" }`

---

### 3.7 `cerrar_ronda_con_abstenciones(p_pregunta_id)`
**Usada en:** `TabPreguntas.tsx`
**Acceso:** `authenticated`

| Parámetro | Tipo | Requerido |
|---|---|---|
| `p_pregunta_id` | UUID | ✅ |

**Debe:** Cerrar pregunta y auto-generar votos de abstención para quienes no votaron.

> ⚠️ Si este RPC no existe, el frontend hace fallback a `UPDATE preguntas SET estado='Cerrada'`

---

## 4. REALTIME (Suscripciones)

| Canal | Tabla | Evento | Filtro | Usado en |
|---|---|---|---|---|
| `preguntas-rt-{asambleaId}` | `preguntas` | `UPDATE` | `asamblea_id=eq.{id}` | `usePreguntas.ts` |
| `preguntas-rt-{asambleaId}` | `registro_votos` | `INSERT` | ninguno | `usePreguntas.ts` |

---

## 5. STORAGE (Buckets)

| Bucket | Ruta | Operación | Usado en |
|---|---|---|---|
| `copropiedades` | `{copropiedad_id}/logo.{ext}` | `upload` (upsert) | `Onboarding.tsx` paso 3 |

---

## 6. ENUMS PERSONALIZADOS

### `app_role`
```sql
CREATE TYPE public.app_role AS ENUM ('super_admin', 'admin', 'viewer');
```
**Usado en:** `user_roles.role`, `has_role()`, RPCs de invitación

---

## 7. FUNCIONES AUXILIARES (para RLS y triggers)

### `has_role(user_id UUID, role app_role) → BOOLEAN`
- SECURITY DEFINER
- Consulta `user_roles` sin recursión
- Usada en RLS de `invitations` y potencialmente otras tablas

### `handle_new_user()` — Trigger en `auth.users` AFTER INSERT
- Crea registro en `user_profiles`
- Si el email es `@s360.tech`, asigna rol `super_admin`
- (Pendiente) Si existe invitación pendiente para el email, asignar `copropiedad_id` y rol de la invitación

---

## 8. TABLAS VISIBLES EN SUPABASE QUE EL FRONTEND NO USA DIRECTAMENTE

Estas tablas aparecen en tu Table Editor pero el frontend actual **no las consulta**:

| Tabla | Nota |
|---|---|
| `contexto_usuario` | No referenciada en código |
| `dead_letter_queue` | No referenciada en código |
| `documentos_asamblea` | No referenciada en código |
| `estado_acreditacion_completo` | Posible vista, no referenciada |
| `message_queue` | No referenciada en código |
| `participante_por_tel...` | Posible vista, no referenciada |
| `sesiones_activas` | No referenciada en código |
| `user_locks` | No referenciada en código |

---

## 9. RESUMEN DE DEPENDENCIAS CRÍTICAS

```
Frontend necesita:
├── Tablas: asambleas, participantes_asamblea, preguntas, copropiedades,
│          unidades, audit_logs, delegaciones, invitations, soporte_tickets,
│          conversations_history, user_profiles, user_roles, resultados_pregunta
├── Vista: preguntas_con_resultados (acceso anon)
├── RPCs: get_my_profile, complete_onboarding, list_admins,
│         create_invitation, validate_invitation_token,
│         accept_invitation, cerrar_ronda_con_abstenciones
├── Enum: app_role
├── Función: has_role()
├── Trigger: handle_new_user
├── Storage: bucket "copropiedades"
└── Realtime: preguntas (UPDATE), registro_votos (INSERT)
```
