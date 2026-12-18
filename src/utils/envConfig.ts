import { sanitizeHttpUrl } from './security';

/**
 * Public client-side configuration read exclusively from VITE_-prefixed
 * non-secret environment variables. Private secrets (API keys, webhook tokens,
 * signing keys) must remain exclusively in server/CI `process.env`.
 */
export function getPublicClientConfig(): { publicSiteUrl?: string } {
  const metaEnv = (import.meta as ImportMeta & {
    env?: Record<string, string | undefined>;
  }).env;

  const rawSiteUrl = metaEnv?.VITE_PUBLIC_SITE_URL;
  return {
    publicSiteUrl: rawSiteUrl ? sanitizeHttpUrl(rawSiteUrl) : undefined,
  };
}
