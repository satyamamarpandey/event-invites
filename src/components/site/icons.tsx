import type { ReactNode } from "react";

const PATHS: Record<string, ReactNode> = {
  drive: <><path d="M9 3h6l6 10.500-3 5.500H6l-3-5.500z" /><path d="M9 3l6 10.500H3M15 3L9 13.500l3 5.500M21 13.500H9" opacity=".55" /></>,
  rsvp: <><rect x="3" y="4" width="18" height="16" rx="2.500" /><path d="M7 9h6M7 13h4M15.500 13.500l1.800 1.800 3-3.600" /></>,
  wishes: <><path d="M4 5.500h16v10.500H10l-4.500 3.500V16H4z" /><path d="M12 13.200c-2.600-1.700-3.300-3.100-2.500-4.200.700-.900 1.900-.700 2.500.200.600-.900 1.800-1.100 2.500-.200.800 1.100.100 2.500-2.500 4.200z" /></>,
  album: <><rect x="3" y="6" width="14" height="13" rx="2" /><path d="M7 6V4.500A1.500 1.500 0 018.500 3h11A1.500 1.500 0 0121 4.500v10a1.500 1.500 0 01-1.500 1.500H17" /><path d="M3 16l4-4 3.500 3.500L13 13l4 4" /><circle cx="8" cy="10" r="1.200" /></>,
  map: <><path d="M12 21s-6.500-5.600-6.500-10.500a6.500 6.500 0 0113 0C18.500 15.400 12 21 12 21z" /><circle cx="12" cy="10.500" r="2.400" /></>,
  countdown: <><circle cx="12" cy="13" r="8" /><path d="M12 8.500V13l3 2M9.500 2.500h5M12 2.500V5" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2.500" /><path d="M3 10h18M8 3v4M16 3v4M12 13v5M9.500 15.500h5" /></>,
  music: <><path d="M9 18V6l11-2.500V15" /><circle cx="6.500" cy="18" r="2.500" /><circle cx="17.500" cy="15" r="2.500" /></>,
  link: <><circle cx="9" cy="8" r="3.500" /><path d="M2.500 20c.500-3.700 3-5.500 6.500-5.500 1.300 0 2.500.300 3.500.800" /><path d="M15.500 17.500l2 2 4-4.500" /></>,
  whatsapp: <><path d="M4 20l1.300-4.200A8 8 0 1112 20a8 8 0 01-3.800-1z" /><path d="M9 8.500c-.500 2.500 2.500 6 5.500 6.200l1.200-1.300-1.800-1.200-1 .600c-.900-.400-1.700-1.300-2.100-2.200l.700-.900L10.400 8z" /></>,
  sparkle: <><path d="M12 3c.600 4.800 2.200 6.400 7 7-4.800.600-6.400 2.200-7 7-.600-4.800-2.200-6.400-7-7 4.800-.600 6.400-2.200 7-7z" /><path d="M19 16.500v4M17 18.500h4M5 3v3M3.500 4.500h3" /></>,
  book: <><path d="M12 6.500C10 5 7 4.500 3.500 5v13.500C7 18 10 18.500 12 20c2-1.500 5-2 8.500-1.500V5C17 4.500 14 5 12 6.500z" /><path d="M12 6.500V20" /></>,
  elders: <><path d="M12 20.500s-7-4.300-7-9.700A3.800 3.800 0 0112 8.300a3.800 3.800 0 017 2.500c0 5.400-7 9.700-7 9.700z" /><path d="M12 3v2.500M7.500 4.500l1 1.800M16.500 4.500l-1 1.800" /></>,
  palette: <><path d="M12 3a9 9 0 100 18c1.400 0 2-1 2-2 0-1.500-1-2-.500-3.200.400-1 1.500-1.300 3-1.300 2.500 0 4.500-1.500 4.500-4C21 6.500 17 3 12 3z" /><circle cx="7.500" cy="11.500" r="1" /><circle cx="10.500" cy="7.500" r="1" /><circle cx="15" cy="7.500" r="1" /></>,
  lock: <><rect x="5" y="10.500" width="14" height="10" rx="2.500" /><path d="M8 10.500V8a4 4 0 018 0v2.500M12 14.500v2.500" /></>,
  share: <><circle cx="6" cy="12" r="2.500" /><circle cx="18" cy="6" r="2.500" /><circle cx="18" cy="18" r="2.500" /><path d="M8.200 10.800l7.600-3.600M8.200 13.200l7.600 3.600" /></>,
  link2: <path d="M10 14a4 4 0 005.700 0l3-3a4 4 0 00-5.700-5.700l-1 1M14 10a4 4 0 00-5.700 0l-3 3a4 4 0 005.700 5.700l1-1" />,
  heart: <path d="M12 20.500s-7.500-4.600-7.500-10.200A4.200 4.200 0 0112 7.800a4.200 4.200 0 017.500 2.500c0 5.600-7.500 10.200-7.500 10.200z" />,
  search: <><circle cx="11" cy="11" r="6.500" /><path d="M16 16l4.500 4.500" /></>,
  pause: <path d="M8 5.500v13M16 5.500v13" />,
  expand: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  sliders: <path d="M4 7h9M17 7h3M4 17h3M11 17h9M13 4.500v5M7 14.500v5" />,
  sort: <path d="M7 5v14M7 19l-3-3M7 19l3-3M17 19V5M17 5l-3 3M17 5l3 3" />,
  clock: <><circle cx="12" cy="12" r="8.500" /><path d="M12 7.500V12l3 2" /></>,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  check: <path d="M5 12.500l4.500 4.500L19 7" />,
  play: <path d="M8 5.500v13l11-6.500z" />,
  replay: <><path d="M4 12a8 8 0 108-8H7" /><path d="M10 1L7 4l3 3" /></>,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  back: <path d="M19 12H5M11 6l-6 6 6 6" />,
  grid: <><rect x="4" y="4" width="7" height="7" rx="1.500" /><rect x="13" y="4" width="7" height="7" rx="1.500" /><rect x="4" y="13" width="7" height="7" rx="1.500" /><rect x="13" y="13" width="7" height="7" rx="1.500" /></>,
};

export type IconName = keyof typeof PATHS;

export default function Icon({ name, size = 22, className }: { name: string; size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.500" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {PATHS[name]}
    </svg>
  );
}

/** Approved Option B wax seal (public/brand/seal.png). The serif wordmark is set as text beside it. */
export function BrandMark({ size = 40 }: { size?: number }) {
  return <img src="/brand/seal.png" width={size} height={size} alt="" aria-hidden className="brand-seal" decoding="async" />;
}
