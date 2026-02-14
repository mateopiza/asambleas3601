import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://lwfvdwddoksxyehzanst.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_ehtqRy47SXfD_uDNJ4MCvg_wmGEc_Ue';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
