import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import VeraChatBubble from '@/components/VeraChatBubble';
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
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Building2, CalendarDays, Home as HomeIcon, FileText, LogOut, Shield, Users2, TicketCheck, MessageSquare, Settings, ScrollText, QrCode, Mail, HelpCircle, AlertTriangle, Landmark } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useEffect, useState } from 'react';
import { useDemoMode } from '@/contexts/DemoModeContext';
import DemoTour from '@/components/DemoTour';

const navSections = [
  {
    label: 'Gestión de Asamblea',
    items: [
      { title: 'Asambleas', url: '/admin/asambleas', icon: CalendarDays, tourId: 'asambleas', tooltip: 'Crea, programa y gestiona las asambleas de tu copropiedad.' },
      { title: 'Convocatoria', url: '/admin/convocatoria', icon: Mail, tourId: 'convocatoria', tooltip: 'Prepara y simula el envío de convocatorias por correo.' },
    ],
  },
  {
    label: 'Catastro & Personas',
    items: [
      { title: 'Unidades', url: '/admin/unidades', icon: Landmark, tourId: 'unidades', tooltip: 'Catálogo de unidades inmobiliarias: tipo, código y coeficiente de copropiedad.' },
      { title: 'Propietarios', url: '/admin/votantes', icon: Users2, tourId: 'propietarios', tooltip: 'Propietarios y delegados asociados a cada unidad. Centro de acreditación y QR.' },
      { title: 'Delegaciones', url: '/admin/delegaciones', icon: QrCode, tourId: 'delegaciones', tooltip: 'Gestiona las delegaciones de voto entre propietarios.' },
    ],
  },
  {
    label: 'Monitoreo',
    items: [
      { title: 'Soporte', url: '/admin/soporte', icon: TicketCheck, tourId: 'soporte', tooltip: 'Tickets de soporte generados por los participantes.' },
      { title: 'Historial VERA', url: '/admin/historial', icon: MessageSquare, tourId: 'historial', tooltip: 'Conversaciones del bot VERA con participantes por WhatsApp.' },
      { title: 'Auditoría', url: '/admin/auditoria', icon: FileText, tourId: 'auditoria', tooltip: 'Trazabilidad completa de todas las acciones del sistema.' },
    ],
  },
];

const superAdminItems = [
  { title: 'Copropiedad', url: '/admin/copropiedad', icon: Building2, tooltip: 'Configura los datos maestros de tu copropiedad: nombre, NIT, dirección, logo y contacto.' },
  { title: 'Usuarios', url: '/super-admin/usuarios', icon: Settings, tooltip: 'Gestión de usuarios administradores, invitaciones y roles del sistema.' },
  { title: 'Logs', url: '/super-admin/logs', icon: ScrollText, tooltip: 'Visor de logs avanzado con filtros por acción y formato de datos JSON.' },
];

const roleLabels: Record<string, { label: string; className: string }> = {
  super_admin: { label: 'Super Admin', className: 'bg-sidebar-primary text-sidebar-primary-foreground' },
  admin: { label: 'Admin', className: 'bg-sidebar-accent text-sidebar-accent-foreground' },
  viewer: { label: 'Viewer', className: 'bg-sidebar-accent text-sidebar-accent-foreground' },
};

interface AsambleaContext {
  nombre?: string;
  ciudad?: string;
  nit?: string;
  nombre_asamblea?: string;
  fecha_asamblea?: string;
  estado_asamblea?: string;
  quorum_minimo_pct?: number;
}

export default function AdminLayout() {
  const { authUser, signOut } = useAuth();
  const { isSuperAdmin, nombre_completo } = useRole();
  const { isDemoMode } = useDemoMode();
  const navigate = useNavigate();
  const [veraContext, setVeraContext] = useState<AsambleaContext | null>(null);

  useEffect(() => {
    const fetchVeraContext = async () => {
      try {
        const { data: profile } = await supabase.rpc('get_my_profile');
        const profileData = profile as { copropiedad_id?: string } | null;
        if (!profileData?.copropiedad_id) return;
        const copropiedadId = profileData.copropiedad_id;

        const { data: cop } = await supabase
          .from('copropiedades')
          .select('nombre, ciudad, nit')
          .eq('id', copropiedadId)
          .single();

        const { data: asamblea } = await supabase
          .from('asambleas')
          .select('nombre_evento, fecha_hora_inicio, estado, quorum_minimo_pct')
          .eq('copropiedad_id', copropiedadId)
          .in('estado', ['CONVOCADA', 'EN_SESION'])
          .order('fecha_hora_inicio', { ascending: true })
          .limit(1)
          .maybeSingle();

        setVeraContext({
          nombre: cop?.nombre,
          ciudad: cop?.ciudad,
          nit: cop?.nit,
          nombre_asamblea: asamblea?.nombre_evento,
          fecha_asamblea: asamblea?.fecha_hora_inicio ?? undefined,
          estado_asamblea: asamblea?.estado ?? undefined,
          quorum_minimo_pct: asamblea?.quorum_minimo_pct ?? undefined,
        });
      } catch {
        // silently fail, Vera will work without context
      }
    };
    if (authUser) fetchVeraContext();
  }, [authUser]);

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const roleMeta = roleLabels[authUser?.role ?? ''] ?? { label: authUser?.role, className: '' };

  const renderNavItem = (item: typeof navSections[0]['items'][0]) => (
    <SidebarMenuItem key={item.title}>
      <SidebarMenuButton asChild>
        <NavLink
          to={item.url}
          className="hover:bg-sidebar-accent text-sidebar-foreground"
          activeClassName="bg-sidebar-primary text-sidebar-primary-foreground font-medium"
          data-tour={item.tourId}
        >
          <item.icon className="mr-2 h-4 w-4" />
          <span className="flex-1">{item.title}</span>
          <Tooltip>
            <TooltipTrigger asChild>
              <HelpCircle className="h-3.5 w-3.5 opacity-50 hover:opacity-100 transition-opacity" />
            </TooltipTrigger>
            <TooltipContent side="right" className="max-w-[240px] text-xs">
              {item.tooltip}
            </TooltipContent>
          </Tooltip>
        </NavLink>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <Sidebar>
          <SidebarHeader className="border-b border-sidebar-border p-4" data-tour="workflow">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sidebar-primary">
                <Building2 className="h-5 w-5 text-sidebar-primary-foreground" />
              </div>
              <div>
                <span className="text-base font-bold text-sidebar-foreground">Asamblea360</span>
                <p className="text-[10px] font-medium uppercase tracking-wider text-sidebar-foreground/50">S360T</p>
              </div>
            </div>
          </SidebarHeader>
          <SidebarContent>
            {navSections.map((section) => (
              <SidebarGroup key={section.label}>
                <SidebarGroupLabel className="text-[10px] font-semibold uppercase tracking-widest text-sidebar-foreground/40">
                  {section.label}
                </SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {section.items.map(renderNavItem)}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            ))}

            {isSuperAdmin && (
              <SidebarGroup>
                <SidebarGroupLabel className="text-[10px] font-semibold uppercase tracking-widest text-sidebar-foreground/40">
                  Sistema
                </SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {superAdminItems.map(renderNavItem)}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            )}
          </SidebarContent>
          <div className="mt-auto border-t border-sidebar-border p-4">
            <div className="mb-2 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-sidebar-primary text-sm font-bold text-sidebar-primary-foreground">
                {(nombre_completo || authUser?.user.email || '?')[0].toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-sidebar-foreground">{nombre_completo || authUser?.user.email}</p>
                {authUser?.user.email && nombre_completo && (
                  <p className="truncate text-xs text-sidebar-foreground/50">{authUser.user.email}</p>
                )}
              </div>
            </div>
            <Badge className={`mb-3 ${roleMeta.className}`}>
              {roleMeta.label}
            </Badge>
            <Button variant="ghost" size="sm" className="w-full justify-start text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent" onClick={handleSignOut}>
              <LogOut className="mr-2 h-4 w-4" />
              Cerrar Sesión
            </Button>
          </div>
        </Sidebar>
        <SidebarInset>
          <header className="flex h-14 items-center gap-2 border-b px-4">
            <SidebarTrigger />
          </header>
          {isDemoMode && (
            <div className="flex items-center gap-2 bg-amber-50 border-b border-amber-200 px-4 py-2 text-amber-800 text-sm">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                <strong>Modo Demo Activo</strong> — Los cambios que realices (editar, mover, abrir/cerrar votaciones) no se guardan al servidor. Al recargar, los datos se restauran automáticamente.
              </span>
            </div>
          )}
          <div className="flex-1 p-6">
            <Outlet />
          </div>
        </SidebarInset>
      </div>
      <VeraChatBubble copropiedadContext={veraContext} />
      <DemoTour isDemoMode={isDemoMode} />
    </SidebarProvider>
  );
}
