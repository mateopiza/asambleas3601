

# Plan: Implementar Sistema Completo de Invitaciones para Administradores

## Resumen

Crear el flujo completo donde un Super Admin genera invitaciones con token unico, el usuario invitado abre un link, crea su cuenta, completa sus datos y accede al Dashboard Admin. Se reorganizan las rutas segun la estructura solicitada.

---

## Cambios a implementar

### 1. Migracion SQL - Tabla `invitations` y RPCs

Crear migracion con:

- **Tabla `invitations`**: id (UUID PK), token (UUID unique), email, rol (admin/viewer), copropiedad_id (FK), created_by, used (boolean), used_at, used_by, expires_at, created_at
- **RLS**: Solo super_admin puede SELECT/INSERT via funcion `has_role()`
- **RPC `create_invitation`** (SECURITY DEFINER): Valida caller super_admin, genera UUID, inserta invitacion, retorna token
- **RPC `validate_invitation_token`** (SECURITY DEFINER, acceso anonimo): Valida token no usado y no expirado, retorna email/rol/copropiedad_nombre
- **RPC `accept_invitation`** (SECURITY DEFINER): Marca invitacion como usada, actualiza user_profiles con nombre/telefono/cargo, marca onboarding_completado = true
- **Actualizar trigger `handle_new_user`**: Si existe invitacion pendiente para el email del nuevo usuario, asignar rol y copropiedad_id de la invitacion; insertar en `user_roles` tambien

### 2. Nueva pagina: `src/pages/AcceptInvitation.tsx`

Pagina publica (sin autenticacion) con 3 estados:

- **Validando**: Spinner mientras llama `validate_invitation_token` con el token del query param
- **Token invalido/expirado**: Mensaje de error con link al login
- **Token valido**: Muestra datos de la invitacion (email, copropiedad, rol) + formulario con:
  - Contrasena + confirmacion (mismos criterios de fortaleza que Register.tsx)
  - Nombre completo
  - Telefono (opcional)
  - Cargo (selector: Administrador PH, Contador/Revisor Fiscal, Asistente Adm., Otro)
  - Al enviar: `signUp` con email de la invitacion, luego `accept_invitation(token, nombre, telefono, cargo)`, redirige a `/admin/asambleas`

### 3. Nuevo hook: `src/hooks/useInvitations.ts`

Hook con react-query:
- `useInvitations()`: Lista invitaciones (query a tabla `invitations` filtrada por created_by)
- `useCreateInvitation()`: Mutation que llama RPC `create_invitation`, retorna token

### 4. Actualizar `src/pages/super-admin/Usuarios.tsx`

- Reemplazar la llamada a edge function `invite-admin` por el RPC `create_invitation`
- Quitar campo "Nombre completo" del dialogo de invitacion (el nombre lo pone el invitado)
- Al crear invitacion exitosamente, mostrar modal con el link generado (`/accept-invitation?token=xxx`) y boton "Copiar link"
- Agregar tab o seccion "Invitaciones" que muestre lista con estado (pendiente/usada/expirada) y acciones (copiar link, reenviar)

### 5. Actualizar `src/App.tsx` - Rutas

Agregar ruta publica:
```
<Route path="/accept-invitation" element={<AcceptInvitation />} />
```

La estructura de rutas queda:
- `/login` - Login (publico)
- `/register` - Registro Super Admin (publico)
- `/accept-invitation` - Aceptar invitacion (publico)
- `/onboarding` - Completar datos post-registro (protegido)
- `/admin/*` - Dashboard Admin (protegido + role guard)
- `/super-admin/*` - Panel Super Admin (protegido + role guard super_admin)
- `/proyeccion/:id` - Proyeccion publica

### 6. Actualizar `src/types/database.ts`

Agregar interface:
```typescript
export interface Invitation {
  id: string;
  token: string;
  email: string;
  rol: 'admin' | 'viewer';
  copropiedad_id: string;
  copropiedad_nombre?: string;
  created_by: string | null;
  used: boolean;
  used_at: string | null;
  used_by: string | null;
  expires_at: string;
  created_at: string;
}
```

---

## Detalles tecnicos

### Seguridad
- Tokens son UUIDs v4 (suficientemente aleatorios para uso de invitacion)
- Invitaciones expiran en 7 dias por defecto
- Solo se pueden usar una vez (campo `used` + `used_at`)
- Solo super_admin puede crearlas (validado server-side en el RPC con `has_role()`)
- El email de la cuenta creada debe coincidir con el de la invitacion
- Roles se almacenan en tabla separada `user_roles` (no en profiles), siguiendo las instrucciones de seguridad

### Flujo completo
```text
Super Admin en /super-admin/usuarios
  --> Click "Invitar Administrador"
  --> Ingresa email + selecciona copropiedad + rol
  --> Llama create_invitation RPC
  --> Recibe token, muestra link copiable

Usuario invitado abre /accept-invitation?token=xxx
  --> validate_invitation_token retorna datos
  --> Completa formulario (password + nombre + telefono + cargo)
  --> signUp crea cuenta en Supabase Auth
  --> Trigger handle_new_user crea user_profile con rol/copropiedad de la invitacion
  --> accept_invitation marca token usado + actualiza perfil con datos personales
  --> Redirige a /admin/asambleas
```

### Patrones existentes que se mantienen
- Usa `supabase.rpc()` como el resto de la app
- Usa react-query para cache e invalidacion
- Mismos componentes UI (Card, Badge, Dialog, Input, Select, Table)
- Mismo estilo visual (gradiente azul oscuro, cards blancas)
- Mismos criterios de contrasena que Register.tsx
- Misma estructura de AuthContext y guards existentes
