import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  process.env.EXPO_PUBLIC_SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  "https://ttywglxlxljxxnjybljk.supabase.co";

const supabaseAnonKey =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  "sb_publishable_L5eGOxqWavFrf2iPg90tyQ_let7dhPB";

/**
 * Creates an authenticated Supabase client using Clerk's JWT getToken function.
 * This client intercepts requests and dynamically injects the Clerk session token
 * into headers, enabling Row Level Security (RLS) policies to work seamlessly.
 */
export const createSupabaseClient = (
  getToken: (options?: { template?: string; skipCache?: boolean }) => Promise<string | null>
) => {
  return createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      fetch: async (url, options = {}) => {
        let token = null;
        try {
          // Attempt to get token via 'supabase' JWT template in Clerk
          token = await getToken({ template: "supabase" });
        } catch (e) {
          // Do NOT fall back to standard session token, as it will cause PGRST301 (cryptographic verification fail)
          // on Supabase unless the user has manually set up Clerk verification on their Supabase dashboard.
        }

        const headers = new Headers(options.headers || {});
        if (token) {
          headers.set("Authorization", `Bearer ${token}`);
        }

        options.headers = headers;
        return fetch(url, options);
      },
    },
  });
};

/**
 * Standard unauthenticated/anonymous client.
 * Useful for public data queries when user is not logged in.
 */
export const supabaseAnon = createClient(supabaseUrl, supabaseAnonKey);
