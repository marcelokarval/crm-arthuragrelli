/** Factory canônica sem env/global singleton. Credenciais somente em memória. */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export function createAdminClientWithCredentials(
  url: string,
  serviceRoleKey: string,
): SupabaseClient {
  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
    global: { headers: { "X-Client-Info": "deskcomm-crm/admin" } },
  });
}
