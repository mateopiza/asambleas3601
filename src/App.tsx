import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import RoleGuard from "@/components/guards/RoleGuard";
import OnboardingGuard from "@/components/guards/OnboardingGuard";
import AdminLayout from "@/components/AdminLayout";
import Login from "@/pages/Login";
import Asambleas from "@/pages/admin/Asambleas";
import AsambleaDetalle from "@/pages/admin/AsambleaDetalle";
import QRAcreditacion from "@/pages/admin/QRAcreditacion";
import Unidades from "@/pages/admin/Unidades";
import Auditoria from "@/pages/admin/Auditoria";
import Delegaciones from "@/pages/admin/Delegaciones";
import SoporteTickets from "@/pages/admin/SoporteTickets";
import HistorialConversaciones from "@/pages/admin/HistorialConversaciones";
import Proyeccion from "@/pages/Proyeccion";
import LandingPage from "@/pages/LandingPage";
import Unauthorized from "@/pages/Unauthorized";
import Onboarding from "@/pages/Onboarding";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<LandingPage />} />
            <Route path="/unauthorized" element={<Unauthorized />} />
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
              <Route path="unidades" element={<Unidades />} />
              <Route path="auditoria" element={<Auditoria />} />
              <Route path="delegaciones" element={<Delegaciones />} />
              <Route path="soporte" element={<SoporteTickets />} />
              <Route path="historial" element={<HistorialConversaciones />} />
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
              <Route path="usuarios" element={<div className="text-muted-foreground text-center py-20">Módulo Usuarios — Bloque C</div>} />
              <Route path="logs" element={<div className="text-muted-foreground text-center py-20">Módulo Logs — Bloque C</div>} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
