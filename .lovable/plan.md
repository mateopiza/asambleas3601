
# Plan: Sistema Completo de Invitaciones para Administradores

## Resumen

Implementar el flujo donde un Super Admin crea invitaciones con token unico, genera un link `/accept-invitation?token=xxx`, y el usuario invitado puede crear su cuenta y completar sus datos para acceder al Dashboard Admin. Tambien se separa el onboarding en dos variantes: Super Admin (2 pasos) y Admin invitado (integrado en la aceptacion de invitacion).

---

## Archivos a crear

### 1. Migracion SQL - Tabla `invitations` y RPCs

Crear migracion con:

- **Tabla `invitations`**: token (UUID unique), email, rol, copropiedad_id, created_by, used, used_at, used_by, expires_at
- **RLS**: Solo super_admin puede SELECT/INSERT via `has_role()`
- **RPC `create_invitation`** (SECURITY DEFINER): Valida que el caller sea super_admin, genera token UUID, inserta invitacion, retorna token
- **RPC `validate_invitation_token`** (SECURITY DEFINER, acceso publico): Valida token no usado y no expirado, retorna email/rol/copropiedad
- **RPC `accept_invitation`** (SECURITY DEFINER): Marca invitacion como usada, actualiza user_profiles con nombre/telefono/cargo, marca onboarding_completado = true
- **Actualizar trigger `handle_new_user`**: Si existe invitacion pendiente para el email, asignar rol y copropiedad_id de la invitacion; asignar rol en `user_roles` tambien

### 2. `src/pages/AcceptInvitation.tsx` (NUEVO)

Pagina publica con 3 estados:

- **Validando**: Spinner mientras llama `validate_invitation_token`
- **Token invalido/expirado**: Mensaje de error con link al login
- **Token valido**: Muestra datos (email, copropiedad, rol) + formulario:
  - Contrasena + confirmacion (mismos criterios de fortaleza que Register.tsx)
  - Nombre completo
  - Telefono (opcional)
  - Cargo (selector con las mismas opciones del Onboarding)
  - Al enviar: signUp con el email de la invitacion, luego `accept_invitation(token, nombre, telefono, cargo)`

### 3. `src/hooks/useInvitations.ts` (NUEVO)

Hook con react-query:
- `useInvitations()`: Lista invitaciones creadas por el super admin
- `useCreateInvitation()`: Mutation que llama `create_invitation` RPC

### 4. Actualizar `src/pages/super-admin/Usuarios.tsx`

- Reemplazar la llamada a edge function `invite-admin` por el RPC `create_invitation`
- Al crear invitacion, mostrar modal con el link generado y boton "Copiar link"
- Agregar seccion de invitaciones pendientes con estado (pendiente/usada/expirada)

### 5. Actualizar `src/App.tsx`

Agregar ruta publica:
```
<Route path="/accept-invitation" element={<AcceptInvitation />} />
```

### 6. Actualizar `src/types/database.ts`

Agregar interface `Invitation`:
```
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
- Tokens son UUIDs v4 (suficientemente aleatorios)
- Invitaciones expiran en 7 dias por defecto
- Solo se pueden usar una vez
- Solo super_admin puede crearlas (validado server-side en el RPC)
- El email de la cuenta debe coincidir con el de la invitacion
- Roles se almacenan en `user_roles` (tabla separada, no en profiles) siguiendo las instrucciones de seguridad

### Flujo completo
```text
Super Admin (/super-admin/usuarios)
  --> Click "Invitar Administrador"
  --> Ingresa email + selecciona copropiedad
  --> Llama create_invitation RPC
  --> Recibe token, muestra link copiable

Usuario invitado abre /accept-invitation?token=xxx
  --> validate_invitation_token muestra datos
  --> Completa formulario (password + datos personales)
  --> signUp crea cuenta en Supabase Auth
  --> Trigger crea user_profile con rol/copropiedad de la invitacion
  --> accept_invitation marca token usado + completa perfil
  --> Redirige a /admin/asambleas
```

### Patrones existentes seguidos
- Usa `supabase.rpc()` como el resto de la app
- Usa react-query para cache e invalidacion
- Mismos componentes UI (Card, Badge, Dialog, Input, Select)
- Mismo estilo visual (gradiente azul oscuro, cards blancas)
- Mismos criterios de contrasena que Register.tsx y Onboarding.tsx
