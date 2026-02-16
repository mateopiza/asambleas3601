

# Plan: System Prompt V4, Usuarios Demo y Botones en Landing/Login

## 1. Actualizar System Prompt de VERA (Edge Function)

**Archivo:** `supabase/functions/vera-chat/index.ts`

- Reemplazar el `SYSTEM_PROMPT` actual con el contenido completo del archivo V4 subido (224 lineas).
- Las variables `{{ }}` de n8n no aplican en la edge function, pero se mantendran como referencia documental en un comentario. El prompt efectivo usado en la edge function adaptara las secciones relevantes (identidad, comunicacion, arbol de decision, reglas inamovibles) al contexto del chat web.
- Se conservara la logica existente de inyeccion de `copropiedadContext`.

## 2. Botones de Acceso Rapido con Usuarios Demo en Login

**Archivo:** `src/pages/Login.tsx`

- Agregar una seccion "Acceso Rapido Demo" debajo del formulario de login con dos botones:
  - **Admin Demo** - Rellena automaticamente email: `admin@demo.asamblea360.com` / password: `demo1234`
  - **Auditor Demo** - Rellena automaticamente email: `auditor@demo.asamblea360.com` / password: `demo1234`
- Los botones solo llenan los campos del formulario; el usuario aun debe hacer clic en "Iniciar Sesion".
- Nota: Los usuarios deben existir en Supabase Auth + `user_profiles`. Esto requiere crearlos manualmente en el dashboard de Supabase o via SQL.

## 3. Botones en la Landing Page

**Archivo:** `src/pages/LandingPage.tsx`

- En el header (navegacion), agregar dos botones/links visibles:
  - **CONVOCATORIA** -> `https://as1-costaazul.s360t.app` (abre en nueva pestana)
  - **ASAMBLEAS 360** -> `https://asamblea.s360.tech/` (abre en nueva pestana)
- Estilo consistente con la navegacion existente, usando iconos `ExternalLink`.

## 4. Logo S360T

**Archivo:** `src/pages/LandingPage.tsx` y `src/pages/Login.tsx`

- Reemplazar el icono `Building2` del header de la landing y del login con una etiqueta `<img>` que cargue el SVG desde `https://plataforma360.online/cdn/logo/LogoS360t-21.svg`.
- Aplicar dimensiones apropiadas (`h-10` en header, `h-12` en login).

---

## Seccion Tecnica

### Archivos a modificar:
| Archivo | Cambio |
|---|---|
| `supabase/functions/vera-chat/index.ts` | Actualizar SYSTEM_PROMPT con V4 completo |
| `src/pages/Login.tsx` | Agregar botones demo admin/auditor + logo SVG externo |
| `src/pages/LandingPage.tsx` | Agregar botones CONVOCATORIA y ASAMBLEAS 360 + logo SVG externo |

### Usuarios demo requeridos en Supabase:
- `admin@demo.asamblea360.com` con rol `admin`
- `auditor@demo.asamblea360.com` con rol `viewer`
- Ambos con password `demo1234`
- Estos deben crearse manualmente en el dashboard de Supabase (Auth + insert en `user_profiles` y `user_roles`)

