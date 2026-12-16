import type {
  Project,
  ProjectCategory,
  ProjectMetadataInput,
  ProjectStatus,
  TechId,
} from '../types/portfolio';
import { stripAiToolMentions } from './readmeAnalyzer';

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

export function normalizeProjectMetadata(raw: unknown): Project | null {
  if (!raw || typeof raw !== 'object') return null;
  const input = raw as Partial<ProjectMetadataInput>;

  const id = typeof input.id === 'string' ? input.id.trim() : '';
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const summary = typeof input.summary === 'string' ? input.summary.trim() : '';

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

  const repoUrl =
    typeof input.repoUrl === 'string' && input.repoUrl.trim()
      ? input.repoUrl.trim()
      : 'https://github.com/mando-store';

  const downloadUrl =
    typeof input.downloadUrl === 'string' && input.downloadUrl.trim()
      ? input.downloadUrl.trim()
      : typeof input.liveUrl === 'string' && input.liveUrl.trim()
        ? input.liveUrl.trim()
        : repoUrl;

  const liveUrl =
    typeof input.liveUrl === 'string' && input.liveUrl.trim() ? input.liveUrl.trim() : undefined;

  const hasGiscusIds = Boolean(
    input.comments?.repo && input.comments?.repoId && input.comments?.categoryId
  );

  return {
    id,
    name,
    englishName:
      typeof input.englishName === 'string' && input.englishName.trim()
        ? input.englishName.trim()
        : id,
    category,
    categoryLabel:
      typeof input.categoryLabel === 'string' && input.categoryLabel.trim()
        ? input.categoryLabel.trim()
        : CATEGORY_LABELS[category],
    status,
    statusLabel:
      typeof input.statusLabel === 'string' && input.statusLabel.trim()
        ? input.statusLabel.trim()
        : STATUS_LABELS[status],
    version:
      typeof input.version === 'string' && input.version.trim()
        ? input.version.trim()
        : 'v1.0.0',
    summary: stripAiToolMentions(summary) || summary,
    description:
      typeof input.description === 'string' && input.description.trim()
        ? stripAiToolMentions(input.description.trim()) || summary
        : stripAiToolMentions(summary) || summary,
    downloads: typeof input.downloads === 'number' && input.downloads >= 0 ? input.downloads : 0,
    stars: typeof input.stars === 'number' && input.stars >= 0 ? input.stars : 0,
    license:
      typeof input.license === 'string' && input.license.trim()
        ? input.license.trim()
        : 'MIT',
    repoUrl,
    downloadUrl,
    liveUrl,
    techStack,
    installCommand:
      typeof input.installCommand === 'string' && input.installCommand.trim()
        ? input.installCommand.trim()
        : `git clone ${repoUrl}`,
    apiSnippet: typeof input.apiSnippet === 'string' ? input.apiSnippet : '',
    architectureNotes: Array.isArray(input.architectureNotes)
      ? input.architectureNotes
          .filter((n): n is string => typeof n === 'string' && n.trim().length > 0)
          .map(stripAiToolMentions)
          .filter(Boolean)
      : [],
    engineeringChallenges: Array.isArray(input.engineeringChallenges)
      ? input.engineeringChallenges
          .filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
          .map(stripAiToolMentions)
          .filter(Boolean)
      : [],
    implementedSolutions: Array.isArray(input.implementedSolutions)
      ? input.implementedSolutions
          .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
          .map(stripAiToolMentions)
          .filter(Boolean)
      : [],
    requirements: Array.isArray(input.requirements)
      ? input.requirements
          .filter((r): r is string => typeof r === 'string' && r.trim().length > 0)
          .map(stripAiToolMentions)
          .filter(Boolean)
      : [],
    screenshots: Array.isArray(input.screenshots) ? input.screenshots : [],
    videoDurationSec:
      typeof input.videoDurationSec === 'number' && input.videoDurationSec > 0
        ? input.videoDurationSec
        : 24,
    videoChapters: Array.isArray(input.videoChapters) ? input.videoChapters : [],
    comments: {
      enabled: input.comments?.enabled ?? true,
      provider: input.comments?.provider ?? (hasGiscusIds ? 'giscus' : 'local'),
      term: input.comments?.term?.trim() || id,
      repo: input.comments?.repo,
      repoId: input.comments?.repoId,
      category: input.comments?.category,
      categoryId: input.comments?.categoryId,
    },
    featured: Boolean(input.featured),
    publishedAt: typeof input.publishedAt === 'string' ? input.publishedAt : undefined,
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
