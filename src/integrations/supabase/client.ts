import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://plvbcfassbsjiefxteju.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBsdmJjZmFzc2JzamllZnh0ZWp1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA2MTcyNDUsImV4cCI6MjA4NjE5MzI0NX0.6xBxl80mrnzceXitiqfA1ATO2BcQ1mOBX6p-jGj4bfc';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
