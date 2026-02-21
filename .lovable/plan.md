

# Plan: Datos Demo Robustos + VERA V4-3

## Estado actual de los datos

| Tabla | Registros | Problema |
|---|---|---|
| unidades | 100 | Nombres genéricos ("Propietario 1"), todos 1% coeficiente |
| participantes_asamblea | 105 | Nombres genéricos heredados de unidades |
| audit_logs | 165 | Solo 4 tipos de acciones (160 son VOTO) |
| soporte_tickets | 8 | Pocos y sin asamblea vinculada |
| conversations_history | 12 | Pocas conversaciones |
| delegaciones | 5 | Solo CONFIRMADO, sin variedad de estados |
| registro_votos | 160 | OK |

---

## Parte 1 -- Enriquecer Unidades con datos realistas

Actualizar las 100 unidades existentes con:
- Nombres colombianos reales (ej: "Carlos Andrés Mejía", "Luisa Fernanda Restrepo")
- Emails realistas (ej: "carlos.mejia@gmail.com", "luisa.restrepo@hotmail.com")
- Coeficientes variados segun tipo: apartamentos (~1.2%), penthouses (~2.5%), locales (~0.8%), parqueaderos (~0.3%), depositos (~0.2%)
- Agregar unidades tipo `penthouse` y `oficina` (actualmente solo hay apartamento, deposito, parqueadero, local_comercial)

SQL: UPDATE masivo con nombres colombianos reales para las 100 unidades.

---

## Parte 2 -- Actualizar participantes con nombres reales

Sincronizar los nombres de `participantes_asamblea` con los nuevos nombres de las unidades. Tambien actualizar los 5 delegados con nombres propios (no "Delegado de Propietario 1" sino "Andrea Vargas Torres").

---

## Parte 3 -- Crear participantes para las otras 2 asambleas

Actualmente solo la asamblea EN_SESION tiene participantes. Agregar:
- 80 participantes para la asamblea CERRADA (Nov 2025)
- 50 participantes para la asamblea CONVOCADA (2026 segunda convocatoria)

---

## Parte 4 -- Audit logs robustos (30+ registros nuevos)

Insertar registros de auditoria variados cubriendo todas las acciones del sistema:

| Accion | Cantidad | Descripcion |
|---|---|---|
| ONBOARDING_DONE | 2 | Onboarding completado por admins |
| INVITE_ADMIN | 3 | Invitaciones enviadas |
| ASAMBLEA_ESTADO | 4 | Cambios de estado (CONVOCADA->EN_SESION, etc) |
| PREGUNTA_ABRIR | 4 | Apertura de preguntas |
| PREGUNTA_CERRAR | 3 | Cierre de preguntas |
| DELEGACION_CONFIRMADA | 5 | Confirmacion de delegaciones |
| DELEGACION_RECHAZADA | 2 | Rechazos de delegacion |
| ACREDITACION_QR | 8 | Escaneos de QR presencial |
| ACREDITACION_VIRTUAL | 5 | Acreditaciones por chat |
| LOGIN | 4 | Inicios de sesion |
| SOPORTE_ESCALADO | 3 | Escalamientos a soporte |

---

## Parte 5 -- Soporte tickets mas completos (10+ nuevos)

Agregar tickets vinculados a asambleas y participantes reales con variedad de estados y prioridades:
- 4 abiertos (prioridad alta/media)
- 3 en_proceso (con notas internas)
- 3 cerrados (con resuelto_por y fecha cierre)
- Vinculados a la asamblea EN_SESION y a participantes reales

---

## Parte 6 -- Conversaciones de VERA mas ricas (15+ nuevas)

Insertar conversaciones que muestren flujos completos:
- Flujo de acreditacion completo (3-4 mensajes de un mismo telefono)
- Consulta sobre delegacion
- Consulta sobre documentos
- Intento de voto
- Escalamiento a soporte
- Consulta de fecha/hora
- Usuario no reconocido
- Variedad de intenciones: `acreditacion`, `delegacion`, `votacion`, `soporte`, `consulta_general`, `habeas_data`

---

## Parte 7 -- Delegaciones con variedad de estados

Agregar 5 delegaciones mas:
- 2 PENDIENTE (sin confirmar por el admin)
- 1 RECHAZADO (con notas del admin explicando el motivo)
- 2 tipo "PRESENCIAL" (en lugar de solo DIGITAL)

---

## Parte 8 -- Actualizar System Prompt VERA a V4-3

Actualizar `supabase/functions/vera-chat/index.ts` con el prompt V4-3 subido por el usuario. Los cambios principales del V4-3 vs V4-2 incluyen:
- Variables de contexto mas detalladas (correo_registrado, datos_faltantes, delegacion_pendiente, qr_generado, qr_escaneado, hora_asamblea)
- Flujo de delegacion digital/presencial mas detallado
- Paso de votacion con confirmacion explicita
- Reglas inamovibles expandidas (10 -> 12 reglas)

---

## Resumen de cambios

| Accion | Metodo | Resultado esperado |
|---|---|---|
| Actualizar 100 unidades | SQL UPDATE | Nombres reales, coeficientes variados |
| Actualizar 105 participantes | SQL UPDATE | Nombres sincronizados con unidades |
| 130 participantes nuevos | SQL INSERT | Asambleas CERRADA y CONVOCADA pobladas |
| 30+ audit logs | SQL INSERT | Todas las acciones representadas |
| 10+ soporte tickets | SQL INSERT | Variedad de estados/prioridades |
| 15+ conversaciones | SQL INSERT | Flujos completos de VERA |
| 7 delegaciones nuevas | SQL INSERT | Estados PENDIENTE, RECHAZADO, PRESENCIAL |
| VERA V4-3 | Edicion de codigo | Prompt actualizado |

## Seccion Tecnica

### Archivos a modificar:
- `supabase/functions/vera-chat/index.ts` -- Actualizar SYSTEM_PROMPT con V4-3

### SQL a ejecutar (en orden):
1. UPDATE unidades con nombres colombianos reales y coeficientes variados
2. UPDATE participantes_asamblea sincronizando nombres
3. UPDATE delegados con nombres propios
4. INSERT participantes para asambleas CERRADA y CONVOCADA
5. INSERT audit_logs variados (~30 registros)
6. INSERT soporte_tickets (~10 registros)
7. INSERT conversations_history (~15 registros)
8. INSERT delegaciones con estados variados (~7 registros)

### Nombres colombianos a usar (muestra):
Carlos Mejia, Luisa Restrepo, Andres Gutierrez, Maria Fernanda Lopez, Santiago Herrera, Valentina Castro, Juan Pablo Rios, Camila Ochoa, Diego Salazar, Natalia Giraldo, Felipe Cardona, Ana Maria Velez, Sebastian Munoz, Carolina Agudelo, Mateo Arango, Laura Montoya, Daniel Zapata, Isabella Ruiz, Alejandro Botero, Juliana Ospina...
