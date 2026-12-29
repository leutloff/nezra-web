export interface SupabaseEnv {
  url: string;
  publishableKey: string;
}

/**
 * The Supabase settings, checked when a client is created and not at startup:
 * pages that do not use the backend must work without them.
 */
export function readSupabaseEnv(): SupabaseEnv {
  // Next.js only inlines these variables into browser code when the full
  // `process.env.NAME` is written out.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url) throw missing("NEXT_PUBLIC_SUPABASE_URL");
  if (!publishableKey) throw missing("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  // Never include the value in the message: it may be a secret key.
  if (!publishableKey.startsWith("sb_publishable_")) {
    throw new Error(
      'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must be a publishable key, which starts with "sb_publishable_". Never use a secret key here.',
    );
  }
  return { url, publishableKey };
}

function missing(name: string): Error {
  return new Error(`${name} is not set. See .env.example.`);
}
