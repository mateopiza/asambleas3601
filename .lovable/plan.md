

# Fase 2: Modulos Core - Asambleas, Preguntas, Participantes

## Resumen
Implementar los 4 modulos core: modal de crear/editar asambleas con cambio de estado, tab de preguntas con CRUD y reordenamiento, tab de participantes con tabla y CSV import, y estadisticas en vivo en el detalle.

---

## Archivos nuevos a crear

### 1. `src/components/asamblea/AsambleaFormModal.tsx`
Modal con formulario para crear y editar asambleas. Campos:
- nombre_edificio (texto, requerido)
- fecha_asamblea (datetime picker)
- admin_nombre, admin_email, admin_telefono
- nit_copropiedad, url_documentacion
- copropiedad_id (select desde tabla copropiedades, solo visible para superadmin)

Inserta/actualiza en tabla `config_asambleas`. Incluye validacion con zod.

### 2. `src/components/asamblea/EstadoAsambleaControl.tsx`
Componente para avanzar el estado de la asamblea secuencialmente:
- Registro -> En Sesion -> Votacion Abierta -> Finalizada
- Boton que muestra el siguiente estado posible
- Confirmacion antes de cambiar (AlertDialog)
- Solo visible para superadmin y admin_copropiedad (no auditor)

### 3. `src/components/asamblea/TabPreguntas.tsx`
Tab completo de preguntas para una asamblea:
- Lista de preguntas desde `gestion_preguntas` filtradas por `asamblea_id`, ordenadas por `orden_presentacion`
- Cada pregunta muestra: texto_pregunta, opciones como badges, estado, ronda_numero, tipo_calculo
- Toggle `visible_en_proyeccion` (switch inline)
- Botones para cambiar estado: Borrador -> Activa -> Cerrada
- Boton "Nueva Pregunta" abre modal de creacion
- Reordenar: botones de subir/bajar (sin libreria de drag & drop externa, usando swap de `orden_presentacion`)

### 4. `src/components/asamblea/PreguntaFormModal.tsx`
Modal para crear/editar pregunta:
- texto_pregunta (textarea)
- opciones_json (input tipo tags - agregar/quitar opciones, default ["SI","NO","ABSTENCION"])
- tipo_calculo (select: COEFICIENTE / NOMINAL)
- ronda_numero (number input)
- visible_en_proyeccion (checkbox)

Inserta/actualiza en `gestion_preguntas`.

### 5. `src/components/asamblea/ResultadosVotacion.tsx`
Seccion de solo lectura que muestra resultados desde `vista_resultados_votacion`:
- Filtrado por pregunta_id
- Barras horizontales mostrando total_votos y total_peso por valor_voto
- Solo aparece cuando la pregunta esta en estado Activa o Cerrada

### 6. `src/components/asamblea/TabParticipantes.tsx`
Tab de participantes/censo:
- Tabla con columnas: nombre_completo, nombre_unidad, coeficiente, tipo_usuario, estado_acreditacion
- Badge de acreditacion (verde=acreditado, gris=sin_acreditar)
- Boton "Nuevo Participante" abre modal
- Boton "Importar CSV" para carga masiva
- Busqueda por nombre o unidad

### 7. `src/components/asamblea/ParticipanteFormModal.tsx`
Modal para crear/editar participante en `censo_maestro`:
- telefono_id (formato E.164, validacion)
- codigo_acceso (texto)
- nombre_completo, nombre_unidad
- coeficiente (numerico > 0)
- tipo_usuario (select: PROPIETARIO / DELEGADO)
- unidad_id (select opcional desde tabla unidades filtrada por copropiedad)
- Campos condicionales de delegado (delegado_nombre, delegado_telefono) visibles solo si tipo_usuario = DELEGADO

### 8. `src/components/asamblea/ImportarCSVModal.tsx`
Modal para importar participantes desde CSV:
- Input file para seleccionar .csv
- Preview de las primeras filas parseadas
- Mapeo automatico de columnas (nombre_completo, nombre_unidad, telefono_id, coeficiente, tipo_usuario, codigo_acceso)
- Boton confirmar que hace insert masivo en `censo_maestro`
- Muestra resumen: X insertados, Y errores

---

## Archivos existentes a modificar

### 9. `src/pages/admin/Asambleas.tsx`
- Conectar boton "Nueva Asamblea" al modal `AsambleaFormModal`
- Agregar estado para abrir/cerrar modal y para edicion
- Refrescar lista despues de crear/editar
- Agregar indicador de quorum en cada card (desde vista_asambleas si tiene esos campos, o calcular)

### 10. `src/pages/admin/AsambleaDetalle.tsx`
- Reemplazar tabs placeholder por componentes reales: `TabPreguntas` y `TabParticipantes`
- Agregar `EstadoAsambleaControl` en el header
- Pasar `asamblea_id` como prop a los tabs
- Agregar boton de editar asamblea que abre `AsambleaFormModal` con datos precargados

---

## Detalles tecnicos

- **Validacion**: zod schemas para formularios de asamblea, pregunta y participante
- **Queries**: usar `supabase.from('tabla').select/insert/update` con tipos castados via `as unknown as Type`
- **CSV parsing**: implementar parser manual (split por lineas y comas) sin libreria externa
- **Reorder**: swap de `orden_presentacion` entre dos filas con UPDATE individual
- **Roles**: ocultar botones de crear/editar/eliminar para rol auditor
- **Toast**: feedback con sonner para exito/error en todas las operaciones
- **No se escribe en registro_votos**: resultados de votacion solo lectura desde vista

