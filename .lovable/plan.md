

# Plan: Panel Admin Asamblea360

## Resumen
Panel administrativo para gestión de asambleas de propiedad horizontal, conectado a un Supabase existente con schema ya creado. El panel complementa un bot de WhatsApp (n8n) que maneja votaciones.

---

## Fase 1: Infraestructura Base

### 1.1 Conexión Supabase
- Configurar cliente Supabase con la URL y anon key proporcionadas
- Crear tipos TypeScript que reflejen exactamente el schema de las tablas

### 1.2 Autenticación y Roles
- **Página de Login** (`/login`) con email + contraseña usando `supabase.auth.signInWithPassword`
- Post-login: consultar `user_roles` para obtener el rol y `copropiedad_id`
- Crear contexto de autenticación con información del usuario y su rol
- Rutas protegidas: redirigir a `/login` si no hay sesión
- 3 roles: **superadmin** (acceso total), **admin_copropiedad** (solo su copropiedad), **auditor** (solo lectura)

### 1.3 Layout Principal
- Sidebar con navegación: Asambleas, Unidades, Auditoría
- Header con nombre del usuario, rol y botón de logout
- Filtrado automático por `copropiedad_id` para admin_copropiedad

---

## Fase 2: Módulos Core

### 2.1 Gestión de Asambleas (`/admin/asambleas`)
- Grid de cards mostrando asambleas desde `vista_asambleas` o `config_asambleas`
- Cada card muestra: nombre del edificio, fecha, estado, porcentaje de quórum
- Modal para crear/editar asamblea (campos: nombre_edificio, fecha_asamblea, admin_nombre, admin_email, etc.)
- Cambio de estado secuencial: Registro → En Sesión → Votación Abierta → Finalizada
- Filtrado por copropiedad según rol del usuario

### 2.2 Detalle de Asamblea (`/admin/asamblea/:id`)
- **Header** con estadísticas en vivo desde `vista_dashboard_asamblea` (total participantes, acreditados, % quórum)
- **2 tabs**: Preguntas y Participantes

### 2.3 Tab Preguntas
- CRUD sobre tabla `gestion_preguntas`
- Campos: texto_pregunta, opciones_json (editable como tags), tipo_calculo, ronda_numero
- Reordenar preguntas con drag & drop (campo `orden_presentacion`)
- Toggle `visible_en_proyeccion` 
- Estados: Borrador → Activa → Cerrada
- Visualización de resultados de votación (solo lectura desde `vista_resultados_votacion`)

### 2.4 Tab Participantes (Censo)
- Tabla con datos de `censo_maestro`: nombre_completo, nombre_unidad, coeficiente, tipo_usuario, estado_acreditacion
- Badge visual para estado de acreditación (sin_acreditar / acreditado)
- Crear/editar participantes con enlace a unidades
- **Importación CSV** para carga masiva de participantes
- Campos de delegado opcionales (delegado_nombre, delegado_telefono)

---

## Fase 3: Módulos Complementarios

### 3.1 Gestión de Unidades (`/admin/unidades`)
- CRUD sobre tabla `unidades` filtrado por copropiedad
- Campos: codigo, tipo (enum), propietario_nombre, propietario_telefono, propietario_email, coeficiente
- **Importación CSV** para carga masiva
- Validación: suma de coeficientes y que coeficiente > 0

### 3.2 Acreditación QR (`/admin/asamblea/:id/qr`)
- Escáner de cámara para leer códigos QR
- Al escanear: llamar RPC `acreditar_participante(asamblea_id, qr_token)`
- Mostrar resultado: nombre del participante, unidad, quórum actualizado
- Manejar errores: QR_INVALIDO, YA_ACREDITADO con mensajes claros

### 3.3 Proyección en Vivo (`/proyeccion/:id`)
- **Sin autenticación** — acceso público con anon key
- **Realtime** con Supabase channels en 4 tablas
- Barra de progreso de quórum animada
- Gráficos de resultados de votación desde `vista_resultados_votacion`
- Se actualiza automáticamente al recibir nuevos votos, acreditaciones o cambios de estado
- Diseño optimizado para pantalla grande/proyector

### 3.4 Auditoría (`/admin/auditoria`)
- Tabla de `audit_logs` con columnas: acción, usuario, asamblea, fecha
- Filtros por: acción, asamblea, rango de fechas
- **Exportar a CSV**
- Solo visible para superadmin y admin_copropiedad (filtrado por su copropiedad)

---

## Diseño y UX
- Tema profesional y limpio usando shadcn/ui
- Colores corporativos con tonos azul/índigo para el branding Asamblea360
- Tablas con paginación y búsqueda
- Toasts para feedback de acciones (éxito/error)
- Responsive: funcional en tablet para el escáner QR
- Texto en español para toda la interfaz

