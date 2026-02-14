import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Loader2, UserPlus, MoreHorizontal, Eye, UserX, RefreshCw, Users2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface AdminUser {
  user_id: string;
  email: string;
  nombre_completo: string | null;
  rol: string;
  copropiedad_id: string | null;
  copropiedad_nombre: string | null;
  onboarding_completado: boolean;
  activo: boolean;
  created_at: string | null;
}

interface Copropiedad {
  id: string;
  nombre: string;
}

const roleBadges: Record<string, { label: string; className: string }> = {
  super_admin: { label: 'Super Admin', className: 'bg-[hsl(213,52%,18%)] text-white hover:bg-[hsl(213,52%,18%)]' },
  admin: { label: 'Admin', className: 'bg-[hsl(201,79%,36%)] text-white hover:bg-[hsl(201,79%,36%)]' },
  viewer: { label: 'Viewer', className: 'bg-muted text-muted-foreground hover:bg-muted' },
};

function getInitials(name: string | null, email: string): string {
  if (name) {
    return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  }
  return email.slice(0, 2).toUpperCase();
}

export default function Usuarios() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [drawerUser, setDrawerUser] = useState<AdminUser | null>(null);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteCopropiedadId, setInviteCopropiedadId] = useState('');
  const [inviting, setInviting] = useState(false);

  const { data: admins = [], isLoading } = useQuery<AdminUser[]>({
    queryKey: ['super-admin-users'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('list_admins');
      if (error) throw error;
      return (data as unknown as AdminUser[]) ?? [];
    },
  });

  const { data: copropiedades = [] } = useQuery<Copropiedad[]>({
    queryKey: ['copropiedades-list'],
    queryFn: async () => {
      const { data, error } = await supabase.from('copropiedades').select('id, nombre').order('nombre');
      if (error) throw error;
      return (data as unknown as Copropiedad[]) ?? [];
    },
  });

  const handleInvite = async () => {
    if (!inviteEmail || !inviteName || !inviteCopropiedadId) {
      toast({ variant: 'destructive', title: 'Campos requeridos', description: 'Completa todos los campos.' });
      return;
    }
    setInviting(true);
    try {
      const { data, error } = await supabase.functions.invoke('invite-admin', {
        body: { email: inviteEmail, nombre: inviteName, copropiedad_id: inviteCopropiedadId },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      toast({ title: '✅ Invitación enviada', description: `Invitación enviada a ${inviteEmail}` });
      setInviteOpen(false);
      setInviteEmail('');
      setInviteName('');
      setInviteCopropiedadId('');
      queryClient.invalidateQueries({ queryKey: ['super-admin-users'] });
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Error al invitar',
        description: err.message?.includes('FunctionsHttpError') || err.message?.includes('Edge Function')
          ? 'La Edge Function "invite-admin" no está disponible. Créala en Supabase para habilitar invitaciones.'
          : err.message || 'Error desconocido',
      });
    } finally {
      setInviting(false);
    }
  };

  const handleToggleActive = async (user: AdminUser) => {
    if (user.rol === 'super_admin') return;
    const newActivo = !user.activo;
    const { error } = await supabase
      .from('user_profiles' as any)
      .update({ activo: newActivo } as any)
      .eq('user_id', user.user_id);
    if (error) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    } else {
      toast({ title: newActivo ? 'Usuario activado' : 'Usuario desactivado' });
      queryClient.invalidateQueries({ queryKey: ['super-admin-users'] });
    }
  };

  const handleResendInvite = async (user: AdminUser) => {
    try {
      const { error } = await supabase.functions.invoke('invite-admin', {
        body: { email: user.email, nombre: user.nombre_completo || '', copropiedad_id: user.copropiedad_id, resend: true },
      });
      if (error) throw error;
      toast({ title: '✅ Invitación reenviada', description: `Se reenvió a ${user.email}` });
    } catch {
      toast({ variant: 'destructive', title: 'Error', description: 'No se pudo reenviar. Verifica que la Edge Function esté activa.' });
    }
  };

  const badge = (rol: string) => {
    const b = roleBadges[rol] ?? { label: rol, className: '' };
    return <Badge className={b.className}>{b.label}</Badge>;
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Gestión de Usuarios</h1>
          <p className="text-muted-foreground">Administra los usuarios del sistema</p>
        </div>
        <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
          <DialogTrigger asChild>
            <Button><UserPlus className="mr-2 h-4 w-4" /> Invitar Administrador</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Invitar Administrador</DialogTitle>
              <DialogDescription>Envía una invitación por correo electrónico</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <Label>Email</Label>
                <Input type="email" placeholder="admin@ejemplo.com" value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Nombre completo</Label>
                <Input placeholder="Juan Pérez" value={inviteName} onChange={e => setInviteName(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Copropiedad asignada</Label>
                <Select value={inviteCopropiedadId} onValueChange={setInviteCopropiedadId}>
                  <SelectTrigger><SelectValue placeholder="Seleccionar copropiedad..." /></SelectTrigger>
                  <SelectContent>
                    {copropiedades.map(c => <SelectItem key={c.id} value={c.id}>{c.nombre}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setInviteOpen(false)}>Cancelar</Button>
              <Button onClick={handleInvite} disabled={inviting}>
                {inviting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Enviar Invitación
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : admins.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users2 className="mb-4 h-12 w-12 text-muted-foreground" />
            <p className="text-muted-foreground">No hay usuarios registrados</p>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12" />
                <TableHead>Nombre</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Rol</TableHead>
                <TableHead>Copropiedad</TableHead>
                <TableHead>Onboarding</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {admins.map(u => (
                <TableRow key={u.user_id} className={!u.activo ? 'opacity-50' : ''}>
                  <TableCell>
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="text-xs">{getInitials(u.nombre_completo, u.email)}</AvatarFallback>
                    </Avatar>
                  </TableCell>
                  <TableCell className="font-medium">{u.nombre_completo || '—'}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{u.email}</TableCell>
                  <TableCell>{badge(u.rol)}</TableCell>
                  <TableCell className="text-sm">{u.copropiedad_nombre || '—'}</TableCell>
                  <TableCell>
                    {u.onboarding_completado ? (
                      <Badge variant="outline" className="border-[hsl(var(--a360-green))] text-[hsl(var(--a360-green))]">✓ Listo</Badge>
                    ) : (
                      <Badge variant="outline" className="border-amber-500 text-amber-600">⏳ Pendiente</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {u.created_at ? format(new Date(u.created_at), 'dd/MM/yy', { locale: es }) : '—'}
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setDrawerUser(u)}>
                          <Eye className="mr-2 h-4 w-4" /> Ver detalle
                        </DropdownMenuItem>
                        {!u.onboarding_completado && (
                          <DropdownMenuItem onClick={() => handleResendInvite(u)}>
                            <RefreshCw className="mr-2 h-4 w-4" /> Reenviar invitación
                          </DropdownMenuItem>
                        )}
                        {u.rol !== 'super_admin' && (
                          <DropdownMenuItem onClick={() => handleToggleActive(u)} className={u.activo ? 'text-destructive' : ''}>
                            <UserX className="mr-2 h-4 w-4" />
                            {u.activo ? 'Desactivar' : 'Activar'}
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Sheet open={!!drawerUser} onOpenChange={() => setDrawerUser(null)}>
        <SheetContent className="w-[400px] sm:w-[400px]">
          <SheetHeader>
            <SheetTitle>Detalle del Usuario</SheetTitle>
            <SheetDescription>Información completa del usuario</SheetDescription>
          </SheetHeader>
          {drawerUser && (
            <div className="mt-6 space-y-4">
              <div className="flex items-center gap-3">
                <Avatar className="h-12 w-12">
                  <AvatarFallback>{getInitials(drawerUser.nombre_completo, drawerUser.email)}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium">{drawerUser.nombre_completo || '—'}</p>
                  <p className="text-sm text-muted-foreground">{drawerUser.email}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 rounded-lg border p-4">
                <div>
                  <p className="text-xs text-muted-foreground">Rol</p>
                  <div className="mt-1">{badge(drawerUser.rol)}</div>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Estado</p>
                  <Badge variant="outline" className={`mt-1 ${drawerUser.activo ? 'border-[hsl(var(--a360-green))] text-[hsl(var(--a360-green))]' : 'border-destructive text-destructive'}`}>
                    {drawerUser.activo ? 'Activo' : 'Inactivo'}
                  </Badge>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Copropiedad</p>
                  <p className="mt-1 text-sm">{drawerUser.copropiedad_nombre || '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Onboarding</p>
                  <p className="mt-1 text-sm">{drawerUser.onboarding_completado ? '✓ Completado' : '⏳ Pendiente'}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-xs text-muted-foreground">Registrado</p>
                  <p className="mt-1 text-sm">
                    {drawerUser.created_at ? format(new Date(drawerUser.created_at), "dd 'de' MMMM yyyy, HH:mm", { locale: es }) : '—'}
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="text-xs text-muted-foreground">User ID</p>
                  <p className="mt-1 font-mono text-xs text-muted-foreground">{drawerUser.user_id}</p>
                </div>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
