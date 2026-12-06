/**
 * Site-wide configuration. URLs and feature flags are read from build-time env vars.
 * Nothing here contacts a third party.
 */
export const SITE = {
  name: 'AXIES',
  tagline: 'PLAY. MEASURE. MASTER.',
  url: (import.meta.env.VITE_SITE_URL ?? 'https://axies.example').replace(/\/+$/, ''),
  env: import.meta.env.VITE_SITE_ENV ?? 'development',
  adsEnabled: import.meta.env.VITE_ADS_ENABLED === 'true',
  repoUrl: 'https://github.com/AxsisAxsis0807/Axies',
} as const;

export const isProductionSite = SITE.env === 'production';
