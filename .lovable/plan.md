

## Plan: Corregir Login (no navega despues de iniciar sesion) + Ajustar SEO

### Problema identificado

Hay una **condicion de carrera** (race condition) en `AuthContext.tsx`. El flujo actual es:

1. Usuario hace login en `Login.tsx` y se llama `navigate('/admin/asambleas')`
2. `onAuthStateChange` se dispara pero hace `await fetchUserRole()` antes de setear `authUser`
3. Mientras tanto, `ProtectedRoute` evalua y ve `authUser === null` (aun no termino de cargar el rol)
4. `ProtectedRoute` redirige de vuelta a `/login`
5. Resultado: el usuario queda atrapado sin poder entrar al panel

### Solucion

#### 1. Refactorizar `AuthContext.tsx` - Separar carga inicial de cambios en curso

Aplicar el patron recomendado:
- **Carga inicial** (`getSession`): esperar a que termine `fetchUserRole` antes de poner `loading = false`
- **Cambios en curso** (`onAuthStateChange`): actualizar estado sin bloquear con `loading`, usar `setTimeout` de Supabase para evitar deadlocks
- Agregar `isMounted` para evitar actualizaciones en componentes desmontados

#### 2. Mejorar `Login.tsx` - Esperar a que AuthContext procese la sesion

Despues de `signInWithPassword`, en lugar de navegar inmediatamente, esperar a que el `AuthContext` tenga el `authUser` cargado antes de redirigir. Alternativa: dejar que `ProtectedRoute` maneje la redireccion una vez loading sea false y authUser exista.

#### 3. Actualizar SEO metadata en `index.html`

Ajustar titulo, descripcion y Open Graph para reflejar el producto actual:
- Titulo: "Asamblea360 - Asambleas Digitales para Propiedad Horizontal en Colombia"
- Descripcion enfocada en Ley 675, validez legal, votacion por coeficientes
- Agregar keywords relevantes (propiedad horizontal, ley 675, quorum, acta digital)

### Detalle tecnico

**AuthContext.tsx** - Nuevo patron:

```typescript
useEffect(() => {
  let isMounted = true;

  // Listener para cambios POSTERIORES (no controla loading)
  const { data: { subscription } } = supabase.auth.onAuthStateChange(
    (_event, session) => {
      if (!isMounted) return;
      setSession(session);
      if (session?.user) {
        // Usar setTimeout para evitar deadlock con Supabase
        setTimeout(() => {
          if (!isMounted) return;
          fetchUserRole(session.user.id).then(roleData => {
            if (!isMounted) return;
            if (roleData) {
              setAuthUser({ user: session.user, role: roleData.role, copropiedadId: roleData.copropiedadId });
            } else {
              setAuthUser(null);
            }
          });
        }, 0);
      } else {
        setAuthUser(null);
      }
    }
  );

  // Carga INICIAL (controla loading)
  const initializeAuth = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!isMounted) return;
      setSession(session);
      if (session?.user) {
        const roleData = await fetchUserRole(session.user.id);
        if (isMounted && roleData) {
          setAuthUser({ user: session.user, role: roleData.role, copropiedadId: roleData.copropiedadId });
        }
      }
    } finally {
      if (isMounted) setLoading(false);
    }
  };

  initializeAuth();

  return () => {
    isMounted = false;
    subscription.unsubscribe();
  };
}, []);
```

**Login.tsx** - Navegar solo despues de verificar rol:

El `navigate('/admin/asambleas')` ya funciona porque `onAuthStateChange` actualizara el estado. Solo necesitamos asegurar que el login no compita con el contexto.

**index.html** - SEO mejorado:

- Meta description con keywords: Ley 675, propiedad horizontal, Colombia, quorum, coeficientes
- Open Graph actualizado
- Agregar `<meta name="keywords">`

### Archivos a modificar

1. `src/contexts/AuthContext.tsx` - Refactorizar para eliminar race condition
2. `src/pages/Login.tsx` - Ajuste menor para no competir con AuthContext
3. `index.html` - Actualizar metadata SEO

