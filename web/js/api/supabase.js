const SUPABASE_URL =
    "https://qfhenssqddotrtldtzwl.supabase.co";

const SUPABASE_KEY =
    "sb_publishable_siovNPLMHEvWDTGKOFYBuQ__aDMBC4I";

let clientPromise = null;

export async function getSupabase() {
    if (!clientPromise) {
        clientPromise = import(
            "https://esm.sh/@supabase/supabase-js@2"
        ).then(({ createClient }) => {
            return createClient(
                SUPABASE_URL,
                SUPABASE_KEY,
                {
                    auth: {
                        persistSession: true,
                        autoRefreshToken: true,
                        detectSessionInUrl: true
                    }
                }
            );
        }).catch(error => {
            clientPromise = null;
            throw error;
        });
    }

    return clientPromise;
}
