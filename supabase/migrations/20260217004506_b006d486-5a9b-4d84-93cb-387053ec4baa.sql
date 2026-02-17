
-- Fix: Enable RLS on invitations and add proper policies
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;

-- Super admin can manage invitations
CREATE POLICY "invitations_select_super_admin" ON public.invitations FOR SELECT TO authenticated
    USING (public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "invitations_insert_super_admin" ON public.invitations FOR INSERT TO authenticated
    WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "invitations_update_super_admin" ON public.invitations FOR UPDATE TO authenticated
    USING (public.has_role(auth.uid(), 'super_admin'));

-- Fix: set search_path on set_updated_at function
CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS TRIGGER LANGUAGE plpgsql
SET search_path = public AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END; $$;
