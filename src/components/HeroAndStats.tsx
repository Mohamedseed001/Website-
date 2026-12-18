import { useState } from 'react';
import { Check, Copy, ExternalLink, Layers, Mail, MessageSquare, Smartphone } from 'lucide-react';
import { PROFILE_INFO } from '../data/portfolioData';
import type { TechId } from '../types/portfolio';
import { TechIcon } from './TechIcon';

interface HeroAndStatsProps {
  metadataProjectCount: number;
  onJumpToContact: () => void;
  onJumpToProjects?: () => void;
}

const CORE_STACK: TechId[] = [
  'flutter',
  'dart',
  'react',
  'typescript',
  'nodejs',
  'postgresql',
];

export function HeroAndStats({
  metadataProjectCount,
  onJumpToContact,
  onJumpToProjects,
}: HeroAndStatsProps) {
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(PROFILE_INFO.email);
      }
    } catch {
      // Clipboard fallback silently handled via confirmation state
    }
    setCopiedEmail(true);
    window.setTimeout(() => setCopiedEmail(false), 2000);
  };

  return (
    <section aria-labelledby="hero-heading" className="flex flex-col gap-6">
      {/* Direct Personal Profile Card */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-5 sm:gap-6 lg:gap-8 items-stretch">
        <div className="min-w-0 flex flex-col justify-between gap-6 p-5 sm:p-7 md:p-8 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex flex-col gap-3 sm:gap-4">
            <p className="text-xs sm:text-sm font-medium text-light-primary dark:text-dark-secondary">
              {PROFILE_INFO.developerName} · {PROFILE_INFO.location}
            </p>
            <h1
              id="hero-heading"
              className="font-headline text-2xl sm:text-3xl md:text-4xl lg:text-[40px] lg:leading-[50px] font-bold text-light-on-surface dark:text-dark-on-surface text-balance"
            >
              {PROFILE_INFO.tagline}
            </h1>
            <p className="text-sm sm:text-base leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-2xl text-pretty">
              {PROFILE_INFO.bio}
            </p>
          </div>

          {/* Two Core Specialization Columns inside Profile Card */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="p-4 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col gap-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                <Smartphone className="w-4 h-4 text-light-primary dark:text-dark-secondary shrink-0" aria-hidden="true" />
                <span>تطوير الجوال (Flutter)</span>
              </div>
              <p className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                بناء تطبيقات iOS و Android بواجهات سريعة، إدارة حالة نظيفة، وتكامل سلس مع الخدمات السحابية.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col gap-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                <Layers className="w-4 h-4 text-light-primary dark:text-dark-secondary shrink-0" aria-hidden="true" />
                <span>تطوير الويب المتكامل (Full-Stack)</span>
              </div>
              <p className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                تطوير واجهات React و TypeScript وخوادم Node.js وواجهات API مع قواعد بيانات PostgreSQL و SQLite.
              </p>
            </div>
          </div>

          {/* Direct Contact & Quick Actions */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onJumpToContact}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-light-primary dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary-container text-sm font-medium whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity duration-150 cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" aria-hidden="true" />
              <span>تواصل معي</span>
            </button>

            <button
              type="button"
              onClick={handleCopyEmail}
              aria-label="نسخ البريد الإلكتروني للتواصل"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant text-sm font-medium whitespace-nowrap shrink-0 hover:border-light-primary dark:hover:border-dark-primary transition-colors duration-150 cursor-pointer"
            >
              {copiedEmail ? (
                <>
                  <Check className="w-4 h-4 text-success" aria-hidden="true" />
                  <span>تم نسخ البريد</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-light-primary dark:text-dark-secondary" aria-hidden="true" />
                  <span dir="ltr" className="font-mono text-xs">
                    {PROFILE_INFO.email}
                  </span>
                </>
              )}
            </button>

            {metadataProjectCount > 0 && onJumpToProjects && (
              <button
                type="button"
                onClick={onJumpToProjects}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface text-xs font-medium whitespace-nowrap shrink-0 hover:text-light-primary dark:hover:text-dark-primary cursor-pointer"
              >
                <span>المشاريع المضافة ({metadataProjectCount})</span>
              </button>
            )}

            <a
              href={PROFILE_INFO.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center sm:justify-start gap-1.5 px-3 py-2 text-sm font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary whitespace-nowrap shrink-0 transition-colors duration-150"
            >
              <span dir="ltr" className="font-mono text-xs">
                github.com/mando-store
              </span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Right Architectural Profile Snapshot */}
        <div className="min-w-0 flex flex-col justify-between gap-4 p-5 sm:p-6 rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex items-center justify-between border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-3">
            <span className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
              البطاقة التقنية السريعة
            </span>
            <span dir="ltr" className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              mando.store
            </span>
          </div>

          <div
            dir="ltr"
            className="flex-1 rounded-xl bg-light-surface-container dark:bg-dark-surface-container p-4 font-mono text-xs leading-6 text-light-on-surface dark:text-dark-on-surface overflow-x-auto"
          >
            <div className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
              $ whoami --profile
            </div>
            <div className="mt-2">
              <span className="text-light-primary dark:text-dark-primary">role:</span> Full-Stack &amp; Flutter Developer
            </div>
            <div>
              <span className="text-light-primary dark:text-dark-primary">mobile:</span> Flutter · Dart · iOS / Android
            </div>
            <div>
              <span className="text-light-primary dark:text-dark-primary">frontend:</span> React · TypeScript · Tailwind
            </div>
            <div>
              <span className="text-light-primary dark:text-dark-primary">backend:</span> Node.js · Express · PostgreSQL
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-light-primary dark:text-dark-primary">email:</span>
              <span>{PROFILE_INFO.email}</span>
            </div>
          </div>

          {/* Core Stack Icons */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
            <div className="flex flex-wrap items-center gap-1.5">
              {CORE_STACK.map((tech) => (
                <TechIcon key={tech} tech={tech} />
              ))}
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <Mail className="w-3.5 h-3.5 text-light-primary dark:text-dark-secondary shrink-0" aria-hidden="true" />
              <span>مفتوح للتعاون والعمل</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
