# Plan: Datos Demo - Usuarios, 100 Unidades y 3 Tickets de Soporte

Este plan requiere ejecutar SQL directamente en Supabase. Como los usuarios demo deben crearse en `auth.users` (que solo se puede hacer desde el Dashboard de Supabase), el proceso sera en dos partes.

---

## Parte 1: Crear Usuarios Demo en Supabase Dashboard

Debes ir a **Supabase Dashboard > Authentication > Users** y crear manualmente:


| Email                                                               | Password |
| ------------------------------------------------------------------- | -------- |
| [admin@demo.asamblea360.com](mailto:admin@demo.asamblea360.com)     | demo1234 |
| [auditor@demo.asamblea360.com](mailto:auditor@demo.asamblea360.com) | demo1234 |


Marca "Auto Confirm" al crearlos para que no necesiten verificar email.

**Anota los UUIDs** generados para cada usuario, los necesitaras en el siguiente paso.  
  
AQUI ESTAN   
ADMIN 22dfe100-e4a1-4853-825b-ee4c5e890ef7  
AUDITOR 2c110c96-7cea-4b43-a9d8-c051cca51f10

---

## Parte 2: SQL para insertar datos (ejecutar en Cloud View > Run SQL)

Una vez tengas los UUIDs de los usuarios creados, ejecutar el siguiente SQL reemplazando los UUIDs:

### 2.1 Perfiles de usuarios demo

```sql
-- Reemplaza estos UUIDs con los reales del paso anterior
INSERT INTO public.user_profiles (id, email, nombre_completo, rol, copropiedad_id, onboarding_completado, activo)
VALUES 
  ('UUID_ADMIN_AQUI', 'admin@demo.asamblea360.com', 'Admin Demo', 'admin', (SELECT id FROM copropiedades LIMIT 1), true, true),
  ('UUID_AUDITOR_AQUI', 'auditor@demo.asamblea360.com', 'Auditor Demo', 'viewer', (SELECT id FROM copropiedades LIMIT 1), true, true)
ON CONFLICT (id) DO NOTHING;
```

### 2.2 Roles en user_roles

```sql
INSERT INTO public.user_roles (user_id, role, copropiedad_id)
VALUES 
  ('UUID_ADMIN_AQUI', 'admin', (SELECT id FROM copropiedades LIMIT 1)),
  ('UUID_AUDITOR_AQUI', 'viewer', (SELECT id FROM copropiedades LIMIT 1))
ON CONFLICT (user_id, role) DO NOTHING;
```

### 2.3 Insertar 100 unidades con propietarios (coeficiente 1%)

```sql
INSERT INTO public.unidades (copropiedad_id, codigo, tipo, propietario_nombre, propietario_telefono, propietario_email, coeficiente)
SELECT 
  (SELECT id FROM copropiedades LIMIT 1),
  'APT-' || LPAD(n::text, 3, '0'),
  CASE 
    WHEN n <= 70 THEN 'apartamento'
    WHEN n <= 80 THEN 'local_comercial'
    WHEN n <= 90 THEN 'parqueadero'
    ELSE 'deposito'
  END,
  'Propietario ' || n,
  '300' || LPAD((1000000 + n)::text, 7, '0'),
  'propietario' || n || '@demo.com',
  1.0000
FROM generate_series(1, 100) AS n;
```

Esto crea:

- 70 apartamentos (APT-001 a APT-070)
- 10 locales comerciales (APT-071 a APT-080)
- 10 parqueaderos (APT-081 a APT-090)
- 10 depositos (APT-091 a APT-100)
- Cada uno con coeficiente 1% (total = 100%)

### 2.4 Insertar 3 tickets de soporte

```sql
INSERT INTO public.soporte_tickets (asunto, descripcion, prioridad, estado, copropiedad_id)
VALUES 
  ('No puedo acceder a la votacion', 'Intento ingresar al sistema de votacion pero me aparece un error de autenticacion. Ya verifique mi codigo de acceso.', 'alta', 'abierto', (SELECT id FROM copropiedades LIMIT 1)),
  ('Error al cargar documentos de asamblea', 'Al intentar descargar los documentos adjuntos de la convocatoria, la pagina se queda cargando indefinidamente.', 'media', 'en_proceso', (SELECT id FROM copropiedades LIMIT 1)),
  ('Consulta sobre delegacion de voto', 'Necesito saber como puedo delegar mi voto a un familiar para la proxima asamblea. Gracias.', 'baja', 'cerrado', (SELECT id FROM copropiedades LIMIT 1));
```

---

## Resumen


| Elemento        | Cantidad    | Detalles                                            |
| --------------- | ----------- | --------------------------------------------------- |
| Usuarios demo   | 2           | admin + auditor (viewer)                            |
| Unidades        | 100         | 70 aptos, 10 locales, 10 parqueaderos, 10 depositos |
| Coeficiente     | 1% cada una | Total = 100%                                        |
| Tickets soporte | 3           | 1 alta/abierto, 1 media/en_proceso, 1 baja/cerrado  |


## Pasos para ejecutar

1. Crear los 2 usuarios en **Supabase Dashboard > Authentication** (con Auto Confirm)
2. Copiar los UUIDs generados
3. Ir a **Cloud View > Run SQL** (seleccionar entorno Test)
4. Ejecutar los 4 bloques SQL en orden, reemplazando los UUIDs
5. Probar login con los botones demo en la pagina de login