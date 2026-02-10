

# Fase 3: Modulos Complementarios

## Resumen
Implementar los 4 modulos restantes: gestion de unidades con CRUD y CSV, acreditacion QR con escaner de camara, proyeccion en vivo con Realtime, y auditoria con filtros y exportacion.

---

## Archivos nuevos a crear

### 1. `src/components/unidades/UnidadFormModal.tsx`
Modal para crear/editar unidad en tabla `unidades`:
- codigo (texto, requerido)
- tipo (select: apartamento, penthouse, local_comercial, parqueadero, deposito, oficina)
- propietario_nombre, propietario_telefono, propietario_email
- coeficiente (numerico > 0, validacion zod)
- copropiedad_id (asignado automaticamente segun rol; select para superadmin)
- Inserta/actualiza en `unidades`

### 2. `src/components/unidades/ImportarUnidadesCSVModal.tsx`
Modal para importar unidades desde CSV:
- Reutiliza el patron de `ImportarCSVModal` de participantes
- Columnas esperadas: codigo, tipo, propietario_nombre, propietario_telefono, propietario_email, coeficiente
- Valida que coeficiente > 0
- Insert masivo en `unidades` con copropiedad_id del usuario

### 3. `src/pages/admin/QRAcreditacion.tsx`
Pagina de acreditacion QR para una asamblea:
- Acceso al escaner de camara usando la API nativa `navigator.mediaDevices.getUserMedia`
- Decodificar QR usando una libreria ligera (se analizara usar `jsQR` via CDN o implementacion manual de lectura de canvas)
- Al detectar QR: llamar `supabase.rpc('acreditar_participante', { p_asamblea_id, p_qr_token })`
- Mostrar resultado en card: nombre del participante, unidad, quorum actualizado
- Manejar errores: QR_INVALIDO (token no existe), YA_ACREDITADO (ya fue acreditado)
- Sonido/vibracion de feedback al escanear
- Input manual de token como alternativa al escaner

### 4. `src/pages/Proyeccion.tsx`
Pagina publica de proyeccion en vivo (SIN autenticacion):
- Ruta: `/proyeccion/:id`
- Suscripcion Realtime a 4 tablas: registro_votos, censo_maestro, gestion_preguntas, config_asambleas
- Secciones:
  - Barra de quorum animada (porcentaje de acreditados) usando `vista_dashboard_asamblea`
  - Lista de preguntas activas con graficos de barras de resultados desde `vista_resultados_votacion`
  - Estado actual de la asamblea con indicador visual
- Diseno fullscreen optimizado para proyector (fuentes grandes, alto contraste)
- Auto-refresh cuando llegan eventos Realtime

---

## Archivos existentes a modificar

### 5. `src/pages/admin/Unidades.tsx`
Reemplazar placeholder por modulo completo:
- Tabla con columnas: codigo, tipo, propietario_nombre, coeficiente
- Filtrado por copropiedad_id segun rol
- Busqueda por codigo o propietario
- Botones: Nueva Unidad, Importar CSV, Editar (cada fila)
- Mostrar suma total de coeficientes en footer
- Ocultar acciones de escritura para auditor

### 6. `src/pages/admin/Auditoria.tsx`
Reemplazar placeholder por modulo completo:
- Tabla de `audit_logs` con columnas: accion, usuario_id, asamblea_id, created_at, detalle_json
- Filtros:
  - Por accion (select con opciones dinamicas)
  - Por asamblea (select con lista de asambleas)
  - Por rango de fechas (date pickers)
- Filtrado por copropiedad_id para admin_copropiedad
- Boton "Exportar CSV" que genera y descarga archivo
- Paginacion (cargar en lotes de 50)

### 7. `src/App.tsx`
Agregar nuevas rutas:
- `/admin/asamblea/:id/qr` → `QRAcreditacion` (protegida)
- `/proyeccion/:id` → `Proyeccion` (publica, fuera de ProtectedRoute)

---

## Detalles tecnicos

- **QR Scanner**: Usar `jsQR` como dependencia npm para decodificar frames de camara en canvas. Ciclo: capturar frame → dibujar en canvas → decodificar con jsQR → si hay resultado, llamar RPC.
- **Realtime**: Canal unico `proyeccion-{id}` con listeners en 4 tablas. Al recibir evento, refetch de datos desde views.
- **CSV Export (Auditoria)**: Construir string CSV manualmente y descargar via `Blob` + `URL.createObjectURL`.
- **Coeficientes**: Mostrar suma total en la pagina de unidades para validacion visual.
- **Roles**: QR solo disponible para superadmin y admin_copropiedad. Proyeccion es publica. Auditoria filtrada por copropiedad.

