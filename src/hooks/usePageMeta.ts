import { useEffect } from 'react';
import { SITE, isProductionSite } from '@/config/site';

function setMeta(selector: string, attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(selector);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

export interface PageMeta {
  title: string;
  description?: string;
  /** Route path used for the canonical URL, e.g. `/games/reaction-time`. */
  path: string;
  noindex?: boolean;
}

/**
 * Updates title, description, canonical, OGP and robots for the current page.
 * Preview builds are noindex by default; production indexing requires VITE_SITE_ENV=production.
 */
export function usePageMeta({ title, description, path, noindex }: PageMeta) {
  useEffect(() => {
    document.title = title;
    if (description) {
      setMeta('meta[name="description"]', 'name', 'description', description);
      setMeta('meta[property="og:description"]', 'property', 'og:description', description);
    }
    setMeta('meta[property="og:title"]', 'property', 'og:title', title);
    setMeta('meta[property="og:url"]', 'property', 'og:url', `${SITE.url}${path}`);
    setMeta('meta[property="og:type"]', 'property', 'og:type', 'website');

    const canonicalHref = `${SITE.url}${path}`;
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalHref;

    const shouldIndex = isProductionSite && !noindex;
    setMeta(
      'meta[name="robots"]',
      'name',
      'robots',
      shouldIndex ? 'index,follow' : 'noindex,nofollow',
    );
  }, [title, description, path, noindex]);
}
