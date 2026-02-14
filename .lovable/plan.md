
# Plan de Adaptacion V5 — Analisis de Brechas e Implementacion

## Estado Actual vs Requerimientos V5

### Lo que YA EXISTE y se puede reutilizar

| Componente | Estado actual | Adaptacion necesaria |
|---|---|---|
| Login (`/login`) | Funcional con Supabase Auth | Cambiar redirect a `/dashboard` en vez de `/admin/asambleas`. Cambiar fuente de roles de `user_roles` a `get_my_profile()` RPC |
| AuthContext | Usa tabla `user_roles` con roles `superadmin/admin_copropiedad/auditor` | **Reemplazar** por `useProfile()` + `useRole()` que usen RPC `get_my_profile()` con roles `super_admin/admin/viewer` |
| ProtectedRoute | Guard basico (session + authUser) | Reemplazar por `RoleGuard` y `OnboardingGuard` separados |
| AdminLayout + Sidebar | Sidebar con 6 items (Asambleas, Unidades, Delegaciones, Soporte, Historial, Auditoria) | Reestructurar: items base para todos + seccion "Sistema" solo para super_admin. Agregar nombre usuario + badge rol en header |
| Asambleas (`/admin/asambleas`) | Listado con quorum por coeficiente | Mover a `/dashboard` o ruta equivalente |
| AsambleaDetalle | Dashboard con 3 cards + tabs Preguntas/Participantes | Mantener, agregar tab "Votaciones" con nuevo diseno V5 |
| TabPreguntas | Lista de preguntas con estado Borrador/Activa/Cerrada, orden, visibilidad | **Redisenar** segun Bloque D: cards con barras pill animadas, temporizador, badges pulsantes, botones Abrir/Cerrar con modales |
| ResultadosVotacion | Barras simples de progreso | **Redisenar**: barras pill con colores SI=verde/NO=rojo/ABSTENCION=gris, porcentaje coeficiente |
| Proyeccion (`/proyeccion/:id`) | Pantalla publica con quorum + resultados en cards | **Redisenar completamente**: fondo oscuro #0F172A, layout fullscreen, barras verticales, temporizador, pantalla de espera animada, boton fullscreen |
| QRAcreditacion | Escaner QR funcional | Sin cambios requeridos por V5 |
| Delegaciones | Tabla con confirmar/rechazar + audit trail | Sin cambios mayores |
| SoporteTickets | Tabla con filtros | Sin cambios mayores |
| HistorialConversaciones | Tabla con busqueda | Sin cambios mayores |
| Auditoria | Tabla paginada con filtros y exportar CSV | Mover a `/super-admin/logs` con diseno mejorado: badges coloreados por accion, drawer con JSON formateado |
| LandingPage (`/`) | Landing comercial completa | Sin cambios |

### Lo que NO EXISTE y hay que crear desde cero

| Componente | Bloque | Descripcion |
|---|---|---|
| `useProfile()` hook | A | Llama `get_my_profile()` RPC, cache con React Query |
| `useRole()` hook | A | Wrapper de useProfile con helpers (isSuperAdmin, isAdmin) |
| `RoleGuard` | A | Guard de ruta por roles permitidos |
| `OnboardingGuard` | A | Redirect a /onboarding si admin no ha completado onboarding |
| Pagina `/unauthorized` | A | Pagina simple con boton volver |
| Pagina `/onboarding` | B | Wizard 3 pasos (contrasena, perfil, copropiedad) con diseno oscuro |
| Pagina `/super-admin/usuarios` | C | Tabla de admins con invitacion, drawer detalle, acciones |
| Pagina `/super-admin/logs` | C | Auditoria mejorada con badges coloreados y drawer JSON |
| Hook `usePreguntas()` | D | Query + Realtime para vista `preguntas_con_resultados` |
| Tab "Votaciones" rediseñada | D | Cards con barras animadas, temporizador, modales abrir/cerrar |
| Proyeccion V5 | D | Pantalla fullscreen oscura con barras verticales |

---

## Plan de Implementacion (4 bloques secuenciales)

### BLOQUE A — Roles y Guards de Ruta

**Paso 1: Nuevos hooks**
- Crear `src/hooks/useProfile.ts`: llama `supabase.rpc('get_my_profile')`, retorna `{ profile, loading, error }`, usa React Query con key `['profile', userId]`
- Crear `src/hooks/useRole.ts`: usa `useProfile()`, retorna `{ rol, isSuperAdmin, isAdmin, copropiedad_id, loading }`

**Paso 2: Guards**
- Crear `src/components/guards/RoleGuard.tsx`: verifica rol en allowedRoles, redirect /unauthorized o /login
- Crear `src/components/guards/OnboardingGuard.tsx`: super_admin pasa siempre, admin sin onboarding redirect /onboarding

**Paso 3: Paginas nuevas**
- Crear `src/pages/Unauthorized.tsx`: pagina simple con mensaje y boton volver

**Paso 4: Actualizar AuthContext**
- Reemplazar la logica de `user_roles` por `get_my_profile()` RPC
- Cambiar tipo `AppRole` a `'super_admin' | 'admin' | 'viewer'`
- Actualizar `AuthUser` interface para incluir `onboarding_completado`, `nombre_completo`, etc.

**Paso 5: Actualizar Router (App.tsx)**
- Reestructurar rutas:
  - `/dashboard` con OnboardingGuard + RoleGuard(['super_admin','admin'])
  - `/super-admin/*` con RoleGuard(['super_admin'])
  - `/onboarding` con solo AuthGuard
  - `/proyeccion/:id` publico sin guard
  - `/unauthorized` pagina simple
- Las rutas `/admin/*` existentes se mantienen bajo `/dashboard` o se reorganizan

**Paso 6: Actualizar Sidebar**
- Mostrar/ocultar seccion "Sistema" (Usuarios, Logs) segun `isSuperAdmin`
- Header sidebar: nombre del usuario + badge rol con colores (super_admin=azul oscuro, admin=azul)

### BLOQUE B — Onboarding del Admin

**Paso 1: Pagina `/onboarding`**
- Crear `src/pages/Onboarding.tsx`
- Fondo gradiente oscuro #0F172A a #1B3A6B
- Card central blanco, rounded-2xl, sombra xl, max-w-lg
- Barra de progreso 3 pasos con colores (activo=azul, completado=verde, pendiente=gris)
- Paso guardado en sessionStorage

**Paso 2: Implementar los 3 pasos**
- Paso 1 (Seguridad): cambio de contrasena con indicador de fortaleza (4 barras, criterios visuales)
- Paso 2 (Perfil): nombre, telefono, cargo (select), guardado en estado local
- Paso 3 (Copropiedad): nombre read-only, NIT, direccion, email, upload logo a Storage
- Al finalizar: `supabase.rpc('complete_onboarding', {...})` + redirect a /dashboard

**Dependencia**: necesita libreria `canvas-confetti` para efecto al finalizar

### BLOQUE C — Panel Super Admin

**Paso 1: Pagina `/super-admin/usuarios`**
- Crear `src/pages/super-admin/Usuarios.tsx`
- Tabla con React Query llamando `supabase.rpc('list_admins')`
- Columnas: Avatar, Nombre, Email, Rol (badge), Copropiedad, Onboarding, Fecha, Acciones
- Modal "Invitar Administrador": email, nombre, copropiedad (select)
- Nota: inviteUserByEmail necesita Edge Function con Service Role Key
- Drawer lateral para ver detalle de usuario

**Paso 2: Pagina `/super-admin/logs`**
- Crear `src/pages/super-admin/Logs.tsx` (reutilizar logica de Auditoria.tsx)
- Mejorar con: filtro por copropiedad, badges coloreados por tipo de accion
- Drawer lateral 400px con JSON formateado (syntax highlighting)
- Exportar CSV con nombre `logs_asamblea360_{fecha}.csv`

### BLOQUE D — Preguntas + Proyeccion

**Paso 1: Hook usePreguntas**
- Crear `src/hooks/usePreguntas.ts`
- Query: `supabase.from('preguntas_con_resultados').select('*').eq('asamblea_id', id).order('orden')`
- Realtime en tablas `preguntas` y `registro_votos`

**Paso 2: Tab Votaciones rediseñada**
- Reescribir `TabPreguntas.tsx` segun V5:
  - Cards con numero + texto + badge estado (con punto pulsante para ABIERTA)
  - Info: tipo calculo, total votos, temporizador
  - Barras pill 8px: SI=#16A34A, NO=#DC2626, ABSTENCION=#94A3B8
  - Texto: "N votos (XX.X%)" + "XX.XX% coef"
  - Botones: Abrir Votacion (modal con minutos opcionales), Cerrar Votacion (modal confirmacion + RPC `cerrar_ronda_con_abstenciones`)
  - Boton projector que abre `/proyeccion/{asambleaId}` en nueva pestaña

**Paso 3: Proyeccion V5**
- Reescribir `src/pages/Proyeccion.tsx` completamente:
  - Pantalla de espera: fondo #0F172A, logo, texto animate-pulse
  - Pantalla activa: layout fullscreen 3 zonas (superior 20%, centro 40%, inferior 40%)
  - Zona superior: nombre + badge pulsante + temporizador grande
  - Zona centro: texto pregunta grande blanco
  - Zona inferior: 3 columnas con barras verticales (SI/NO/ABSTENCION)
  - Boton fullscreen flotante + soporte ?fullscreen=true

---

## Cambios en la Estructura de Archivos

```text
src/
  hooks/
    useProfile.ts          (NUEVO)
    useRole.ts             (NUEVO)
    usePreguntas.ts        (NUEVO)
  components/
    guards/
      RoleGuard.tsx        (NUEVO)
      OnboardingGuard.tsx  (NUEVO)
    AdminLayout.tsx        (MODIFICAR sidebar)
  contexts/
    AuthContext.tsx         (MODIFICAR: user_roles -> get_my_profile RPC)
  pages/
    Onboarding.tsx         (NUEVO)
    Unauthorized.tsx       (NUEVO)
    Proyeccion.tsx         (REESCRIBIR)
    Login.tsx              (MODIFICAR redirect)
    super-admin/
      Usuarios.tsx         (NUEVO)
      Logs.tsx             (NUEVO)
    admin/
      AsambleaDetalle.tsx  (MODIFICAR)
  types/
    database.ts            (MODIFICAR AppRole)
  App.tsx                  (MODIFICAR rutas)
```

---

## Riesgos y Consideraciones

1. **Edge Function para invitaciones**: `inviteUserByEmail` necesita Service Role Key. Se debe crear una Edge Function `invite-admin`. Si no existe, el boton mostrara mensaje informativo.

2. **Libreria canvas-confetti**: se necesita instalar para el efecto de celebracion en onboarding.

3. **Vista `preguntas_con_resultados`**: el Bloque D asume que esta vista ya existe en Supabase con GRANT SELECT TO anon. Hay que verificar.

4. **RPC `cerrar_ronda_con_abstenciones`**: el Bloque D asume que existe. Si no, la logica de cierre sera un simple UPDATE de estado.

5. **Cambio de sistema de roles**: pasar de `user_roles` tabla a `user_profiles` + `get_my_profile()` RPC es un cambio fundamental que afecta toda la autenticacion. Se debe implementar primero y verificar.

---

## Orden de Ejecucion Recomendado

1. Bloque A (Roles y Guards) — base para todo lo demas
2. Bloque B (Onboarding) — depende de A para guards
3. Bloque C (Super Admin) — depende de A para RoleGuard
4. Bloque D (Preguntas + Proyeccion) — independiente de B y C pero depende de A

Cada bloque se puede implementar y probar de forma independiente despues de A.
