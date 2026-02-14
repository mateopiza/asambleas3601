# Migración de frontend Supabase (opción A)

## Estrategia elegida
Se adopta **Opción A**: el frontend consulta directamente el nuevo esquema:

- `config_asambleas` → `asambleas`
- `censo_maestro` → `participantes_asamblea`
- `gestion_preguntas` → `preguntas`
- `vista_resultados_votacion` → `resultados_pregunta`

Además, se elimina la dependencia de `vista_asambleas` y `vista_dashboard_asamblea`, calculando quórum desde `participantes_asamblea`.

## Correspondencia de campos

### Asambleas
- `id` → `id`
- `nombre_edificio` → `nombre_edificio`
- `fecha_asamblea` → `fecha_asamblea`
- `estado_asamblea` → `estado_asamblea`
- `copropiedad_id` → `copropiedad_id`
- `admin_*`, `nit_copropiedad`, `url_documentacion`, etc. se mantienen con mismo nombre.

### Participantes
- `asamblea_id` → `asamblea_id`
- `nombre_completo`, `nombre_unidad`, `coeficiente`, `tipo_usuario`, `estado_acreditacion` se mantienen.

### Preguntas
- `asamblea_id` → `asamblea_id`
- `texto_pregunta`, `opciones_json`, `orden_presentacion`, `ronda_numero`, `tipo_calculo`, `estado`, `visible_en_proyeccion` se mantienen.

### Resultados
- `resultados_pregunta` mantiene `pregunta_id`, `valor_voto`, `total_votos`, `total_peso`, `asamblea_id`.
- Si faltan columnas descriptivas (`texto_pregunta`, `estado_pregunta`, `visible_en_proyeccion`), se completan desde `preguntas` en frontend.

## Flujos validados en código
- **Listado de asambleas**: consulta `asambleas` y calcula quórum por conteo de `participantes_asamblea`.
- **Detalle de asamblea**: usa `asambleas` + resumen de `participantes_asamblea`.
- **Pestaña participantes**: CRUD e importación CSV sobre `participantes_asamblea`.
- **Pestaña preguntas**: CRUD, orden y estado sobre `preguntas`.
- **Proyección de resultados**: obtiene datos de `resultados_pregunta`, enriquecidos con `preguntas`.
