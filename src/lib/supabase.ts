
import { createClient } from '@supabase/supabase-js';

// Pojedyncza instancja Supabase dla całej aplikacji
export const supabase = createClient(
  import.meta.env.VITE_PUBLIC_SUPABASE_URL!,
  import.meta.env.VITE_PUBLIC_SUPABASE_ANON_KEY!
);
