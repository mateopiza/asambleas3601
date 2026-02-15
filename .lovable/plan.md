

# Mejora Visual del Sidebar + Tooltips Informativos + Modulo Convocatoria

## Resumen

Tres bloques de mejoras: (1) rediseno visual del sidebar inspirado en la imagen de referencia (Mantenimientos PH de S360T), (2) tooltips informativos en cada item de navegacion y en cada pagina, y (3) modulo parcial de "Convocatoria" (solo pantalla, sin backend).

---

## 1. Rediseno Visual del Sidebar

Inspirado en la imagen de referencia (fondo azul oscuro `#152C48`, texto blanco, item activo con fondo verde/highlight, grupos con labels en mayusculas), se modificara `AdminLayout.tsx` y las variables CSS del sidebar.

### Cambios en `src/index.css`
- Actualizar las variables CSS del sidebar para usar el esquema oscuro de marca:
  - `--sidebar-background`: azul profundo (#152C48)
  - `--sidebar-foreground`: blanco/gris claro
  - `--sidebar-accent`: tono mas claro del azul para hover/activo
  - `--sidebar-accent-foreground`: blanco
  - `--sidebar-border`: azul semi-transparente
  - `--sidebar-primary`: verde accion (#59B35B) para el item activo

### Cambios en `src/components/AdminLayout.tsx`
- Header del sidebar: logo mas prominente con el nombre "Asamblea360" y subtitulo "S360T" (como en la referencia)
- Items de navegacion: estilo con texto blanco, item activo con fondo highlight (verde o azul claro)
- Labels de grupo ("NAVEGACION", "SISTEMA") en mayusculas y color tenue, similar a "PRINCIPAL", "GESTION", "SISTEMA" de la referencia
- Seccion de usuario en el footer: avatar circular, nombre y rol con mejor jerarquia visual
- Agregar icono de ayuda (?) en el header superior derecho del area de contenido

---

## 2. Tooltips Informativos por Seccion

### En el Sidebar (AdminLayout.tsx)
Cada item del menu tendra un icono de informacion (Info/HelpCircle) que al hacer hover muestra un tooltip con una descripcion breve de la seccion.

Textos informativos:

| Seccion | Tooltip |
|---------|---------|
| Asambleas | Crea, programa y gestiona las asambleas de tu copropiedad. Configura fecha, quorum y estado. |
| Propietarios | Catalogo de unidades inmobiliarias con propietarios, coeficientes y tipos configurables. |
| Votantes / QR | Centro de acreditacion: escanea el QR de cada participante para habilitarlo en la votacion. |
| Delegaciones | Gestiona las solicitudes de delegacion de voto entre propietarios. Confirma o rechaza cada una. |
| Soporte | Visualiza los tickets de soporte generados por los participantes durante la asamblea. |
| Historial | Registro de conversaciones del bot VERA con los participantes por WhatsApp. |
| Auditoria | Trazabilidad completa de todas las acciones realizadas en el sistema. |

### En cada pagina (banner informativo)
Se creara un componente reutilizable `PageInfoBanner` que muestra un bloque colapsable de ayuda contextual en la parte superior de cada pagina. Incluira:
- Icono de informacion + titulo "Como funciona esta seccion"
- Texto explicativo con instrucciones paso a paso
- Colapsable para no ocupar espacio permanente

Se agregara este banner en:
- `Asambleas.tsx`: Explica como crear una asamblea, estados, y flujo
- `Unidades.tsx`: Explica tipos, coeficientes, importacion/exportacion
- `Delegaciones.tsx`: Explica el flujo de delegacion y su impacto en votacion
- `SoporteTickets.tsx`: Explica que son los tickets y como se generan
- `HistorialConversaciones.tsx`: Explica el origen de las conversaciones
- `Auditoria.tsx`: Explica que se registra y como filtrar
- `Votantes.tsx`: Explica el proceso de acreditacion QR

### Ayuda especifica para Preguntas (TabPreguntas / PreguntaFormModal)
- En el formulario de preguntas, agregar un bloque explicativo que detalle:
  - **COEFICIENTE**: Se usa para decisiones que afectan temas economicos (presupuestos, cuotas, obras). El peso del voto se calcula por el coeficiente de propiedad de cada unidad.
  - **NOMINAL**: Se usa para temas de convivencia o administrativos. Cada propietario tiene un voto igual, independientemente del tamano de su unidad.

---

## 3. Modulo Parcial de Convocatoria (Solo UI)

### Nueva pagina: `src/pages/admin/Convocatoria.tsx`
Pantalla de simulacion de envio de convocatorias por correo. Solo visual, sin conexion a backend:

- Selector de asamblea (lista las asambleas existentes)
- Vista previa de la convocatoria con datos de la asamblea seleccionada (nombre, fecha, lugar)
- Lista de destinatarios (propietarios de la copropiedad, cargados de `unidades`)
- Boton "Enviar Convocatoria" que muestra un toast de "Funcionalidad proxima - Envio de correos en desarrollo"
- Template visual del correo (card con logo, datos de la asamblea, pie de pagina legal)

### Integracion
- Agregar al sidebar en `AdminLayout.tsx` con icono `Mail` y titulo "Convocatoria"
- Agregar ruta `/admin/convocatoria` en `App.tsx`

---

## Secuencia de Implementacion

```text
1. index.css              - Variables CSS del sidebar oscuro
2. AdminLayout.tsx         - Rediseno visual + tooltips en nav items + nuevo item Convocatoria
3. PageInfoBanner.tsx      - Nuevo componente reutilizable de ayuda contextual
4. Asambleas.tsx           - Agregar PageInfoBanner
5. Unidades.tsx            - Agregar PageInfoBanner  
6. Delegaciones.tsx        - Agregar PageInfoBanner
7. SoporteTickets.tsx      - Agregar PageInfoBanner
8. HistorialConversaciones - Agregar PageInfoBanner
9. Auditoria.tsx           - Agregar PageInfoBanner
10. Votantes.tsx           - Agregar PageInfoBanner
11. PreguntaFormModal.tsx  - Agregar explicacion COEFICIENTE vs NOMINAL
12. Convocatoria.tsx       - Nueva pagina (solo UI)
13. App.tsx                - Nueva ruta /admin/convocatoria
```

---

## Detalles Tecnicos

### Archivos a crear
- `src/components/PageInfoBanner.tsx` - Componente reutilizable de ayuda contextual
- `src/pages/admin/Convocatoria.tsx` - Modulo de convocatoria (solo UI)

### Archivos a modificar
- `src/index.css` - Variables CSS del sidebar
- `src/components/AdminLayout.tsx` - Rediseno sidebar + tooltips + nuevo nav item
- `src/pages/admin/Asambleas.tsx` - Banner informativo
- `src/pages/admin/Unidades.tsx` - Banner informativo
- `src/pages/admin/Delegaciones.tsx` - Banner informativo
- `src/pages/admin/SoporteTickets.tsx` - Banner informativo
- `src/pages/admin/HistorialConversaciones.tsx` - Banner informativo
- `src/pages/admin/Auditoria.tsx` - Banner informativo
- `src/pages/admin/Votantes.tsx` - Banner informativo
- `src/components/asamblea/PreguntaFormModal.tsx` - Explicacion tipos de calculo
- `src/App.tsx` - Ruta de convocatoria

### Dependencias
No se requieren nuevas dependencias. Se usa Tooltip (Radix, ya instalado), Collapsible (Radix, ya instalado), y lucide-react para iconos.

