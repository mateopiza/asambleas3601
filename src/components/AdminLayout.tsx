import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useRole } from '@/hooks/useRole';
import { NavLink } from '@/components/NavLink';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  SidebarInset,
} from '@/components/ui/sidebar';
import { Building2, CalendarDays, Home as HomeIcon, FileText, LogOut, Shield, Users2, TicketCheck, MessageSquare, Settings, ScrollText, QrCode } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const navItems = [
  { title: 'Asambleas', url: '/admin/asambleas', icon: CalendarDays },
  { title: 'Propietarios', url: '/admin/unidades', icon: HomeIcon },
  { title: 'Votantes / QR', url: '/admin/votantes', icon: QrCode },
  { title: 'Delegaciones', url: '/admin/delegaciones', icon: Users2 },
  { title: 'Soporte', url: '/admin/soporte', icon: TicketCheck },
  { title: 'Historial', url: '/admin/historial', icon: MessageSquare },
  { title: 'Auditoría', url: '/admin/auditoria', icon: FileText },
];

const superAdminItems = [
  { title: 'Usuarios', url: '/super-admin/usuarios', icon: Settings },
  { title: 'Logs', url: '/super-admin/logs', icon: ScrollText },
];

const roleLabels: Record<string, { label: string; className: string }> = {
  super_admin: { label: 'Super Admin', className: 'bg-blue-900 text-blue-100' },
  admin: { label: 'Admin', className: 'bg-blue-600 text-blue-50' },
  viewer: { label: 'Viewer', className: 'bg-muted text-muted-foreground' },
};

export default function AdminLayout() {
  const { authUser, signOut } = useAuth();
  const { isSuperAdmin, nombre_completo } = useRole();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const roleMeta = roleLabels[authUser?.role ?? ''] ?? { label: authUser?.role, className: '' };

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <Sidebar>
          <SidebarHeader className="border-b p-4">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
                <Building2 className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="text-lg font-bold">Asamblea360</span>
            </div>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Navegación</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {navItems.map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton asChild>
                        <NavLink
                          to={item.url}
                          className="hover:bg-sidebar-accent"
                          activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                        >
                          <item.icon className="mr-2 h-4 w-4" />
                          <span>{item.title}</span>
                        </NavLink>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            {isSuperAdmin && (
              <SidebarGroup>
                <SidebarGroupLabel>Sistema</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {superAdminItems.map((item) => (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton asChild>
                          <NavLink
                            to={item.url}
                            className="hover:bg-sidebar-accent"
                            activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                          >
                            <item.icon className="mr-2 h-4 w-4" />
                            <span>{item.title}</span>
                          </NavLink>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            )}
          </SidebarContent>
          <div className="mt-auto border-t p-4">
            <div className="mb-1 flex items-center gap-2">
              <Shield className="h-4 w-4 text-muted-foreground" />
              <span className="truncate text-sm font-medium">{nombre_completo || authUser?.user.email}</span>
            </div>
            {authUser?.user.email && nombre_completo && (
              <p className="mb-1 truncate text-xs text-muted-foreground">{authUser.user.email}</p>
            )}
            <Badge className={`mb-3 ${roleMeta.className}`}>
              {roleMeta.label}
            </Badge>
            <Button variant="ghost" size="sm" className="w-full justify-start" onClick={handleSignOut}>
              <LogOut className="mr-2 h-4 w-4" />
              Cerrar Sesión
            </Button>
          </div>
        </Sidebar>
        <SidebarInset>
          <header className="flex h-14 items-center gap-2 border-b px-4">
            <SidebarTrigger />
          </header>
          <div className="flex-1 p-6">
            <Outlet />
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
