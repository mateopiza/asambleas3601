# Arquitectura Técnica — Asamblea360

> Documento de referencia para desarrolladores que necesitan entender la arquitectura del sistema.

---

## 1. Visión general

Asamblea360 es una **SPA (Single Page Application)** construida en React que se conecta a un backend **Supabase** (Lovable Cloud). La lógica de votación es gestionada externamente por un bot de WhatsApp (VERA) orquestado por **n8n**.

### Principios de diseño

1. **Separación de responsabilidades**: El panel admin NO registra votos; solo los visualiza
2. **Multi-tenancy por copropiedad**: Todos los datos se filtran por `copropiedad_id`
3. **Seguridad por capas**: RLS en Supabase + guards en React + validación en RPCs
4. **Tiempo real**: Suscripciones Realtime para preguntas y votos
5. **Ciclo de vida efímero**: Cada copropiedad se configura, se usa para una asamblea, y se puede eliminar

---

## 2. Capas de la aplicación

### 2.1 Capa de presentación (React)

```
App.tsx (Router)
├── LandingPage          → Público, SEO, conversión
├── Login / Register     → Auth con Supabase
├── Onboarding           → Wizard 3 pasos (post-registro)
├── AcceptInvitation     → Flujo de invitación
├── Proyeccion           → Público, tiempo real
│
├── AdminLayout          → Sidebar + guards + Vera chat
│   ├── Asambleas        → CRUD asambleas
│   ├── AsambleaDetalle  → Tabs: participantes, preguntas
│   ├── Unidades         → CRUD unidades
│   ├── Votantes         → Centro acreditación QR
│   ├── Delegaciones     → Gestión poderes
│   ├── Soporte          → Tickets
│   ├── Historial        → Conversaciones bot
│   ├── Auditoria        → Logs
│   ├── Convocatoria     → Envío convocatorias
│   └── Copropiedad      → Setup/config (super_admin)
│
└── SuperAdmin
    ├── Usuarios          → Gestión usuarios
    └── Logs              → Visor avanzado
```

### 2.2 Capa de estado

| Herramienta | Uso |
|-------------|-----|
| `AuthContext` | Sesión, perfil, rol (React Context) |
| `TanStack Query` | Cache de datos remotos, invalidación, refetch |
| `useState` local | Estado de UI (modales, formularios, filtros) |
| `Supabase Realtime` | Suscripciones a cambios en preguntas y votos |

### 2.3 Capa de datos (Supabase)

```
Cliente Supabase (client.ts)
    │
    ├── supabase.from('tabla')       → CRUD directo (con RLS)
    ├── supabase.rpc('funcion')      → Funciones remotas
    ├── supabase.storage             → Upload/download archivos
    ├── supabase.auth                → Autenticación
    └── supabase.channel()           → Realtime subscriptions
```

---

## 3. Seguridad

### 3.1 Autenticación

```
[Browser] → supabase.auth.signInWithPassword()
         → supabase.auth.signUp()
         → JWT token almacenado automáticamente
```

### 3.2 Autorización (3 capas)

```
Capa 1: RLS en Supabase
  └── has_role(auth.uid(), 'admin'::app_role)
  └── Filtro por copropiedad_id

Capa 2: Guards en React
  └── ProtectedRoute → requiere sesión activa
  └── RoleGuard → requiere rol específico
  └── OnboardingGuard → requiere onboarding completado

Capa 3: RPCs con validación
  └── get_my_profile() → solo tu perfil
  └── create_invitation() → solo super_admin
  └── accept_invitation() → valida token + email
```

### 3.3 Tabla de roles

```sql
CREATE TABLE user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    role app_role NOT NULL,
    UNIQUE(user_id, role)
);

-- Función anti-recursión para RLS
CREATE FUNCTION has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL STABLE SECURITY DEFINER
SET search_path = public
AS $$ SELECT EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_id = _user_id AND role = _role
) $$;
```

---

## 4. Flujos principales

### 4.1 Crear asamblea y votar

```
1. Super Admin configura copropiedad
2. Super Admin crea unidades (manual o CSV)
3. Admin crea asamblea (estado: CONVOCADA)
4. Admin importa participantes desde unidades
5. Admin genera QR para cada participante
6. Día de asamblea: cambiar estado a EN_SESION
7. Acreditación por QR presencial
8. Admin crea preguntas y las abre
9. Bot VERA envía preguntas por WhatsApp
10. Participantes votan por WhatsApp → registro_votos
11. Resultados se actualizan en tiempo real
12. Admin cierra rondas (auto-abstenciones)
13. Cambiar estado a CERRADA
14. Exportar resultados y auditoría
```

### 4.2 Flujo de invitación de administradores

```
Super Admin:
  create_invitation(email, 'admin', copropiedad_id)
    → Genera token UUID
    → Link: /accept-invitation?token=xxx

Invitado:
  1. Abre link → validate_invitation_token(token)
  2. Si no tiene cuenta → /register
  3. Si tiene cuenta → /login
  4. accept_invitation(token, nombre, telefono, cargo)
     → user_profiles actualizado
     → user_roles insertado
     → onboarding_completado = true
  5. Redirige a /admin
```

### 4.3 Acreditación por QR

```
Admin abre /admin/asamblea/:id/qr
  → Activa cámara
  → jsQR decodifica QR token
  → supabase.rpc('acreditar_participante', { p_qr_token })
    → Valida: ¿token existe? ¿no invalidado? ¿no acreditado?
    → Actualiza estado_acreditacion = 'acreditado'
    → Retorna { ok, nombre, unidad, quorum }
  → UI muestra resultado
```

---

## 5. Exportación e importación de datos

### Patrón de exportación CSV

Todas las exportaciones siguen el mismo patrón:

```typescript
const exportToCSV = (data: any[], filename: string) => {
  const BOM = '\uFEFF'; // UTF-8 BOM para Excel
  const escape = (val: string) => `"${(val || '').replace(/"/g, '""')}"`;
  const header = 'Col1,Col2,Col3\n';
  const rows = data.map(row =>
    [escape(row.col1), escape(row.col2), escape(row.col3)].join(',')
  ).join('\n');
  
  const blob = new Blob([BOM + header + rows], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  // ... trigger download
};
```

### Importación CSV

- Validación por fila con informe detallado de errores
- Previsualización codificada por colores (verde = válido, rojo = error)
- Modo "upsert" opcional para actualizar registros existentes
- Plantilla descargable con columnas esperadas y fila de ejemplo

---

## 6. Integración con IA (Vera)

### Flujo

```
VeraChatBubble (React)
    │ fetch POST /functions/v1/vera-chat
    │ Body: { messages, copropiedadContext }
    │ Headers: Authorization: Bearer <anon_key>
    ▼
vera-chat Edge Function (Deno)
    │ Construye system prompt + contexto
    │ fetch POST ai.gateway.lovable.dev/v1/chat/completions
    │ Headers: Authorization: Bearer <LOVABLE_API_KEY>
    │ Body: { model, messages, stream: true }
    ▼
Lovable AI Gateway → Google Gemini 3 Flash Preview
    │ SSE stream
    ▼
Edge Function → retorna stream al cliente
    ▼
VeraChatBubble → parsea SSE token por token → actualiza UI
```

### System prompt

Vera está instruida como experta en:
- Ley 675 de 2001 (Propiedad Horizontal en Colombia)
- Procesos de asamblea (convocatoria, quórum, votación, actas)
- Uso de la plataforma Asamblea360
- Gestión de delegaciones, coeficientes, mayorías calificadas

---

## 7. Realtime

### Suscripciones activas

```typescript
// En usePreguntas.ts
supabase.channel(`preguntas-rt-${asambleaId}`)
  .on('postgres_changes', {
    event: 'UPDATE',
    schema: 'public',
    table: 'preguntas',
    filter: `asamblea_id=eq.${asambleaId}`,
  }, callback)
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'registro_votos',
  }, callback)
  .subscribe();
```

Esto permite que:
- Cuando el admin abre/cierra una pregunta, la proyección se actualiza instantáneamente
- Cuando un participante vota vía WhatsApp, los resultados se refrescan en el panel

---

## 8. Convenciones de código

### Nombrado

| Tipo | Convención | Ejemplo |
|------|-----------|---------|
| Componentes | PascalCase | `AsambleaFormModal.tsx` |
| Hooks | camelCase con `use` | `usePreguntas.ts` |
| Páginas | PascalCase | `Asambleas.tsx` |
| Utilidades | camelCase | `utils.ts` |
| Tablas DB | snake_case | `participantes_asamblea` |
| RPCs | snake_case | `get_my_profile` |
| Enums TS | UPPER_CASE | `CONVOCADA`, `EN_SESION` |

### Estilos

- Usar tokens semánticos de Tailwind (`bg-primary`, `text-foreground`), nunca colores directos
- Componentes shadcn/ui como base
- CSS custom solo en `index.css` con variables CSS

### Manejo de errores

- Toast notifications para feedback al usuario
- `console.error` para logging de desarrollo
- Try/catch en todas las operaciones async
- `.maybeSingle()` en vez de `.single()` para evitar crashes

---

## 9. Testing

```bash
# Ejecutar tests
npm test

# Ejecutar test específico
npx vitest run src/test/example.test.ts
```

Framework: Vitest con happy-dom.

---

## 10. Deploy

### Frontend
- Automático vía Lovable (botón Publish)
- O manual: build con `npm run build`, deploy del directorio `dist/`

### Backend (Edge Functions)
- Se despliegan automáticamente al guardar cambios en Lovable
- Configuración en `supabase/config.toml`

### URL de producción
- Preview: `https://id-preview--53c506a5-c046-4415-8bfc-cd06a2bed56b.lovable.app`
- Publicada: `https://assemble-wise.lovable.app`
