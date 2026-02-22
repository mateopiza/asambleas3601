
# Plan: Mejora Integral del Demo - Onboarding, Convocatoria, Historial y Auditoria

## Resumen

Este plan cubre 6 areas de mejora para hacer la plataforma demo mas profesional y funcional.

---

## 1. Corregir Historial de Conversaciones (BUG CRITICO)

La pagina `/admin/historial` esta rota: consulta columnas que no existen en la base de datos (`rol_mensaje`, `contenido`, `canal`). Las columnas reales son `mensaje_usuario`, `respuesta_vera`, `telefono`, `intencion`.

**Cambios en `src/pages/admin/HistorialConversaciones.tsx`:**
- Redisenar la interfaz para mostrar conversaciones agrupadas por telefono
- Cada fila muestra: telefono, mensaje del usuario, respuesta de VERA, intencion (como badge), fecha
- Agregar filtro por intencion (acreditacion, delegacion, votacion, soporte, etc.)
- Corregir el export CSV con las columnas correctas

---

## 2. Convocatoria con Tracking de Correos Simulado

Transformar la pagina de Convocatoria para mostrar estados de entrega de correos simulados. Sin cambios en la BD, todo generado localmente con datos aleatorios para el demo.

**Cambios en `src/pages/admin/Convocatoria.tsx`:**
- Agregar a cada destinatario un estado simulado aleatorio: `entregado`, `abierto`, `recibido`, `error`, `sin_abrir`
- Mostrar resumen con contadores y badges de color por estado
- Icono y badge por cada destinatario en la lista
- Boton "Enviar Convocatoria" cambia a un estado simulado de "enviando..." y luego muestra resultados
- Barra de progreso visual con porcentaje de entrega

**Distribucion simulada (generada al seleccionar asamblea):**
- 45% Entregado (verde)
- 20% Abierto (azul)  
- 15% Recibido (gris)
- 10% Sin abrir (amarillo)
- 10% Error (rojo)

---

## 3. Tour Demo Mas Robusto

Mejorar el DemoTour existente con mas contexto, mejor UX y un paso adicional sobre la estructura de datos.

**Cambios en `src/components/DemoTour.tsx`:**
- Agregar paso 0: "Bienvenido al Demo" con explicacion general de la plataforma
- Mejorar las descripciones existentes para ser mas especificas sobre lo que el usuario puede probar
- Agregar indicador visual de progreso (barra, no solo "3/9")
- Agregar paso sobre la relacion Unidad Inmobiliaria -> Propietario -> Delegado
- En el paso de Asambleas, mencionar que hay 3 asambleas en diferentes estados para explorar

**Nuevo paso "Estructura de Datos":**
```
La estructura es:
- Unidad Inmobiliaria: el espacio fisico (APT-001, LC-002, PKG-015)
- Propietario: la persona duena de la unidad (identificada por correo y celular)
- Delegado: puede ser propietario u otra persona que representa al dueno
- Todo se vincula por correo electronico y numero celular
```

---

## 4. Onboarding Demo (Setup Wizard para Primera Asamblea)

Crear un wizard interactivo que guia al administrador demo paso a paso para entender como organizar una asamblea. Este wizard aparece como un modal al hacer clic en "Nueva Asamblea" la primera vez (solo demo).

**Nuevo archivo `src/components/asamblea/DemoSetupWizard.tsx`:**

Wizard de 5 pasos:

| Paso | Titulo | Contenido |
|---|---|---|
| 1 | Datos de la copropiedad | Pregunta cuantas unidades tiene (apartamentos, parqueaderos, locales, oficinas, bodegas). Muestra que ya hay 100 unidades cargadas. |
| 2 | Facturacion y proveedor | Pregunta si la facturacion la maneja un proveedor externo (ej: Davivienda, Bancolombia, SAP, otro) para homologar la base de datos. Selector con opciones comunes. |
| 3 | Crear la asamblea | Muestra los campos necesarios: nombre, fecha, quorum minimo. Explica cada campo. |
| 4 | Importar censo | Explica que se puede importar CSV o cargar manualmente. Muestra las columnas requeridas. |
| 5 | Listo para empezar | Resumen de lo configurado. Boton para ir a la asamblea EN_SESION de demo. |

Este wizard es informativo (no guarda nada), solo educa al usuario demo.

---

## 5. Mas Datos de Auditoria y Conversaciones (SQL)

Insertar registros adicionales para llenar la experiencia demo.

**Audit Logs adicionales (15 registros):**
- 3 CONVOCATORIA_ENVIADA (simulando envio de correos)
- 2 UNIDAD_CREADA (alta manual de unidades)
- 2 UNIDAD_EDITADA (modificacion de coeficientes)
- 3 CSV_IMPORTADO (importacion masiva de unidades)
- 2 COPROPIEDAD_ACTUALIZADA (cambios en datos maestros)
- 3 PREGUNTA_CREADA (creacion de preguntas)

**Conversaciones adicionales (10 registros):**
- Flujo de habeas data (aceptar terminos)
- Consulta sobre documentos de la asamblea
- Error de codigo invalido
- Consulta sobre resultados de votacion anterior
- Solicitud de cambio de datos personales
- Flujo completo de votacion (3 mensajes)

---

## 6. Mejoras de Diseno y UX

**En `src/pages/admin/Auditoria.tsx`:**
- Agregar badges de color por tipo de accion (VOTO=azul, ACREDITACION=verde, PREGUNTA=morado, DELEGACION=naranja, SOPORTE=rojo, LOGIN=gris)
- Mostrar nombre de la asamblea en lugar del UUID
- Agregar un resumen visual con contadores arriba (tarjetas con total por tipo)

**En `src/pages/admin/SoporteTickets.tsx`:**
- Agregar campo de telefono visible
- Agregar notas internas expandibles
- Mostrar "Resuelto por" y "Cerrado en" para tickets cerrados

---

## Seccion Tecnica

### Archivos a crear:
| Archivo | Descripcion |
|---|---|
| `src/components/asamblea/DemoSetupWizard.tsx` | Wizard educativo de 5 pasos para demo |

### Archivos a modificar:
| Archivo | Cambios |
|---|---|
| `src/pages/admin/HistorialConversaciones.tsx` | Corregir columnas, redisenar UI con campos reales |
| `src/pages/admin/Convocatoria.tsx` | Agregar tracking simulado de estados de correo |
| `src/pages/admin/Auditoria.tsx` | Badges de color, nombre de asamblea, resumen visual |
| `src/pages/admin/SoporteTickets.tsx` | Telefono, notas internas, info de cierre |
| `src/components/DemoTour.tsx` | Paso de bienvenida, paso de estructura de datos, barra de progreso |
| `src/pages/admin/Asambleas.tsx` | Integrar DemoSetupWizard al boton "Nueva Asamblea" |

### SQL a ejecutar:
- 15 registros nuevos en `audit_logs` con acciones variadas
- 10 registros nuevos en `conversations_history` con flujos completos

### Orden de implementacion:
1. SQL - datos adicionales
2. Corregir HistorialConversaciones (bug critico)
3. Mejorar Convocatoria con tracking
4. Mejorar Auditoria con badges y resumen
5. Mejorar SoporteTickets con mas info
6. Mejorar DemoTour
7. Crear DemoSetupWizard
