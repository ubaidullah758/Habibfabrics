import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export interface RouteMeta {
  title: string;
  description: string;
  canonical?: string;
  ogTitle?: string;
  ogDescription?: string;
}

export const ROUTE_SEO_MAP: Record<string, RouteMeta> = {
  '/': {
    title: "DARZZY — Smart Tailoring Management System",
    description: "Manage customer measurements, stitching orders, karigar commission ledger, and WhatsApp slips with DARZZY. Pakistan's leading digital tailoring software for master tailors and boutiques.",
  },
  '/features': {
    title: 'DARZZY Features | Tailoring Management Software',
    description: 'Explore DARZZY features: Local 03XX mobile search, bilingual English + Urdu interface, smart measurement profiles, order tracking, WhatsApp receipts, and staff management.',
  },
  '/how-it-works': {
    title: 'How DARZZY Works | Digital Tailoring Management',
    description: 'See how DARZZY transforms paper registers (bahi khata) into a modern digital workflow for customer naap, cutting slips, orders, and delivery tracking.',
  },
  '/pricing': {
    title: 'DARZZY Pricing | Smart Tailoring Software',
    description: 'Affordable and flexible pricing plans for master tailors, boutiques, and large tailoring workshops across Pakistan. 100% free starter tier available.',
  },
  '/about': {
    title: 'About DARZZY | Smart Tailoring Management Software',
    description: 'Built for the craft and business behind every stitch. Learn about DARZZY mission to empower master tailors and boutiques with digital tools.',
  },
  '/contact': {
    title: 'Contact DARZZY | Customer Support & Inquiries',
    description: 'Get in touch with the DARZZY support team. Contact us via WhatsApp, phone, or message for help with your tailor shop setup.',
  },
  '/blog': {
    title: 'DARZZY Blog | Tailoring Industry Guides & Insights',
    description: 'Read the latest guides, tips, and blueprints on digitizing tailor shops, cutting master workflows, customer management, and fashion business in Pakistan.',
  },
  '/docs': {
    title: 'DARZZY Documentation | User Manual & Setup Guide',
    description: 'Complete user guide and documentation for DARZZY Tailoring Operating System. Quick setup, measurement logs, order workflows, and staff management.',
  },
  '/find-tailor': {
    title: 'Find Tailors Near Me in Pakistan | DARZZY Tailor Directory',
    description: 'Discover verified master tailors, boutiques, and bespoke menswear designers near you across Pakistan with live ratings and service details.',
  },
  '/find-tailors': {
    title: 'Find Tailors Near Me in Pakistan | DARZZY Tailor Directory',
    description: 'Discover verified master tailors, boutiques, and bespoke menswear designers near you across Pakistan with live ratings and service details.',
  },
  '/cities': {
    title: 'Pakistan Tailoring Directory by City (44+ Cities) | DARZZY',
    description: 'Explore tailoring culture, regional styles, and master tailor listings across 44+ cities in Punjab, Sindh, KPK, Balochistan, and Islamabad.',
  },
  '/track': {
    title: 'Track Tailoring Order Online | DARZZY',
    description: 'Track your suit stitching status online with your tailor shop and order number. Real-time updates without exposing private measurements.',
  },
  '/track-order': {
    title: 'Track Tailoring Order Online | DARZZY',
    description: 'Track your suit stitching status online with your tailor shop and order number. Real-time updates without exposing private measurements.',
  },
};

export const normalizePath = (rawPath: string): string => {
  if (!rawPath || rawPath === '') return '/';
  let clean = rawPath.split('?')[0].split('#')[0].trim();
  if (clean.length > 1 && clean.endsWith('/')) {
    clean = clean.slice(0, -1);
  }
  if (!clean.startsWith('/')) {
    clean = '/' + clean;
  }
  return clean.toLowerCase();
};

export const updatePageSEO = (path: string, customMeta?: Partial<RouteMeta>) => {
  if (typeof document === 'undefined') return;

  const normalized = normalizePath(path);
  let defaultMeta = ROUTE_SEO_MAP[normalized];

  if (!defaultMeta && (normalized.startsWith('/shop/') || normalized.startsWith('/tailor/'))) {
    const rawName = normalized.replace(/^\/(shop|tailor)\//, '').replace(/-/g, ' ');
    const formattedName = rawName ? rawName.replace(/\b\w/g, c => c.toUpperCase()) : 'Digital Shop';
    defaultMeta = {
      title: `${formattedName} — Digital Shop & Order Tracking | DARZZY`,
      description: `View profile and track tailoring order status with ${formattedName} on DARZZY Smart Tailoring Platform.`,
    };
  }

  const meta = customMeta || defaultMeta || {
    title: 'HABIB FABRICS & TAILORING SHOP — Gents Specialist',
    description: 'Bespoke gents tailoring, customer measurements, orders, and fabric POS management — Naseerabad, Rawalpindi.',
  };

  // 1. Title
  document.title = meta.title || 'HABIB FABRICS & TAILORING SHOP — Gents Specialist';

  // 2. Meta description
  let descTag = document.querySelector('meta[name="description"]') as HTMLMetaElement | null;
  if (!descTag) {
    descTag = document.createElement('meta');
    descTag.name = 'description';
    document.head.appendChild(descTag);
  }
  descTag.content = meta.description || '';

  // 3. Canonical URL
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const canonicalUrl = meta.canonical || `${origin}${normalized === '/' ? '' : normalized}`;
  let canonicalTag = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!canonicalTag) {
    canonicalTag = document.createElement('link');
    canonicalTag.rel = 'canonical';
    document.head.appendChild(canonicalTag);
  }
  canonicalTag.href = canonicalUrl;

  // 4. OpenGraph tags
  const ogTitle = meta.ogTitle || meta.title || 'DARZZY';
  const ogDesc = meta.ogDescription || meta.description || '';

  const setOgMeta = (property: string, content: string) => {
    let el = document.querySelector(`meta[property="${property}"]`) as HTMLMetaElement | null;
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute('property', property);
      document.head.appendChild(el);
    }
    el.content = content;
  };

  const setTwitterMeta = (name: string, content: string) => {
    let el = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute('name', name);
      document.head.appendChild(el);
    }
    el.content = content;
  };

  setOgMeta('og:title', ogTitle);
  setOgMeta('og:description', ogDesc);
  setOgMeta('og:url', canonicalUrl);
  setTwitterMeta('twitter:title', ogTitle);
  setTwitterMeta('twitter:description', ogDesc);
};

interface RouterContextValue {
  currentPath: string;
  navigate: (to: string, options?: { replace?: boolean; scrollToTop?: boolean }) => void;
}

const RouterContext = createContext<RouterContextValue>({
  currentPath: '/',
  navigate: () => {},
});

export const useRouter = () => useContext(RouterContext);

export const RouterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const getInitialPath = (): string => {
    if (typeof window === 'undefined') return '/';

    const pathname = normalizePath(window.location.pathname);
    const urlParams = new URLSearchParams(window.location.search);
    const legacyPage = urlParams.get('page') || urlParams.get('tab');
    if (legacyPage) {
      const targetPath = normalizePath(legacyPage.startsWith('/') ? legacyPage : `/${legacyPage}`);
      try {
        window.history.replaceState({}, '', targetPath);
      } catch {}
      return targetPath;
    }

    return pathname;
  };

  const [currentPath, setCurrentPath] = useState<string>(getInitialPath);

  const navigate = useCallback((to: string, options?: { replace?: boolean; scrollToTop?: boolean }) => {
    if (typeof window === 'undefined') return;

    const normalized = normalizePath(to);

    if (options?.replace) {
      window.history.replaceState({}, '', normalized);
    } else if (normalized !== normalizePath(window.location.pathname)) {
      window.history.pushState({}, '', normalized);
    }

    setCurrentPath(normalized);
    updatePageSEO(normalized);

    if (options?.scrollToTop !== false) {
      window.scrollTo(0, 0);
    }
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      const path = normalizePath(window.location.pathname);
      setCurrentPath(path);
      updatePageSEO(path);
    };

    window.addEventListener('popstate', handlePopState);
    updatePageSEO(currentPath);

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [currentPath]);

  return (
    <RouterContext.Provider value={{ currentPath, navigate }}>
      {children}
    </RouterContext.Provider>
  );
};

export interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  to: string;
  replace?: boolean;
  scrollToTop?: boolean;
}

export const Link: React.FC<LinkProps> = ({
  to,
  replace = false,
  scrollToTop = true,
  onClick,
  children,
  ...rest
}) => {
  const { navigate } = useRouter();

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (onClick) {
      onClick(e);
    }

    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.altKey ||
      e.ctrlKey ||
      e.shiftKey
    ) {
      return;
    }

    e.preventDefault();
    navigate(to, { replace, scrollToTop });
  };

  return (
    <a href={to} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
};
