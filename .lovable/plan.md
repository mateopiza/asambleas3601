

# Landing Page - Asamblea360

## Resumen
Crear la pagina principal publica de Asamblea360 como landing page comercial completa, siguiendo al pie de la letra el documento de marca (paleta, tipografia, estructura de secciones). No se toca Supabase. Es 100% frontend estatico.

---

## Cambios de configuracion

### 1. index.html
- Cambiar title a "Asamblea360 - Asambleas Digitales para Propiedad Horizontal"
- Actualizar meta description y og:tags
- Agregar Google Fonts: Roboto (Black 900) y Montserrat (Regular 400, Medium 500)

### 2. tailwind.config.ts
- Agregar colores de marca como tokens custom:
  - `a360-blue`: #1469A1
  - `a360-deep`: #152C48
  - `a360-green`: #59B35B
  - `a360-gray-light`: #F5F7FA
  - `a360-gray-mid`: #D9E2EC
  - `a360-text`: #111827
- Agregar font families: `roboto` y `montserrat`

### 3. src/index.css
- Agregar variables CSS HSL para los colores de marca (para mantener compatibilidad con el sistema existente)

### 4. src/App.tsx
- Cambiar ruta `/` de `Navigate to /admin` a renderizar la nueva landing page
- Importar el nuevo componente `LandingPage`

---

## Estructura de la Landing Page

Se creara un unico archivo `src/pages/LandingPage.tsx` que contiene toda la pagina, organizada en secciones internas. Si el archivo resulta muy grande, se extraeran componentes en `src/components/landing/`.

### Secciones (en orden):

**Header / Navbar**
- Logo "Asamblea360" (texto estilizado, sin imagen externa)
- Links de navegacion con scroll suave: Que es, Como funciona, Modalidades, Confianza, Guias
- Boton "Acceder" que lleva a `/login`
- Fondo: `a360-deep` (#152C48), texto blanco

**3.1 Hero (Above the Fold)**
- H1 con Roboto Black: "Asambleas digitales para Propiedad Horizontal, sin friccion ni caos"
- Subtitulo con Montserrat Regular
- CTA primario verde: "Agendar demo" (enlace externo o scroll)
- CTA secundario outline azul: "Ver como funciona" (scroll a seccion)
- Visual: flujo grafico con iconos Lucide (4 pasos: Convocatoria, Participacion, Votacion, Acta) conectados con flechas

**3.2 El problema que resolvemos**
- Fondo gris claro (#F5F7FA)
- Grid de 5 "dolor" cards con iconos outline (Lucide)
- Cierre con frase destacada en azul primario

**3.3 Que es Asamblea360**
- Fondo blanco
- Tres columnas: Plataforma digital / Servicio asistido / Sistema hibrido
- Lista de funcionalidades con checkmarks verdes

**3.4 Como funciona (Paso a paso)**
- 5 pasos numerados en timeline vertical/horizontal
- Iconos Lucide para cada paso
- Mensaje clave destacado al final

**4. Modelos de servicio (3 cards)**
- Fondo gris claro
- Tres cards lado a lado:
  - Licencia Autogestionada - CTA: "Quiero la licencia"
  - Asamblea Integral - CTA: "Delegar mi asamblea"
  - Hibrida - CTA: "Explorar modalidad hibrida"
- Cada card con: titulo, para quien, incluye (lista), ventaja destacada, boton CTA verde

**5. Confianza legal y trazabilidad**
- Fondo azul profundo (#152C48), texto blanco
- 4 items con iconos: Ley 675, Registro votos, Trazabilidad, Respaldo documental
- Frase cierre en grande

**6. Guias y educacion**
- Fondo blanco
- Grid de 4 cards enlazando a guias (por ahora sin destino real, `href="#"`)
- Tipos de asamblea, Votaciones, Errores comunes, Modalidades legales

**7. Integracion S360T**
- Banner con logo textual S360T
- Mencion de otros modulos: Automatizacion PH, Recaudo, PQR, Comunicaciones
- Enlace a s360.tech

**8. CTA final**
- Fondo gradiente azul primario a azul profundo
- Texto: "Cada copropiedad es distinta. La asamblea tambien deberia serlo."
- Dos botones: "Agendar demo" (verde) y "Hablar con un asesor" (outline blanco)

**Footer**
- Fondo azul profundo
- Logo, links rapidos, datos de contacto placeholder
- Copyright S360T

---

## Archivos a crear
1. `src/pages/LandingPage.tsx` - Pagina completa con todas las secciones
2. `src/components/landing/LandingHeader.tsx` - Navbar con scroll suave (si se necesita separar)
3. `src/components/landing/LandingFooter.tsx` - Footer

## Archivos a modificar
1. `index.html` - Meta tags y Google Fonts
2. `tailwind.config.ts` - Colores y tipografias de marca
3. `src/index.css` - Variables CSS adicionales
4. `src/App.tsx` - Ruta `/` apunta a LandingPage

## Notas tecnicas
- Todos los textos en espanol
- Iconografia: Lucide React (ya instalado) con estilo outline, stroke-width 2
- Responsive: mobile-first con breakpoints sm/md/lg
- Sin degradados en UI (segun documento), excepto el CTA final que usa gradiente sutil
- Verde SOLO en CTAs primarios y checkmarks, nunca decorativo
- No se toca Supabase ni se agregan dependencias nuevas

