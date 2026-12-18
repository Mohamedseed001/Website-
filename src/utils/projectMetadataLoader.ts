import type {
  Project,
  ProjectCategory,
  ProjectMetadataInput,
  ProjectScreenshot,
  ProjectStatus,
  TechId,
} from '../types/portfolio';
import { stripAiToolMentions } from './readmeAnalyzer';
import {
  isValidGiscusRepo,
  sanitizeAssetOrHttpsUrl,
  sanitizeHttpUrl,
  sanitizePlainText,
} from './security';

const CATEGORY_LABELS: Record<Exclude<ProjectCategory, 'all'>, string> = {
  flutter: 'تطبيقات Flutter',
  fullstack: 'Full-Stack',
  mobile: 'تطبيقات الجوال',
  web: 'تطبيقات الويب',
  cli: 'أدوات CLI',
  devtools: 'أدوات المطورين',
  wasm: 'webMando',
};

const STATUS_LABELS: Record<ProjectStatus, string> = {
  stable: 'مستقر',
  beta: 'تجريبي',
  alpha: 'قيد التطوير',
};

const VALID_CATEGORIES = new Set<Exclude<ProjectCategory, 'all'>>([
  'flutter',
  'fullstack',
  'mobile',
  'web',
  'cli',
  'devtools',
  'wasm',
]);

const VALID_STATUSES = new Set<ProjectStatus>(['stable', 'beta', 'alpha']);

const VALID_TECHS = new Set<TechId>([
  'flutter',
  'dart',
  'react',
  'nextjs',
  'typescript',
  'nodejs',
  'postgresql',
  'sqlite',
  'tailwind',
  'docker',
  'vite',
  'rust',
  'wasm',
]);

export function getCategoryLabel(category: Exclude<ProjectCategory, 'all'>): string {
  return CATEGORY_LABELS[category] ?? 'مشروع برمجي';
}

function sanitizeTextField(raw: unknown, maxLength = 500): string {
  return sanitizePlainText(stripAiToolMentions(sanitizePlainText(raw, maxLength)), maxLength);
}

function sanitizeScreenshot(raw: unknown): ProjectScreenshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Partial<ProjectScreenshot>;
  const id = sanitizePlainText(s.id, 64);
  const title = sanitizePlainText(s.title, 120);
  if (!id || !title) return null;

  const validVariants = new Set(['terminal', 'architecture', 'profiler', 'image']);
  const variant =
    typeof s.variant === 'string' && validVariants.has(s.variant)
      ? (s.variant as ProjectScreenshot['variant'])
      : 'terminal';

  return {
    id,
    title,
    caption: sanitizePlainText(s.caption, 240),
    variant,
    imageUrl: sanitizeAssetOrHttpsUrl(s.imageUrl),
    viewport: typeof s.viewport === 'string' ? sanitizePlainText(s.viewport, 32) : undefined,
    lines: Array.isArray(s.lines)
      ? s.lines.slice(0, 20).map((l) => sanitizePlainText(l, 240)).filter(Boolean)
      : [],
    metrics: Array.isArray(s.metrics)
      ? s.metrics
          .slice(0, 6)
          .filter((m): m is { label: string; value: string } => Boolean(m && typeof m === 'object'))
          .map((m) => ({
            label: sanitizePlainText(m.label, 40),
            value: sanitizePlainText(m.value, 40),
          }))
          .filter((m) => m.label && m.value)
      : [],
  };
}

export function normalizeProjectMetadata(raw: unknown): Project | null {
  if (!raw || typeof raw !== 'object') return null;
  const input = raw as Partial<ProjectMetadataInput>;

  const rawId = sanitizePlainText(input.id, 64).replace(/[^a-zA-Z0-9_-]/g, '');
  const id = rawId;
  const name = sanitizeTextField(input.name, 120);
  const summary = sanitizeTextField(input.summary, 400);

  if (!id || !name || !summary) return null;

  const rawCategory =
    typeof input.category === 'string'
      ? (input.category.trim().toLowerCase() as Exclude<ProjectCategory, 'all'>)
      : 'fullstack';
  const category: Exclude<ProjectCategory, 'all'> = VALID_CATEGORIES.has(rawCategory)
    ? rawCategory
    : 'fullstack';

  const rawStatus =
    typeof input.status === 'string'
      ? (input.status.trim().toLowerCase() as ProjectStatus)
      : 'stable';
  const status: ProjectStatus = VALID_STATUSES.has(rawStatus) ? rawStatus : 'stable';

  const techStack: TechId[] = Array.isArray(input.techStack)
    ? input.techStack
        .map((t) => (typeof t === 'string' ? t.trim().toLowerCase() : ''))
        .filter((t): t is TechId => VALID_TECHS.has(t as TechId))
    : [];

  const repoUrl = sanitizeHttpUrl(input.repoUrl, { fallback: 'https://github.com/mando-store' })!;
  const liveUrl = sanitizeHttpUrl(input.liveUrl);
  const downloadUrl =
    sanitizeHttpUrl(input.downloadUrl) ??
    liveUrl ??
    repoUrl;

  const safeRepo = isValidGiscusRepo(input.comments?.repo) ? input.comments?.repo?.trim() : undefined;
  const safeRepoId = sanitizePlainText(input.comments?.repoId, 80) || undefined;
  const safeCategoryId = sanitizePlainText(input.comments?.categoryId, 80) || undefined;
  const hasGiscusIds = Boolean(safeRepo && safeRepoId && safeCategoryId);

  return {
    id,
    name,
    englishName: sanitizePlainText(input.englishName, 120) || id,
    category,
    categoryLabel: sanitizePlainText(input.categoryLabel, 60) || CATEGORY_LABELS[category],
    status,
    statusLabel: sanitizePlainText(input.statusLabel, 40) || STATUS_LABELS[status],
    version: sanitizePlainText(input.version, 32) || 'v1.0.0',
    summary,
    description: sanitizeTextField(input.description, 2000) || summary,
    downloads:
      typeof input.downloads === 'number' && Number.isFinite(input.downloads) && input.downloads >= 0
        ? input.downloads
        : 0,
    stars:
      typeof input.stars === 'number' && Number.isFinite(input.stars) && input.stars >= 0
        ? input.stars
        : 0,
    license: sanitizePlainText(input.license, 32) || 'MIT',
    repoUrl,
    downloadUrl,
    liveUrl,
    techStack,
    installCommand: sanitizePlainText(input.installCommand, 240) || `git clone ${repoUrl}`,
    apiSnippet: typeof input.apiSnippet === 'string' ? input.apiSnippet.slice(0, 4000) : '',
    architectureNotes: Array.isArray(input.architectureNotes)
      ? input.architectureNotes
          .map((n) => sanitizeTextField(n, 300))
          .filter(Boolean)
      : [],
    engineeringChallenges: Array.isArray(input.engineeringChallenges)
      ? input.engineeringChallenges
          .map((c) => sanitizeTextField(c, 300))
          .filter(Boolean)
      : [],
    implementedSolutions: Array.isArray(input.implementedSolutions)
      ? input.implementedSolutions
          .map((s) => sanitizeTextField(s, 300))
          .filter(Boolean)
      : [],
    requirements: Array.isArray(input.requirements)
      ? input.requirements
          .map((r) => sanitizeTextField(r, 200))
          .filter(Boolean)
      : [],
    screenshots: Array.isArray(input.screenshots)
      ? input.screenshots.map(sanitizeScreenshot).filter((s): s is ProjectScreenshot => s !== null)
      : [],
    videoDurationSec:
      typeof input.videoDurationSec === 'number' &&
      Number.isFinite(input.videoDurationSec) &&
      input.videoDurationSec > 0
        ? Math.min(input.videoDurationSec, 600)
        : 24,
    videoChapters: Array.isArray(input.videoChapters)
      ? input.videoChapters.slice(0, 12).map((ch, idx) => ({
          id: sanitizePlainText(ch?.id, 64) || `ch-${idx}`,
          title: sanitizePlainText(ch?.title, 100),
          timestampSec:
            typeof ch?.timestampSec === 'number' && ch.timestampSec >= 0 ? ch.timestampSec : 0,
          summary: sanitizePlainText(ch?.summary, 240),
          command: sanitizePlainText(ch?.command, 200),
          outputLines: Array.isArray(ch?.outputLines)
            ? ch.outputLines.slice(0, 10).map((line) => sanitizePlainText(line, 200)).filter(Boolean)
            : [],
        }))
      : [],
    comments: {
      enabled: input.comments?.enabled ?? true,
      provider: input.comments?.provider === 'giscus' && hasGiscusIds ? 'giscus' : 'local',
      term: sanitizePlainText(input.comments?.term, 64) || id,
      repo: safeRepo,
      repoId: safeRepoId,
      category: sanitizePlainText(input.comments?.category, 64) || 'General',
      categoryId: safeCategoryId,
    },
    featured: Boolean(input.featured),
    publishedAt:
      typeof input.publishedAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.publishedAt)
        ? input.publishedAt
        : undefined,
  };
}

function unwrapJsonModule(mod: unknown): unknown {
  if (mod && typeof mod === 'object' && 'default' in mod) {
    return (mod as { default: unknown }).default;
  }
  return mod;
}

export function loadProjectsFromMetadataSources(sources: {
  rootMetadata?: unknown;
  manifestMetadata?: unknown;
  globModules?: Record<string, unknown>;
}): Project[] {
  const byId = new Map<string, Project>();

  const ingestItem = (item: unknown) => {
    const project = normalizeProjectMetadata(item);
    if (project) {
      byId.set(project.id, project);
    }
  };

  const ingestCollection = (raw: unknown) => {
    const unwrapped = unwrapJsonModule(raw);
    if (!unwrapped) return;
    if (Array.isArray(unwrapped)) {
      unwrapped.forEach(ingestItem);
      return;
    }
    if (typeof unwrapped === 'object') {
      const obj = unwrapped as { projects?: unknown };
      if (Array.isArray(obj.projects)) {
        obj.projects.forEach(ingestItem);
      } else if ('id' in obj && 'name' in obj) {
        ingestItem(obj);
      }
    }
  };

  ingestCollection(sources.rootMetadata);
  ingestCollection(sources.manifestMetadata);

  if (sources.globModules) {
    for (const mod of Object.values(sources.globModules)) {
      ingestCollection(mod);
    }
  }

  return Array.from(byId.values()).sort((a, b) => {
    if (Boolean(b.featured) !== Boolean(a.featured)) {
      return b.featured ? 1 : -1;
    }
    if (a.publishedAt && b.publishedAt) {
      return b.publishedAt.localeCompare(a.publishedAt);
    }
    if (b.publishedAt) return 1;
    if (a.publishedAt) return -1;
    return 0;
  });
}

export function loadRegisteredMetadataProjects(): Project[] {
  const rootMeta = import.meta.glob('../../metadata.json', { eager: true });
  const manifestMeta = import.meta.glob('../metadata/projects.json', { eager: true });
  const perProjectMeta = import.meta.glob('../projects/*/metadata.json', { eager: true });

  return loadProjectsFromMetadataSources({
    rootMetadata: Object.values(rootMeta)[0],
    manifestMetadata: Object.values(manifestMeta)[0],
    globModules: perProjectMeta,
  });
}
