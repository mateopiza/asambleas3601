import { Navigate } from 'react-router-dom';
import { useRole } from '@/hooks/useRole';
import { Loader2 } from 'lucide-react';

interface OnboardingGuardProps {
  children: React.ReactNode;
}

export default function OnboardingGuard({ children }: OnboardingGuardProps) {
  const { isSuperAdmin, onboarding_completado, loading } = useRole();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Super admin never needs onboarding
  if (isSuperAdmin) return <>{children}</>;

  if (!onboarding_completado) return <Navigate to="/onboarding" replace />;

  return <>{children}</>;
}
