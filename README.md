# Asamblea360

> Plataforma de gestión de asambleas digitales para Propiedad Horizontal en Colombia.  
> Parte del ecosistema **Soluciones 360 Technology (S360T)**.

![Stack](https://img.shields.io/badge/React-18-blue) ![Stack](https://img.shields.io/badge/TypeScript-5-blue) ![Stack](https://img.shields.io/badge/Supabase-Cloud-green) ![Stack](https://img.shields.io/badge/Tailwind-CSS-purple)

---

## 📋 Tabla de contenidos

- [Descripción general](#descripción-general)
- [Arquitectura](#arquitectura)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Stack tecnológico](#stack-tecnológico)
- [Roles y permisos](#roles-y-permisos)
- [Módulos funcionales](#módulos-funcionales)
- [Flujo de autenticación](#flujo-de-autenticación)
- [Integración con IA (Vera)](#integración-con-ia-vera)
- [Base de datos](#base-de-datos)
- [Edge Functions](#edge-functions)
- [Reglas de negocio](#reglas-de-negocio)
- [Instalación local](#instalación-local)
- [Variables de entorno](#variables-de-entorno)
- [Documentación adicional](#documentación-adicional)

---

## Descripción general

Asamblea360 permite a las copropiedades colombianas gestionar todo el ciclo de vida de sus asambleas generales de propietarios:

1. **Configuración**: Crear copropiedad, registrar unidades y propietarios
2. **Convocatoria**: Programar asamblea, generar convocatorias
3. **Acreditación**: Verificar asistencia por QR (presencial) o código OTP (virtual)
4. **Votación**: Gestionar preguntas, abrir/cerrar rondas, calcular resultados
5. **Proyección en vivo**: Pantalla pública con resultados en tiempo real
6. **Delegaciones**: Gestionar poderes de representación
7. **Auditoría**: Trazabilidad completa de todas las acciones

### Usuarios del sistema

| Perfil | Descripción |
|--------|------------|
| **Super Admin** (S360T) | Configura copropiedades, gestiona usuarios del sistema, acceso global |
| **Administrador** | Gestiona asambleas de su copropiedad asignada |
| **Viewer** | Acceso de solo lectura a los datos de la copropiedad |
| **Participante** | Propietario/delegado que vota vía WhatsApp (bot externo VERA) |

---

## Arquitectura

```
┌─────────────────────────────────────────────────────────┐
│                    FRONTEND (React SPA)                  │
│  Landing Page │ Panel Admin │ Proyección Pública         │
└──────────────────────┬──────────────────────────────────┘
                       │ HTTPS
┌──────────────────────▼──────────────────────────────────┐
│                  SUPABASE (Lovable Cloud)                │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌───────────┐  │
│  │ Auth     │ │ Database │ │ Storage  │ │ Edge Func │  │
│  │ (email)  │ │ (Postgres)│ │ (logos)  │ │ (vera-chat)│ │
│  └──────────┘ └──────────┘ └──────────┘ └───────────┘  │
└──────────────────────┬──────────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────────┐
│              INTEGRACIONES EXTERNAS                      │
│  ┌──────────┐ ┌──────────┐ ┌──────────────────────┐    │
│  │ n8n      │ │ WhatsApp │ │ Lovable AI Gateway   │    │
│  │ Workflows│ │ Bot VERA │ │ (Gemini / GPT-5)     │    │
│  └──────────┘ └──────────┘ └──────────────────────┘    │
└─────────────────────────────────────────────────────────┘
```

### Flujo de datos de votación

```
Participante → WhatsApp → Bot VERA (n8n) → registro_votos (Supabase)
                                                    │
                                                    ▼ Realtime
                                          Panel Admin / Proyección
```

> **⚠️ Regla crítica**: Los votos NUNCA se registran desde el panel admin. Son gestionados exclusivamente por el bot VERA vía n8n. El panel solo tiene acceso de lectura a resultados.

---

## Estructura del proyecto

```
src/
├── App.tsx                          # Router principal
├── main.tsx                         # Punto de entrada
├── index.css                        # Design tokens y estilos globales
│
├── components/
│   ├── AdminLayout.tsx              # Layout principal con sidebar
│   ├── NavLink.tsx                  # Link de navegación activo
│   ├── PageInfoBanner.tsx           # Banner informativo contextual
│   ├── ProtectedRoute.tsx           # Guard de autenticación
│   ├── VeraChatBubble.tsx           # Chat flotante con IA (Vera)
│   │
│   ├── guards/
│   │   ├── RoleGuard.tsx            # Guard por rol (super_admin, admin, viewer)
│   │   └── OnboardingGuard.tsx      # Redirige a /onboarding si no completó setup
│   │
│   ├── asamblea/                    # Componentes del módulo de asambleas
│   │   ├── AsambleaFormModal.tsx    # Formulario crear/editar asamblea
│   │   ├── EstadoAsambleaControl.tsx # Control de máquina de estados
│   │   ├── ImportarCSVModal.tsx     # Importación masiva de participantes
│   │   ├── ParticipanteFormModal.tsx # CRUD individual de participante
│   │   ├── PreguntaFormModal.tsx    # CRUD de preguntas de votación
│   │   ├── ResultadosVotacion.tsx   # Visualización de resultados
│   │   ├── TabParticipantes.tsx     # Tab de participantes en detalle
│   │   └── TabPreguntas.tsx         # Tab de preguntas en detalle
│   │
│   ├── unidades/                    # Componentes del módulo de unidades
│   │   ├── ImportarUnidadesCSVModal.tsx # Importación masiva
│   │   ├── TiposUnidadConfig.tsx    # Configuración de tipos personalizados
│   │   └── UnidadFormModal.tsx      # CRUD individual
│   │
│   └── ui/                          # shadcn/ui (auto-generado)
│
├── contexts/
│   └── AuthContext.tsx              # Estado global de autenticación
│
├── hooks/
│   ├── useProfile.ts               # Perfil del usuario (RPC get_my_profile)
│   ├── useRole.ts                   # Rol y permisos derivados
│   ├── useInvitations.ts           # CRUD de invitaciones
│   ├── usePreguntas.ts             # Preguntas + Realtime
│   ├── use-toast.ts                # Sistema de notificaciones
│   └── use-mobile.tsx              # Detección de viewport móvil
│
├── integrations/
│   └── supabase/
│       └── client.ts               # Cliente Supabase configurado
│
├── lib/
│   └── utils.ts                    # Utilidades (cn, etc.)
│
├── pages/
│   ├── LandingPage.tsx             # Página comercial pública (/)
│   ├── Login.tsx                   # Inicio de sesión (/login)
│   ├── Register.tsx                # Registro (/register)
│   ├── Onboarding.tsx              # Wizard de configuración inicial (/onboarding)
│   ├── AcceptInvitation.tsx        # Aceptar invitación (/accept-invitation)
│   ├── Proyeccion.tsx              # Proyección pública en vivo (/proyeccion/:id)
│   ├── StatusPage.tsx              # Estado del sistema (/status)
│   ├── Unauthorized.tsx            # Acceso denegado (/unauthorized)
│   ├── NotFound.tsx                # 404
│   │
│   ├── admin/                      # Módulos administrativos (/admin/*)
│   │   ├── Asambleas.tsx           # Listado de asambleas
│   │   ├── AsambleaDetalle.tsx     # Detalle con tabs (participantes, preguntas)
│   │   ├── QRAcreditacion.tsx      # Escáner QR de acreditación
│   │   ├── Votantes.tsx            # Centro de acreditación
│   │   ├── Unidades.tsx            # Gestión de unidades inmobiliarias
│   │   ├── Convocatoria.tsx        # Preparación de convocatorias
│   │   ├── Delegaciones.tsx        # Gestión de delegaciones de voto
│   │   ├── SoporteTickets.tsx      # Tickets de soporte
│   │   ├── HistorialConversaciones.tsx # Historial del bot VERA
│   │   ├── Auditoria.tsx           # Logs de auditoría
│   │   └── CopropiedadConfig.tsx   # Setup/edición de copropiedad
│   │
│   └── super-admin/                # Módulos exclusivos super admin
│       ├── Usuarios.tsx            # Gestión de usuarios e invitaciones
│       └── Logs.tsx                # Visor avanzado de logs
│
├── types/
│   └── database.ts                 # Tipos TypeScript del esquema DB
│
└── test/
    ├── setup.ts
    └── example.test.ts

supabase/
├── config.toml                     # Configuración de edge functions
└── functions/
    └── vera-chat/
        └── index.ts                # Edge function del chat IA

docs/
├── esquema-completo-frontend.md    # Mapeo completo DB ↔ Frontend
├── migracion_corregida.sql         # Script SQL definitivo
├── migration-invitations.sql       # Migración de invitaciones
├── supabase-schema-migration.md    # Estrategia de migración
└── arquitectura.md                 # Arquitectura detallada (este doc)
```

---

## Stack tecnológico

| Capa | Tecnología | Propósito |
|------|-----------|-----------|
| **UI** | React 18 + TypeScript | SPA con tipado estricto |
| **Estilos** | Tailwind CSS + shadcn/ui | Design system con tokens semánticos |
| **Routing** | React Router v6 | Rutas anidadas con guards |
| **Estado** | TanStack React Query | Cache, sincronización, stale-while-revalidate |
| **Animaciones** | Framer Motion | Transiciones en landing page |
| **Backend** | Supabase (Lovable Cloud) | Auth, DB, Storage, Edge Functions, Realtime |
| **IA** | Lovable AI Gateway (Gemini) | Chat asistente Vera |
| **Bot WhatsApp** | n8n + VERA | Gestión de votaciones externas |
| **QR** | jsQR | Decodificación de códigos QR en browser |
| **Build** | Vite | Bundler y dev server |

---

## Roles y permisos

### Jerarquía de roles

```
super_admin (acceso global)
  └── admin (acceso a su copropiedad)
        └── viewer (solo lectura de su copropiedad)
```

### Implementación técnica

| Componente | Función |
|-----------|---------|
| `user_roles` (tabla) | Almacena la relación `user_id ↔ role` |
| `has_role(user_id, role)` | Función SQL SECURITY DEFINER para RLS |
| `get_my_profile()` | RPC que retorna perfil + rol del usuario autenticado |
| `useRole()` hook | Expone `isSuperAdmin`, `isAdmin`, `rol`, `copropiedad_id` |
| `RoleGuard` | Componente React que verifica rol antes de renderizar |
| `OnboardingGuard` | Redirige a `/onboarding` si `onboarding_completado = false` |

### Matriz de acceso por módulo

| Módulo | super_admin | admin | viewer |
|--------|:-----------:|:-----:|:------:|
| Asambleas | ✅ (todas) | ✅ (su copropiedad) | 👁️ |
| Unidades | ✅ | ✅ | 👁️ |
| Votantes/QR | ✅ | ✅ | 👁️ |
| Delegaciones | ✅ | ✅ | 👁️ |
| Soporte | ✅ | ✅ | 👁️ |
| Historial | ✅ | ✅ | 👁️ |
| Auditoría | ✅ | ✅ | 👁️ |
| Convocatoria | ✅ | ✅ | ❌ |
| **Copropiedad** | ✅ | ❌ | ❌ |
| **Usuarios** | ✅ | ❌ | ❌ |
| **Logs sistema** | ✅ | ❌ | ❌ |
| Chat Vera | ✅ | ✅ | ✅ |
| Proyección | 🌐 Público | 🌐 | 🌐 |

---

## Módulos funcionales

### 1. 🏠 Configuración de Copropiedad (`/admin/copropiedad`)

**Solo Super Admin.** Setup inicial o edición de los datos maestros de la copropiedad.

- **Crear nueva**: Si no existe ninguna copropiedad, muestra wizard de setup
- **Editar existente**: Formulario con nombre, NIT, dirección, ciudad, contacto, logo
- **Eliminar**: Para resetear e instalar en otra unidad (ciclo de vida por asamblea)
- **Logo**: Upload a Supabase Storage (`copropiedades/{id}/logo.{ext}`)

### 2. 📅 Asambleas (`/admin/asambleas`, `/admin/asamblea/:id`)

Gestión del ciclo completo de asambleas.

**Máquina de estados:**
```
CONVOCADA → EN_SESION → CERRADA
    │                      
    └──→ CANCELADA
```

**Detalle de asamblea** (tabs):
- **Participantes**: CRUD + importación CSV masiva + cálculo de quórum
- **Preguntas**: CRUD + ordenamiento drag + apertura/cierre de rondas + resultados en tiempo real

### 3. 🏘️ Propietarios / Unidades (`/admin/unidades`)

Catálogo de unidades inmobiliarias de la copropiedad.

- CRUD individual y masivo (importación CSV)
- Tipos configurables: apartamento, penthouse, local comercial, parqueadero, depósito, oficina
- **Validación de coeficientes**: La suma de todos los coeficientes debe ser exactamente 100.0000%
- Exportación CSV + plantilla descargable

### 4. 📱 Votantes / QR (`/admin/votantes`, `/admin/asamblea/:id/qr`)

Centro de acreditación para asambleas presenciales.

- Lista de asambleas con botón "Escanear QR"
- Escáner QR usando cámara del dispositivo (jsQR)
- Llama a RPC `acreditar_participante` al decodificar
- Feedback inmediato: ✅ acreditado, ⚠️ ya acreditado, ❌ QR inválido

### 5. 📧 Convocatoria (`/admin/convocatoria`)

Preparación y simulación de envío de convocatorias por email.

### 6. 🤝 Delegaciones (`/admin/delegaciones`)

Gestión de poderes de representación entre propietarios.

- Tabs por estado: Pendiente, Confirmado, Rechazado
- Al confirmar delegación: el propietario original queda `bloqueado_por_delegacion = true`
- Registro en audit_logs
- Exportación CSV + plantilla

### 7. 🎫 Soporte (`/admin/soporte`)

Tickets generados por participantes durante la asamblea.

- Filtros por estado: abierto, en_proceso, cerrado
- Prioridades: baja, media, alta
- Exportación CSV + plantilla

### 8. 💬 Historial (`/admin/historial`)

Registro de conversaciones del bot VERA con participantes vía WhatsApp.

- Solo lectura (datos generados por n8n)
- Exportación CSV

### 9. 📊 Auditoría (`/admin/auditoria`)

Trazabilidad completa de acciones del sistema.

- Filtros por tipo de acción
- Datos JSON expandibles
- Exportación CSV

### 10. 📺 Proyección en vivo (`/proyeccion/:id`)

Pantalla pública (sin autenticación) para mostrar en asamblea.

- Resultados en tiempo real vía Supabase Realtime
- Barras de progreso por opción
- Toggle de visibilidad por pregunta desde el panel admin

### 11. 🤖 Chat Vera (burbuja flotante)

Asistente IA integrado en todo el panel admin.

- Streaming token por token
- Prompt especializado en Propiedad Horizontal colombiana
- Contexto de la copropiedad actual
- Powered by Lovable AI Gateway (Gemini)

---

## Flujo de autenticación

```
┌─────────┐     ┌──────────┐     ┌───────────────┐     ┌───────────┐
│ /login  │────▶│ Supabase │────▶│ AuthContext    │────▶│ Dashboard │
│         │     │ Auth     │     │ get_my_profile │     │ /admin    │
└─────────┘     └──────────┘     └───────────────┘     └───────────┘
                                        │
                                        ▼ onboarding_completado?
                                   ┌─────────────┐
                                   │ /onboarding  │
                                   │ (3 pasos)    │
                                   └─────────────┘
```

### Onboarding (nuevos administradores)

1. **Seguridad**: Cambio obligatorio de contraseña con indicador de fortaleza
2. **Perfil**: Nombre completo, teléfono, cargo
3. **Copropiedad**: NIT, dirección, email de contacto, logo (solo admin, no super_admin)

### Flujo de invitaciones

```
Super Admin → create_invitation(email, rol, copropiedad_id)
    │
    ▼
Email con link → /accept-invitation?token=xxx
    │
    ▼
validate_invitation_token(token) → mostrar datos
    │
    ▼
Registro / Login → accept_invitation(token, datos_perfil)
    │
    ▼
user_profiles actualizado + user_roles insertado + onboarding_completado = true
```

---

## Integración con IA (Vera)

### Arquitectura

```
Frontend (VeraChatBubble.tsx)
    │ POST /functions/v1/vera-chat
    ▼
Edge Function (vera-chat/index.ts)
    │ POST https://ai.gateway.lovable.dev/v1/chat/completions
    ▼
Lovable AI Gateway → Google Gemini 3 Flash Preview
```

### Características

- **Modelo**: `google/gemini-3-flash-preview`
- **Streaming**: SSE con parsing token por token
- **System prompt**: Especializado en Ley 675/2001, procesos de asamblea, propiedad horizontal
- **Contexto**: Recibe datos de la copropiedad actual (nombre, ciudad, NIT)
- **Rate limiting**: Manejo de errores 429 (rate limit) y 402 (créditos agotados)

### Futuro: integración con n8n

Vera puede extenderse para ejecutar acciones vía workflows de n8n:
- Crear tickets de soporte
- Consultar estado de asambleas
- Buscar información de unidades

---

## Base de datos

### Tablas principales

| Tabla | Descripción | Filtro principal |
|-------|------------|-----------------|
| `copropiedades` | Datos maestros de la copropiedad | — |
| `asambleas` | Eventos de asamblea | `copropiedad_id` |
| `participantes_asamblea` | Censo de participantes por asamblea | `asamblea_id` |
| `preguntas` | Preguntas de votación | `asamblea_id` |
| `registro_votos` | Votos individuales (solo insert vía bot) | `pregunta_id` |
| `resultados_pregunta` | Resultados agregados | `pregunta_id` |
| `unidades` | Unidades inmobiliarias | `copropiedad_id` |
| `delegaciones` | Poderes de representación | `copropiedad_id` |
| `audit_logs` | Trazabilidad de acciones | `copropiedad_id` |
| `soporte_tickets` | Tickets de soporte | `copropiedad_id` |
| `conversations_history` | Historial del bot VERA | `copropiedad_id` |
| `user_profiles` | Perfiles de usuario | `user_id` |
| `user_roles` | Roles de acceso | `user_id` |
| `invitations` | Invitaciones de administradores | — |

### Vistas

| Vista | Descripción | Acceso |
|-------|------------|--------|
| `preguntas_con_resultados` | Preguntas + resultados + countdown | `anon` (proyección pública) |

### RPCs (Funciones remotas)

| RPC | Descripción | Acceso |
|-----|------------|--------|
| `get_my_profile()` | Retorna perfil + rol del usuario autenticado | `authenticated` |
| `complete_onboarding(...)` | Completa el wizard de onboarding | `authenticated` |
| `list_admins()` | Lista todos los administradores | `super_admin` |
| `create_invitation(...)` | Crea invitación con token | `super_admin` |
| `validate_invitation_token(...)` | Valida token de invitación | `anon` / `authenticated` |
| `accept_invitation(...)` | Acepta invitación y configura perfil | `authenticated` |
| `acreditar_participante(...)` | Acredita vía QR | `authenticated` |
| `cerrar_ronda_con_abstenciones(...)` | Cierra pregunta + auto-abstenciones | `authenticated` |

### Realtime (Suscripciones)

| Tabla | Evento | Uso |
|-------|--------|-----|
| `preguntas` | `UPDATE` | Actualizar estado de preguntas en tiempo real |
| `registro_votos` | `INSERT` | Refrescar resultados al recibir nuevos votos |

### Storage

| Bucket | Uso |
|--------|-----|
| `copropiedades` | Logos de copropiedades (`{id}/logo.{ext}`) |

### Seguridad (RLS)

- Todas las tablas tienen RLS habilitado
- `has_role(user_id, role)`: Función SECURITY DEFINER que evita recursión en políticas
- Datos filtrados por `copropiedad_id` para admin/viewer
- Super admin tiene acceso global
- Proyección pública (`preguntas_con_resultados`) accesible por `anon`

> 📄 Documentación detallada del esquema: [`docs/esquema-completo-frontend.md`](docs/esquema-completo-frontend.md)

---

## Edge Functions

### `vera-chat`

| Propiedad | Valor |
|-----------|-------|
| Ruta | `POST /functions/v1/vera-chat` |
| JWT | No requerido (`verify_jwt = false`) |
| Modelo | `google/gemini-3-flash-preview` |
| Streaming | Sí (SSE) |
| Input | `{ messages: Message[], copropiedadContext?: {...} }` |
| Output | Stream de SSE con tokens |

---

## Reglas de negocio

### Coeficientes

- La suma de coeficientes de todas las unidades de una copropiedad debe ser **exactamente 100.0000%**
- El sistema muestra advertencia si la suma es incorrecta
- Se valida tanto en formularios individuales como en importación CSV

### Quórum

- Se calcula como: `Σ coeficiente(acreditados) / Σ coeficiente(total) × 100`
- Se puede configurar un `quorum_minimo_pct` por asamblea
- Barra visual en el detalle de la asamblea

### Mayoría calificada

- Decisiones específicas requieren un umbral del **70%** de coeficiente
- El sistema calcula automáticamente si se alcanza

### Delegaciones

- Un propietario puede delegar su voto a otro participante
- Al confirmar delegación: el propietario queda `bloqueado_por_delegacion = true`
- El delegado acumula el coeficiente delegado
- Límite de delegaciones por persona (campo `cupo`)

### Votación

- **Los votos se registran EXCLUSIVAMENTE vía el bot VERA (n8n/WhatsApp)**
- El panel admin tiene acceso de **solo lectura** a resultados
- Al cerrar una ronda: se auto-generan votos de abstención para quienes no votaron
- Tipos de cálculo: `COEFICIENTE` (ponderado) o `NOMINAL` (1 persona = 1 voto)

### Ciclo de vida de la copropiedad

La plataforma está diseñada para uso por asamblea:
1. Configurar copropiedad → 2. Crear asamblea → 3. Ejecutar → 4. Cerrar → 5. Eliminar copropiedad → Repetir

---

## Instalación local

```bash
# Clonar el repositorio
git clone <URL_DEL_REPO>
cd asamblea360

# Instalar dependencias
npm install

# Iniciar servidor de desarrollo
npm run dev

# Ejecutar tests
npm test
```

### Requisitos

- Node.js 18+
- npm o bun

---

## Variables de entorno

| Variable | Descripción | Dónde |
|----------|------------|-------|
| `VITE_SUPABASE_URL` | URL del proyecto Supabase | `.env` / Lovable |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Clave pública de Supabase | `.env` / Lovable |
| `LOVABLE_API_KEY` | Clave del gateway de IA (auto-generada) | Supabase Secrets |

---

## Documentación adicional

| Documento | Descripción |
|-----------|------------|
| [`docs/esquema-completo-frontend.md`](docs/esquema-completo-frontend.md) | Mapeo completo de cada tabla, vista, RPC y su uso en el frontend |
| [`docs/migracion_corregida.sql`](docs/migracion_corregida.sql) | Script SQL definitivo para sincronizar la instancia de Supabase |
| [`docs/migration-invitations.sql`](docs/migration-invitations.sql) | Migración específica del sistema de invitaciones |
| [`docs/supabase-schema-migration.md`](docs/supabase-schema-migration.md) | Estrategia de migración del esquema |
| [`docs/arquitectura.md`](docs/arquitectura.md) | Diagramas de arquitectura y flujos detallados |

---

## Licencia

Proyecto privado — © Soluciones 360 Technology (S360T)
