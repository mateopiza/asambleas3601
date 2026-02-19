import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { DemoModeProvider } from "@/contexts/DemoModeContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import RoleGuard from "@/components/guards/RoleGuard";
import OnboardingGuard from "@/components/guards/OnboardingGuard";
import AdminLayout from "@/components/AdminLayout";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import Asambleas from "@/pages/admin/Asambleas";
import AsambleaDetalle from "@/pages/admin/AsambleaDetalle";
import QRAcreditacion from "@/pages/admin/QRAcreditacion";
import Votantes from "@/pages/admin/Votantes";
import Unidades from "@/pages/admin/Unidades";
import Auditoria from "@/pages/admin/Auditoria";
import Delegaciones from "@/pages/admin/Delegaciones";
import SoporteTickets from "@/pages/admin/SoporteTickets";
import HistorialConversaciones from "@/pages/admin/HistorialConversaciones";
import Convocatoria from "@/pages/admin/Convocatoria";
import CopropiedadConfig from "@/pages/admin/CopropiedadConfig";
import Proyeccion from "@/pages/Proyeccion";
import LandingPage from "@/pages/LandingPage";
import AcceptInvitation from "@/pages/AcceptInvitation";
import Unauthorized from "@/pages/Unauthorized";
import Onboarding from "@/pages/Onboarding";
import StatusPage from "@/pages/StatusPage";
import SuperAdminUsuarios from "@/pages/super-admin/Usuarios";
import SuperAdminLogs from "@/pages/super-admin/Logs";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <DemoModeProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/" element={<LandingPage />} />
            <Route path="/unauthorized" element={<Unauthorized />} />
            <Route path="/accept-invitation" element={<AcceptInvitation />} />
            <Route path="/status" element={<StatusPage />} />
            <Route path="/proyeccion/:id" element={<Proyeccion />} />
            <Route
              path="/onboarding"
              element={
                <ProtectedRoute>
                  <Onboarding />
                </ProtectedRoute>
              }
            />

            {/* Admin routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <OnboardingGuard>
                    <RoleGuard allowedRoles={['super_admin', 'admin', 'viewer']}>
                      <AdminLayout />
                    </RoleGuard>
                  </OnboardingGuard>
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="asambleas" replace />} />
              <Route path="asambleas" element={<Asambleas />} />
              <Route path="asamblea/:id" element={<AsambleaDetalle />} />
              <Route path="asamblea/:id/qr" element={<QRAcreditacion />} />
              <Route path="votantes" element={<Votantes />} />
              <Route path="unidades" element={<Unidades />} />
              <Route path="convocatoria" element={<Convocatoria />} />
              <Route path="auditoria" element={<Auditoria />} />
              <Route path="delegaciones" element={<Delegaciones />} />
              <Route path="soporte" element={<SoporteTickets />} />
              <Route path="historial" element={<HistorialConversaciones />} />
              <Route path="copropiedad" element={<CopropiedadConfig />} />
            </Route>

            {/* Super Admin routes */}
            <Route
              path="/super-admin"
              element={
                <ProtectedRoute>
                  <RoleGuard allowedRoles={['super_admin']}>
                    <AdminLayout />
                  </RoleGuard>
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="usuarios" replace />} />
              <Route path="usuarios" element={<SuperAdminUsuarios />} />
              <Route path="logs" element={<SuperAdminLogs />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
          </DemoModeProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
