# Analisis de Compatibilidad: Migracion Consolidada vs Frontend

## Veredicto General

La migracion esta **muy cerca** de ser funcional, pero tiene **7 incompatibilidades** que romperian el frontend si se ejecuta tal cual. Todas son corregibles con cambios menores en el SQL.

---

## Incompatibilidades Encontradas

### 1. `audit_logs.user_id` vs `usuario_id`

**El problema:** La migracion define la columna como `user_id`, pero el frontend la referencia como `usuario_id` en multiples archivos:

- `TabPreguntas.tsx` inserta con `usuario_id`
- `Delegaciones.tsx` inserta con `usuario_id`
- `Auditoria.tsx` lee `usuario_id`
- `Logs.tsx` lee `usuario_id`
- `database.ts` define `usuario_id`

**Solucion:** Renombrar la columna en el SQL de `user_id` a `usuario_id`, o agregar un alias/columna adicional.

---

### 2. `soporte_tickets` - Columnas diferentes

**El problema:** La migracion usa `motivo`, `nivel` (ENUM: NORMAL/URGENTE), `estado` (ENUM: ABIERTO/EN_PROCESO/CERRADO). El frontend espera:

- `asunto` (TEXT) - no `motivo`
- `descripcion` (TEXT) - no existe en la migracion
- `prioridad` (TEXT: baja/media/alta) - no `nivel`
- `estado` (TEXT: abierto/en_proceso/cerrado) - en minusculas, no ENUM mayusculas

**Solucion:** Reemplazar la tabla `soporte_tickets` en el SQL con las columnas que espera el frontend: `asunto`, `descripcion`, `prioridad` (TEXT con CHECK), `estado` (TEXT con CHECK en minusculas).

---

### 3. `delegaciones` - Nombres de FK diferentes

**El problema:** La migracion define `participante_id_propietario`, pero el frontend usa `propietario_participante_id`. Lo mismo con `delegado_participante_id` (este si coincide).

**Solucion:** Renombrar `participante_id_propietario` a `propietario_participante_id` en el SQL.

---

### 4. `delegaciones` - Columnas NOT NULL que el frontend no provee

**El problema:** La migracion tiene `nombre_delegado`, `cedula_delegado`, `correo_delegado` como NOT NULL y `tipo` NOT NULL. El frontend no gestiona esos campos (son del backend n8n).

**Solucion:** Cambiar esas columnas a nullable (quitar NOT NULL) ya que el frontend solo lee/actualiza `estado` y `notas_admin`.

---

### 5. `user_profiles.id` vs `user_id`

**El problema:** La migracion define la PK como `id`, pero `Usuarios.tsx` hace `.eq('user_id', user.user_id)` al actualizar el toggle activo. El RPC `list_admins` retorna `up.id` pero lo aliasa como `user_id` en el RETURNS TABLE, asi que las lecturas estan bien. Solo el UPDATE directo falla.

**Solucion:** Opcion A: Cambiar la columna PK a `user_id` en el SQL. Opcion B (mas facil): Cambiar el frontend de `.eq('user_id', ...)` a `.eq('id', ...)`. Recomiendo **Opcion B** ya que es un solo cambio en el frontend.

---

### 6. `invitations.created_by` vs `invited_by`

**El problema:** La migracion usa `invited_by`, pero `database.ts` define el tipo con `created_by`. Sin embargo, el frontend no consulta esta columna directamente (solo via RPCs), asi que en la practica no rompe.

**Solucion:** Cambiar `invited_by` a `created_by` en el SQL por consistencia, o actualizar el tipo en `database.ts`. Es cosmetico.

---

### 7. `accept_invitation` - `onboarding_completado = false`

**El problema:** La migracion establece `onboarding_completado = false` en `accept_invitation()`, lo que haria que el usuario sea redirigido a Onboarding despues de aceptar la invitacion. Sin embargo, el frontend ya recopila todos los datos necesarios (nombre, telefono, cargo) en el formulario de `AcceptInvitation.tsx` y redirige directo a `/admin/asambleas`.

**Solucion:** Cambiar a `onboarding_completado = true` en la funcion `accept_invitation()` del SQL.

---

## Nota sobre Seguridad: `has_role` y `user_roles`

La migracion usa `has_role()` que consulta `user_profiles.rol` en vez de la tabla separada `user_roles`. Esto funciona, pero las mejores practicas de seguridad recomiendan una tabla separada para roles. La migracion **no crea la tabla `user_roles**` aunque el frontend la tiene definida en `database.ts`. Dado que ningun codigo frontend consulta `user_roles` directamente (todo pasa por RPCs y `has_role`), esto funciona en la practica pero es un punto a considerar a futuro.

---

## Elementos que SI son compatibles (sin cambios)

- `copropiedades` - Columnas coinciden perfectamente
- `asambleas` - Todos los campos del frontend estan presentes
- `participantes_asamblea` - Compatible (tiene campos extras del backend, sin conflicto)
- `preguntas` - Compatible (opciones_json es JSONB en SQL, se maneja en frontend)
- `unidades` - Compatible (campos extras del backend no molestan)
- `preguntas_con_resultados` (vista) - Coincide con lo que espera `usePreguntas.ts`
- RPCs: `get_my_profile`, `complete_onboarding`, `list_admins`, `create_invitation`, `validate_invitation_token`, `cerrar_ronda_con_abstenciones` - Firmas compatibles
- `handle_new_user` trigger - Correcto
- RLS policies - Estructura correcta
- Grants - Correctos

---

## Resumen de cambios necesarios en el SQL

```text
1. audit_logs:        user_id → usuario_id
2. soporte_tickets:   motivo → asunto, agregar descripcion, nivel → prioridad, valores en minuscula
3. delegaciones:      participante_id_propietario → propietario_participante_id
4. delegaciones:      nombre_delegado, cedula_delegado, correo_delegado, tipo → nullable
5. user_profiles:     id está bien, cambiar frontend (.eq('id', ...)) - cambio minimo
6. invitations:       invited_by → created_by (cosmetico)
7. accept_invitation: onboarding_completado = false → true
```

Una vez hagas estos 7 ajustes en el SQL y lo ejecutes, el frontend deberia funcionar sin problemas. Si prefieres, puedo generar el SQL corregido completo como un documento.  
  
  
  
ENTREGAME EL SQL COMPATIBLE CON SUPABASE PARA ESTO