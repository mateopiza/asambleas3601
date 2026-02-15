
# Configuracion de Copropiedad + Export/Import/Plantilla en todas las secciones

## Resumen

Dos bloques: (1) una pagina dedicada para que el Super Admin configure todos los datos de la copropiedad desde el sidebar, y (2) agregar botones de Exportar CSV y Plantilla descargable en las secciones que aun no los tienen.

---

## 1. Pagina de Configuracion de Copropiedad

Actualmente los datos de la copropiedad solo se configuran durante el onboarding y no hay forma de editarlos despues. Se creara una pagina dedicada accesible desde el sidebar (solo para super_admin).

### Nueva pagina: `src/pages/admin/CopropiedadConfig.tsx`

Formulario completo con todos los campos editables de la tabla `copropiedades`:

- Nombre de la copropiedad
- NIT
- Direccion
- Ciudad
- Telefono del administrador
- Email del administrador
- Logo (upload a Supabase Storage)

El formulario cargara los datos actuales de la copropiedad del usuario y permitira guardarlos con un boton "Guardar cambios". Solo el super_admin podra acceder a esta pagina.

### Integracion en el sidebar (`AdminLayout.tsx`)

- Agregar un nuevo item "Copropiedad" en la seccion "Sistema" (visible solo para super_admin)
- Icono: `Building2`
- Tooltip: "Configura los datos maestros de tu copropiedad: nombre, NIT, direccion, logo y contacto."

### Ruta en `App.tsx`

- Agregar `/admin/copropiedad` dentro de las rutas admin

---

## 2. Export CSV + Plantilla en secciones faltantes

Actualmente solo Unidades y Auditoria tienen exportacion. Se agregara a:

### Delegaciones (`src/pages/admin/Delegaciones.tsx`)
- **Exportar CSV**: Boton que exporta las delegaciones filtradas con columnas: ID, Estado, Propietario, Delegado, Coeficiente, Fecha, Notas Admin
- **Plantilla CSV**: Boton que descarga una plantilla con las columnas esperadas y una fila de ejemplo

### Soporte Tickets (`src/pages/admin/SoporteTickets.tsx`)
- **Exportar CSV**: Exporta los tickets con columnas: Asunto, Descripcion, Estado, Prioridad, Fecha
- **Plantilla CSV**: Plantilla con columnas y ejemplo

### Historial Conversaciones (`src/pages/admin/HistorialConversaciones.tsx`)
- **Exportar CSV**: Exporta las conversaciones con columnas: Rol, Contenido, Canal, Fecha
- (Sin plantilla ni importacion — estos datos son generados por el bot VERA, no ingresados manualmente)

---

## Secuencia de Implementacion

```text
1. CopropiedadConfig.tsx   - Nueva pagina de configuracion
2. AdminLayout.tsx         - Agregar item "Copropiedad" al sidebar
3. App.tsx                 - Nueva ruta /admin/copropiedad
4. Delegaciones.tsx        - Agregar export CSV + plantilla
5. SoporteTickets.tsx      - Agregar export CSV + plantilla
6. HistorialConversaciones - Agregar export CSV
```

---

## Detalles Tecnicos

### Archivos a crear
- `src/pages/admin/CopropiedadConfig.tsx`

### Archivos a modificar
- `src/components/AdminLayout.tsx` — nuevo item en sidebar (seccion Sistema, solo super_admin)
- `src/App.tsx` — ruta `/admin/copropiedad`
- `src/pages/admin/Delegaciones.tsx` — botones export CSV y plantilla
- `src/pages/admin/SoporteTickets.tsx` — botones export CSV y plantilla
- `src/pages/admin/HistorialConversaciones.tsx` — boton export CSV

### Patron de exportacion CSV
Todas las exportaciones seguiran el mismo patron ya establecido en Unidades.tsx:
- UTF-8 BOM para compatibilidad con Excel
- Escape de comillas dobles
- Nombre de archivo con fecha ISO

### Dependencias
No se requieren nuevas dependencias.
