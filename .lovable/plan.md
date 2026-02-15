

# Mejora UX del Login + Tipos de Unidad Configurables por Super Admin

## Resumen

Tres mejoras principales: (1) rediseno visual del login, (2) sistema de tipos de unidad configurables por el super admin, y (3) mejoras al flujo de exportacion/importacion CSV de unidades.

---

## 1. Rediseno Visual del Login (`src/pages/Login.tsx`)

El login actual es una tarjeta simple centrada sobre fondo gris. Se mejorara para alinearlo con la identidad visual de Asamblea360:

- **Fondo con gradiente** azul oscuro (igual que Register y Onboarding) en lugar del gris plano
- **Ilustracion lateral** (split layout en desktop): panel izquierdo con branding, beneficios clave y decoracion visual; panel derecho con el formulario
- **Mejoras al formulario**: icono de mostrar/ocultar contrasena, animaciones sutiles de entrada con framer-motion, tipografia Montserrat/Roboto segun jerarquia
- **Footer sutil** con enlace a la landing y marca S360T
- **Mobile**: layout de una sola columna con el branding arriba y formulario abajo

**Archivo a modificar:** `src/pages/Login.tsx`

---

## 2. Tipos de Unidad Configurables por Super Admin

Actualmente los tipos de unidad estan hardcodeados en el frontend (`apartamento`, `penthouse`, `local_comercial`, etc.). El super admin necesita poder definir tipos personalizados como "Apartamento con cuarto util", "Garaje doble", etc.

**Enfoque visual (sin cambiar BD):** Se almacenaran los tipos personalizados como configuracion dentro de la tabla `copropiedades`, en una columna JSON existente o nueva. Esto evita crear tablas adicionales.

### Implementacion

- **Nuevo componente:** `src/components/unidades/TiposUnidadConfig.tsx` - Panel de gestion de tipos personalizados
  - Lista editable de tipos con nombre y descripcion corta
  - Botones para agregar, editar, eliminar tipos
  - Se guarda como array JSON en `copropiedades.tipos_unidad_json` (campo opcional, si no existe se usan los tipos por defecto)
  - Solo visible para `super_admin`

- **Modificar:** `src/components/unidades/UnidadFormModal.tsx`
  - El selector de tipo leera primero los tipos personalizados de la copropiedad
  - Si no hay tipos personalizados, usa los tipos por defecto hardcodeados como fallback

- **Modificar:** `src/pages/admin/Unidades.tsx`
  - Agregar boton "Configurar tipos" (solo para super_admin) que abre el panel de configuracion
  - Los badges de tipo mostraran los labels personalizados

### Nota sobre BD
Esto requiere que la tabla `copropiedades` tenga una columna `tipos_unidad_json JSONB DEFAULT NULL`. Si no existe, el frontend simplemente usa los tipos por defecto. Se proporcionara el SQL para agregar la columna opcionalmente.

---

## 3. Mejoras a Exportacion/Importacion CSV

### Exportacion mejorada (`src/pages/admin/Unidades.tsx`)
- Incluir todos los campos (telefono, email) en la exportacion
- Nombre del archivo con el nombre de la copropiedad si esta disponible

### Importacion mejorada (`src/components/unidades/ImportarUnidadesCSVModal.tsx`)
- Mostrar errores detallados por fila (duplicados, coeficientes invalidos)
- Validar que los tipos del CSV coincidan con los tipos configurados
- Preview mejorado con indicadores de color (verde=valido, rojo=error)
- Opcion de "modo upsert": si el codigo ya existe, actualizar en lugar de fallar

### Plantilla CSV
- La plantilla descargable incluira los tipos personalizados de la copropiedad en una nota
- Agregar fila de ejemplo mas completa

---

## Secuencia de Implementacion

```text
1. Login.tsx          - Rediseno visual completo
2. TiposUnidadConfig  - Nuevo componente de configuracion
3. UnidadFormModal     - Integrar tipos dinamicos
4. Unidades.tsx        - Boton configurar tipos + mejoras export
5. ImportarCSVModal    - Validacion mejorada + upsert
```

---

## Detalles Tecnicos

### Archivos a crear
- `src/components/unidades/TiposUnidadConfig.tsx`

### Archivos a modificar
- `src/pages/Login.tsx` (rediseno completo)
- `src/pages/admin/Unidades.tsx` (boton config tipos, mejora export)
- `src/components/unidades/UnidadFormModal.tsx` (tipos dinamicos)
- `src/components/unidades/ImportarUnidadesCSVModal.tsx` (validacion mejorada)

### SQL opcional (para ejecutar en Supabase)
```sql
ALTER TABLE copropiedades 
ADD COLUMN IF NOT EXISTS tipos_unidad_json JSONB DEFAULT NULL;
```

### Dependencias
No se requieren nuevas dependencias. Se usan framer-motion (ya instalado) para animaciones del login.

