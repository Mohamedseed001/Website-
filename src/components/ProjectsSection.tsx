import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileCode2,
  FlaskConical,
  Search,
  Wrench,
  X,
} from 'lucide-react';
import type { Project, ProjectCategory, ProjectStatus } from '../types/portfolio';
import { formatCompactNumber } from '../utils/portfolioEngine';
import { getCategoryLabel } from '../utils/projectMetadataLoader';
import { sanitizeHttpUrl } from '../utils/security';
import { TechIcon } from './TechIcon';

interface ProjectsSectionProps {
  allProjects: Project[];
  projects: Project[];
  selectedCategory: ProjectCategory;
  searchQuery: string;
  onSelectCategory: (cat: ProjectCategory) => void;
  onChangeSearch: (q: string) => void;
  onOpenProject: (projectId: string) => void;
}

function StatusBadge({ status, label }: { status: ProjectStatus; label: string }) {
  const config: Record<ProjectStatus, { classes: string; Icon: typeof CheckCircle2 }> = {
    stable: {
      classes: 'bg-success/15 text-emerald-700 dark:text-success border-success/30',
      Icon: CheckCircle2,
    },
    beta: {
      classes: 'bg-warning/15 text-amber-800 dark:text-warning border-warning/30',
      Icon: FlaskConical,
    },
    alpha: {
      classes: 'bg-info/15 text-sky-800 dark:text-info border-info/30',
      Icon: Wrench,
    },
  };

  const { classes, Icon } = config[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium whitespace-nowrap shrink-0 ${classes}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function ProjectsSection({
  allProjects,
  projects,
  selectedCategory,
  searchQuery,
  onSelectCategory,
  onChangeSearch,
  onOpenProject,
}: ProjectsSectionProps) {
  const categories: Array<{ id: ProjectCategory; label: string }> = [
    { id: 'all', label: 'جميع المشاريع' },
    ...Array.from(new Set(allProjects.map((p) => p.category))).map((cat) => ({
      id: cat,
      label: getCategoryLabel(cat),
    })),
  ];

  return (
    <section id="projects" aria-labelledby="projects-heading" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2
          id="projects-heading"
          className="font-headline text-2xl md:text-3xl font-bold text-light-on-surface dark:text-dark-on-surface"
        >
          المشاريع المسجلة (Metadata)
        </h2>
        <p className="text-sm md:text-base text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-2xl">
          تُعرض هذه المشاريع تلقائياً انطلاقاً من ملفات الـ metadata المضافة في المشروع.
        </p>
      </div>

      {/* Category Filter Bar & Search Input */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="تصنيف المشاريع"
          className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
        >
          {categories.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onSelectCategory(cat.id)}
                className={`px-3 sm:px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                  active
                    ? 'bg-light-primary dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary-container'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-80">
          <label htmlFor="project-search" className="sr-only">
            ابحث في المشاريع
          </label>
          <Search
            className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="project-search"
            type="search"
            maxLength={120}
            value={searchQuery}
            onChange={(e) => onChangeSearch(e.target.value)}
            placeholder="ابحث بالاسم أو التقنية (Flutter, React...)"
            className="w-full rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant pr-10 pl-9 py-2.5 text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/75 dark:placeholder:text-dark-on-surface-variant/75 focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onChangeSearch('')}
              aria-label="مسح البحث"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Projects Grid or Empty State */}
      {projects.length === 0 ? (
        <div className="p-10 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-center flex flex-col items-center gap-3">
          <p className="text-base font-medium text-light-on-surface dark:text-dark-on-surface">
            لا توجد مشاريع مطابقة لعبارة البحث أو التصنيف المختار.
          </p>
          <button
            type="button"
            onClick={() => {
              onSelectCategory('all');
              onChangeSearch('');
            }}
            className="px-4 py-2 rounded-full bg-light-primary dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary-container text-sm font-medium cursor-pointer"
          >
            إعادة ضبط التصفية
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5" data-testid="projects-grid">
          {projects.map((project) => (
            <article
              key={project.id}
              className="min-w-0 flex flex-col justify-between gap-5 p-5 sm:p-6 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary/60 dark:hover:border-dark-primary/60 transition-colors duration-150"
            >
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant min-w-0">
                    <span className="truncate">{project.categoryLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span dir="ltr" className="font-mono tabular-nums">
                      {project.version}
                    </span>
                  </div>
                  <StatusBadge status={project.status} label={project.statusLabel} />
                </div>

                <div className="flex flex-col gap-1.5">
                  <h3 className="font-headline text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                    <button
                      type="button"
                      onClick={() => onOpenProject(project.id)}
                      className="text-right hover:text-light-primary dark:hover:text-dark-primary transition-colors cursor-pointer"
                    >
                      {project.name}
                    </button>
                  </h3>
                  <p className="text-sm leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {project.summary}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {project.techStack.map((tech) => (
                      <TechIcon key={tech} tech={tech} />
                    ))}
                  </div>
                  {project.downloads > 0 && (
                    <span
                      dir="ltr"
                      className="font-mono tabular-nums text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap"
                    >
                      {formatCompactNumber(project.downloads)} DL
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenProject(project.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface text-xs font-medium whitespace-nowrap shrink-0 hover:bg-light-primary dark:hover:bg-dark-primary-container hover:text-light-on-primary dark:hover:text-dark-on-primary-container transition-colors duration-150 cursor-pointer"
                  >
                    <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>التفاصيل والتوثيق</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <a
                      href={sanitizeHttpUrl(project.repoUrl, { fallback: 'https://github.com/mando-store' })}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`مستودع ${project.name}`}
                      title="المستودع على GitHub"
                      className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface border border-light-outline-variant/60 dark:border-dark-outline-variant/60 transition-colors"
                    >
                      <ExternalLink className="w-4 h-4" aria-hidden="true" />
                    </a>
                    <a
                      href={sanitizeHttpUrl(project.downloadUrl, { fallback: 'https://github.com/mando-store' })}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`تحميل ${project.name}`}
                      title="رابط المشروع أو التحميل"
                      className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary border border-light-outline-variant/60 dark:border-dark-outline-variant/60 transition-colors"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
