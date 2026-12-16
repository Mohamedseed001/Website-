import type { TechId } from '../types/portfolio';

const TECH_META: Record<TechId, { label: string; short: string }> = {
  flutter: { label: 'Flutter', short: 'Fl' },
  dart: { label: 'Dart', short: 'Dt' },
  react: { label: 'React', short: 'Rx' },
  nextjs: { label: 'Next.js', short: 'Nx' },
  typescript: { label: 'TypeScript', short: 'TS' },
  nodejs: { label: 'Node.js', short: 'Nd' },
  postgresql: { label: 'PostgreSQL', short: 'PG' },
  sqlite: { label: 'SQLite', short: 'DB' },
  tailwind: { label: 'Tailwind CSS', short: 'TW' },
  docker: { label: 'Docker', short: 'Dk' },
  vite: { label: 'Vite', short: 'Vt' },
  rust: { label: 'Rust', short: 'Rs' },
  wasm: { label: 'webMando', short: 'WA' },
};

export function TechIcon({ tech, showLabel = false }: { tech: TechId; showLabel?: boolean }) {
  const meta = TECH_META[tech];

  const renderGlyph = () => {
    switch (tech) {
      case 'flutter':
        return (
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M14.5 3L5 12.5l3 3L20.5 3h-6z" />
            <path d="M14.5 11.5L9.5 16.5l5 5h6l-5-5 5-5h-6z" />
          </svg>
        );
      case 'dart':
        return (
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M6 7l6-4 7 7v9H9l-5-5V7h2z" />
            <path d="M6 7l10 10" />
          </svg>
        );
      case 'nextjs':
        return (
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M9 15.5V8.5l7.5 9.5M15 8.5v4" />
          </svg>
        );
      case 'postgresql':
        return (
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <ellipse cx="12" cy="6.5" rx="6.5" ry="3" />
            <path d="M5.5 6.5v5.5c0 1.7 2.9 3 6.5 3s6.5-1.3 6.5-3V6.5" />
            <path d="M5.5 12v5.5c0 1.7 2.9 3 6.5 3s6.5-1.3 6.5-3V12" />
          </svg>
        );
      case 'docker':
        return (
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M3 13h18c-.5 4-3.5 6.5-8.5 6.5-5.5 0-9-2.5-9.5-6.5z" />
            <path d="M7 10h3v3H7zM10.5 10h3v3h-3zM14 10h3v3h-3zM10.5 6.5h3V10h-3z" />
          </svg>
        );
      case 'rust':
        return (
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <circle cx="12" cy="12" r="7" />
            <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1" />
            <path d="M9.5 14.5V9.5h3.2a1.8 1.8 0 0 1 0 3.6H9.5M12.3 13.1l2.2 1.9" />
          </svg>
        );
      case 'wasm':
        return (
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M4 5h5a3 3 0 0 0 6 0h5v14H4V5z" />
            <path d="M7.5 11.5l1.2 4 1.3-3 1.3 3 1.2-4M14.5 15.5l1.3-4 1.3 4M14.9 14.2h1.8" />
          </svg>
        );
      case 'typescript':
        return (
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="3" />
            <path d="M8 11h4M10 11v6M14.5 15.8c.4.4 1 .7 1.7.7.9 0 1.5-.5 1.5-1.2 0-.8-.6-1.1-1.6-1.4-.9-.3-1.4-.7-1.4-1.4 0-.8.7-1.3 1.5-1.3.7 0 1.2.2 1.5.5" />
          </svg>
        );
      case 'react':
        return (
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <circle cx="12" cy="12" r="1.6" fill="currentColor" />
            <ellipse cx="12" cy="12" rx="9" ry="3.8" />
            <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(60 12 12)" />
            <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(120 12 12)" />
          </svg>
        );
      case 'nodejs':
        return (
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M12 2.5L20 7v10l-8 4.5L4 17V7l8-4.5z" />
            <path d="M9.5 14.5v-5l5 5v-5" />
          </svg>
        );
      case 'tailwind':
        return (
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M4 10c1.3-2.7 3.2-4 5.6-4 3.4 0 3.8 2.6 5.6 3.1 1.2.3 2.3-.1 3.3-1.1-1.3 2.7-3.2 4-5.6 4-3.4 0-3.8-2.6-5.6-3.1-1.2-.3-2.3.1-3.3 1.1z" />
            <path d="M5.5 16c1.3-2.7 3.2-4 5.6-4 3.4 0 3.8 2.6 5.6 3.1 1.2.3 2.3-.1 3.3-1.1-1.3 2.7-3.2 4-5.6 4-3.4 0-3.8-2.6-5.6-3.1-1.2-.3-2.3.1-3.3 1.1z" />
          </svg>
        );
      case 'sqlite':
        return (
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <ellipse cx="12" cy="6" rx="7" ry="3" />
            <path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6" />
            <path d="M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" />
          </svg>
        );
      case 'vite':
        return (
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M13 2L4 14h7l-1 8 10-12h-7l0-8z" />
          </svg>
        );
    }
  };

  return (
    <span
      title={meta.label}
      aria-label={meta.label}
      className="inline-flex items-center gap-1.5 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors duration-150"
    >
      <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
        {renderGlyph()}
      </span>
      {showLabel && (
        <span dir="ltr" className="font-mono text-xs whitespace-nowrap">
          {meta.label}
        </span>
      )}
    </span>
  );
}
