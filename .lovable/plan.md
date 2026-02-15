

# Fix: Pagina de Copropiedad se queda cargando

## Problema

La pagina `/admin/copropiedad` muestra un spinner infinito porque el super admin (mateopiza@s360.tech) no tiene un `copropiedad_id` asignado en su perfil. El codigo actual hace `if (!copropiedadId) return;` dentro del `useEffect`, lo cual impide que `loading` pase a `false`.

## Solucion

Modificar `src/pages/admin/CopropiedadConfig.tsx` para manejar dos escenarios:

1. **Si `copropiedadId` esta vacio**: establecer `loading = false` inmediatamente y mostrar un mensaje claro indicando que no hay copropiedad asociada, con opcion de crear una o asociarse a una existente.

2. **Alternativa mas robusta (recomendada)**: Si el super admin no tiene `copropiedadId`, buscar la primera copropiedad disponible en la tabla `copropiedades` (ya que el super admin tiene acceso global) y cargar esos datos para edicion.

## Cambios

### `src/pages/admin/CopropiedadConfig.tsx`

- En el `useEffect`, si `copropiedadId` esta vacio:
  - Intentar obtener la primera copropiedad disponible con `supabase.from('copropiedades').select('*').limit(1).maybeSingle()`
  - Si encuentra una, cargar sus datos en el formulario
  - Si no encuentra ninguna, establecer `loading = false` y mostrar el estado vacio actual
- Cambiar `.single()` a `.maybeSingle()` para evitar errores si no hay datos
- Asegurar que `loading = false` se ejecute en todos los caminos de codigo

## Secuencia

```text
1. CopropiedadConfig.tsx — Corregir logica de carga para super admins sin copropiedad_id
```
