

# Exportaciones Faltantes y Validacion de Coeficientes

## Resumen
Agregar botones de exportacion CSV en Unidades y Participantes, y validacion de negocio que verifique que la suma de coeficientes de las unidades sea igual a 100%.

---

## 1. Exportar CSV de Unidades

**Archivo**: `src/pages/admin/Unidades.tsx`

Agregar un boton "Exportar CSV" junto a los botones existentes que:
- Genera un archivo CSV con columnas: Codigo, Tipo, Propietario, Telefono, Email, Coeficiente
- Usa los datos filtrados actualmente en pantalla (respeta la busqueda)
- Descarga el archivo como `unidades_YYYY-MM-DD.csv`
- Patron identico al que ya existe en `Auditoria.tsx` (Blob + createObjectURL)

## 2. Exportar CSV de Participantes

**Archivo**: `src/components/asamblea/TabParticipantes.tsx`

Agregar un boton "Exportar CSV" en la barra de acciones que:
- Genera CSV con columnas: Nombre, Unidad, Coeficiente, Tipo, Estado Acreditacion, Delegado Nombre, Delegado Telefono
- Usa los participantes filtrados
- Descarga como `participantes_asamblea_ID_YYYY-MM-DD.csv`

## 3. Validacion de Coeficientes = 100%

**Archivo**: `src/pages/admin/Unidades.tsx`

Agregar un indicador visual debajo de la tabla:
- Si la suma de coeficientes de TODAS las unidades (no solo las filtradas) es diferente de 100, mostrar una alerta/banner de advertencia en amarillo: "La suma de coeficientes es X.XXXX%. Debe ser 100.0000%"
- Si es exactamente 100, mostrar un badge verde de confirmacion
- El footer de la tabla ya muestra el total; esto agrega validacion visual

**Archivo**: `src/components/unidades/UnidadFormModal.tsx`

Al guardar una unidad, verificar si la suma total de coeficientes (excluyendo la unidad actual si es edicion, mas el nuevo valor) excedera 100%:
- Si excede: mostrar advertencia (toast warning) pero permitir guardar (no bloquear, ya que puede haber razones legitimas)
- Mensaje: "Advertencia: la suma de coeficientes sera X.XX%, superior a 100%"

---

## Detalles tecnicos

### Exportacion CSV (patron reutilizado de Auditoria)
```text
const exportCSV = () => {
  const header = 'Codigo,Tipo,Propietario,...';
  const rows = data.map(d => `"${escape(d.field)}",...`);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  // ... download via anchor element
};
```

### Validacion de coeficientes
- Se calcula sobre `unidades` (sin filtro de busqueda) para reflejar el total real de la copropiedad
- El modal recibe las unidades existentes o hace un query para calcular la suma actual antes de guardar
- Se usa `toFixed(4)` para evitar errores de punto flotante en la comparacion

### Archivos a modificar
1. `src/pages/admin/Unidades.tsx` - Agregar boton exportar CSV + banner de validacion de coeficientes
2. `src/components/asamblea/TabParticipantes.tsx` - Agregar boton exportar CSV
3. `src/components/unidades/UnidadFormModal.tsx` - Agregar advertencia de coeficientes al guardar

