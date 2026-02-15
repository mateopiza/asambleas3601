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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, UserPlus, MoreHorizontal, Eye, UserX, Users2, Copy, Link as LinkIcon, Clock, CheckCircle2, XCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useInvitations, useCreateInvitation, type InvitationWithCopropiedad } from '@/hooks/useInvitations';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

// ── Types ──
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

// ── Helpers ──
const roleBadges: Record<string, { label: string; className: string }> = {
  super_admin: { label: 'Super Admin', className: 'bg-[hsl(213,52%,18%)] text-white hover:bg-[hsl(213,52%,18%)]' },
  admin: { label: 'Admin', className: 'bg-[hsl(201,79%,36%)] text-white hover:bg-[hsl(201,79%,36%)]' },
  viewer: { label: 'Viewer', className: 'bg-muted text-muted-foreground hover:bg-muted' },
};

function getInitials(name: string | null, email: string): string {
  if (name) return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  return email.slice(0, 2).toUpperCase();
}

function getInvitationStatus(inv: InvitationWithCopropiedad): { label: string; icon: React.ReactNode; className: string } {
  if (inv.used) return { label: 'Usada', icon: <CheckCircle2 className="h-3.5 w-3.5" />, className: 'border-[hsl(var(--a360-green))] text-[hsl(var(--a360-green))]' };
  if (new Date(inv.expires_at) < new Date()) return { label: 'Expirada', icon: <XCircle className="h-3.5 w-3.5" />, className: 'border-destructive text-destructive' };
  return { label: 'Pendiente', icon: <Clock className="h-3.5 w-3.5" />, className: 'border-amber-500 text-amber-600' };
}

function badge(rol: string) {
  const b = roleBadges[rol] ?? { label: rol, className: '' };
  return <Badge className={b.className}>{b.label}</Badge>;
}

// ── Main component ──
export default function Usuarios() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Invite dialog state
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRol, setInviteRol] = useState('admin');
  const [inviteCopropiedadId, setInviteCopropiedadId] = useState('');

  // Link dialog state
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [generatedLink, setGeneratedLink] = useState('');

  // User detail drawer
  const [drawerUser, setDrawerUser] = useState<AdminUser | null>(null);

  // Queries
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

  const { data: invitations = [], isLoading: loadingInvitations } = useInvitations();
  const createInvitation = useCreateInvitation();

  // ── Handlers ──
  const handleInvite = async () => {
    if (!inviteEmail || !inviteCopropiedadId) {
      toast({ variant: 'destructive', title: 'Campos requeridos', description: 'Completa el email y la copropiedad.' });
      return;
    }

    try {
      const result = await createInvitation.mutateAsync({
        email: inviteEmail,
        rol: inviteRol,
        copropiedad_id: inviteCopropiedadId,
      });

      if (result.token) {
        const link = `${window.location.origin}/accept-invitation?token=${result.token}`;
        setGeneratedLink(link);
        setLinkDialogOpen(true);
      }

      setInviteOpen(false);
      setInviteEmail('');
      setInviteRol('admin');
      setInviteCopropiedadId('');
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Error al crear invitación',
        description: err.message || 'Error desconocido',
      });
    }
  };

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(generatedLink);
    toast({ title: '✅ Link copiado al portapapeles' });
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

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Gestión de Usuarios</h1>
          <p className="text-muted-foreground">Administra los usuarios e invitaciones del sistema</p>
        </div>
        <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
          <DialogTrigger asChild>
            <Button><UserPlus className="mr-2 h-4 w-4" /> Invitar Administrador</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Invitar Administrador</DialogTitle>
              <DialogDescription>Genera un link de invitación para un nuevo administrador</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <Label>Email</Label>
                <Input type="email" placeholder="admin@ejemplo.com" value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Rol</Label>
                <Select value={inviteRol} onValueChange={setInviteRol}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Administrador</SelectItem>
                    <SelectItem value="viewer">Viewer (solo lectura)</SelectItem>
                  </SelectContent>
                </Select>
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
              <Button onClick={handleInvite} disabled={createInvitation.isPending}>
                {createInvitation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Generar Invitación
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Link generated dialog */}
      <Dialog open={linkDialogOpen} onOpenChange={setLinkDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <LinkIcon className="h-5 w-5 text-[hsl(var(--a360-green))]" />
              ¡Invitación creada!
            </DialogTitle>
            <DialogDescription>Comparte este link con el usuario invitado</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="flex items-center gap-2">
              <Input value={generatedLink} readOnly className="font-mono text-xs" />
              <Button variant="outline" size="icon" onClick={handleCopyLink}>
                <Copy className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">Este link expira en 7 días y solo puede usarse una vez.</p>
          </div>
          <DialogFooter>
            <Button onClick={() => setLinkDialogOpen(false)}>Cerrar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Tabs: Usuarios / Invitaciones */}
      <Tabs defaultValue="usuarios">
        <TabsList className="mb-4">
          <TabsTrigger value="usuarios">Usuarios</TabsTrigger>
          <TabsTrigger value="invitaciones">
            Invitaciones
            {invitations.filter(i => !i.used && new Date(i.expires_at) > new Date()).length > 0 && (
              <Badge variant="secondary" className="ml-2 text-xs">
                {invitations.filter(i => !i.used && new Date(i.expires_at) > new Date()).length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* ── Tab: Usuarios ── */}
        <TabsContent value="usuarios">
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
        </TabsContent>

        {/* ── Tab: Invitaciones ── */}
        <TabsContent value="invitaciones">
          {loadingInvitations ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : invitations.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <LinkIcon className="mb-4 h-12 w-12 text-muted-foreground" />
                <p className="text-muted-foreground">No hay invitaciones aún</p>
                <Button className="mt-4" onClick={() => setInviteOpen(true)}>
                  <UserPlus className="mr-2 h-4 w-4" /> Crear primera invitación
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Email</TableHead>
                    <TableHead>Rol</TableHead>
                    <TableHead>Copropiedad</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead>Creada</TableHead>
                    <TableHead>Expira</TableHead>
                    <TableHead className="w-12" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invitations.map(inv => {
                    const status = getInvitationStatus(inv);
                    const copNombre = (inv.copropiedades as any)?.nombre ?? '—';
                    const canCopy = !inv.used && new Date(inv.expires_at) > new Date();
                    return (
                      <TableRow key={inv.id}>
                        <TableCell className="text-sm">{inv.email}</TableCell>
                        <TableCell>{badge(inv.rol)}</TableCell>
                        <TableCell className="text-sm">{copNombre}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`${status.className} gap-1`}>
                            {status.icon} {status.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {format(new Date(inv.created_at), 'dd/MM/yy', { locale: es })}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {format(new Date(inv.expires_at), 'dd/MM/yy', { locale: es })}
                        </TableCell>
                        <TableCell>
                          {canCopy && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={async () => {
                                const link = `${window.location.origin}/accept-invitation?token=${inv.token}`;
                                await navigator.clipboard.writeText(link);
                                toast({ title: '✅ Link copiado' });
                              }}
                            >
                              <Copy className="h-4 w-4" />
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* User detail drawer */}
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
