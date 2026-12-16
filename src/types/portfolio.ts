export type ProjectCategory =
  | 'all'
  | 'flutter'
  | 'fullstack'
  | 'mobile'
  | 'web'
  | 'cli'
  | 'devtools'
  | 'wasm';

export type ProjectStatus = 'stable' | 'beta' | 'alpha';

export type TechId =
  | 'flutter'
  | 'dart'
  | 'react'
  | 'nextjs'
  | 'typescript'
  | 'nodejs'
  | 'postgresql'
  | 'sqlite'
  | 'tailwind'
  | 'docker'
  | 'vite'
  | 'rust'
  | 'wasm';

export interface ProjectScreenshot {
  id: string;
  title: string;
  caption: string;
  variant: 'terminal' | 'architecture' | 'profiler' | 'image';
  imageUrl?: string;
  viewport?: string;
  lines: string[];
  metrics: { label: string; value: string }[];
}

export interface ProjectCommentsConfig {
  enabled: boolean;
  provider: 'giscus' | 'local';
  term: string;
  repo?: string;
  repoId?: string;
  category?: string;
  categoryId?: string;
}

export interface VideoChapter {
  id: string;
  title: string;
  timestampSec: number;
  summary: string;
  command: string;
  outputLines: string[];
}

export interface Project {
  id: string;
  name: string;
  englishName: string;
  category: Exclude<ProjectCategory, 'all'>;
  categoryLabel: string;
  status: ProjectStatus;
  statusLabel: string;
  version: string;
  summary: string;
  description: string;
  downloads: number;
  stars: number;
  license: string;
  repoUrl: string;
  downloadUrl: string;
  liveUrl?: string;
  techStack: TechId[];
  installCommand: string;
  apiSnippet: string;
  architectureNotes: string[];
  engineeringChallenges?: string[];
  implementedSolutions?: string[];
  requirements: string[];
  screenshots: ProjectScreenshot[];
  videoDurationSec: number;
  videoChapters: VideoChapter[];
  comments?: ProjectCommentsConfig;
  featured?: boolean;
  publishedAt?: string;
}

export interface ProjectMetadataInput {
  id: string;
  name: string;
  englishName?: string;
  category?: Exclude<ProjectCategory, 'all'>;
  categoryLabel?: string;
  status?: ProjectStatus;
  statusLabel?: string;
  version?: string;
  summary: string;
  description?: string;
  downloads?: number;
  stars?: number;
  license?: string;
  repoUrl?: string;
  downloadUrl?: string;
  liveUrl?: string;
  techStack?: string[];
  installCommand?: string;
  apiSnippet?: string;
  architectureNotes?: string[];
  engineeringChallenges?: string[];
  implementedSolutions?: string[];
  requirements?: string[];
  screenshots?: ProjectScreenshot[];
  videoDurationSec?: number;
  videoChapters?: VideoChapter[];
  comments?: Partial<ProjectCommentsConfig>;
  featured?: boolean;
  publishedAt?: string;
}

export interface BlogArticle {
  id: string;
  title: string;
  category: string;
  date: string;
  readTimeMinutes: number;
  excerpt: string;
  content: string[];
  codeTitle: string;
  codeSnippet: string;
  relatedProjectId: string;
}

export type BenchmarkMetricKey = 'throughput' | 'latency' | 'bundleSize';

export interface BenchmarkEngineScore {
  name: string;
  isMando: boolean;
  throughput: number; // ops/sec
  latency: number; // ms (lower is better)
  bundleSize: number; // KB (lower is better)
}

export interface BenchmarkSuite {
  id: string;
  title: string;
  subtitle: string;
  environment: string;
  engines: BenchmarkEngineScore[];
}

export type ReleaseType = 'all' | 'feature' | 'performance' | 'fix';

export interface ChangelogEntry {
  id: string;
  projectId: string;
  projectName: string;
  version: string;
  date: string;
  type: Exclude<ReleaseType, 'all'>;
  typeLabel: string;
  title: string;
  changes: string[];
}

export type RoadmapStatus = 'completed' | 'in_progress' | 'planned' | 'proposed';

export interface RoadmapItem {
  id: string;
  quarter: string;
  projectName: string;
  title: string;
  description: string;
  status: RoadmapStatus;
  statusLabel: string;
  progress: number;
  votes: number;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface ArabicSearchOptions {
  normalizeAlef: boolean;
  stripDiacritics: boolean;
  normalizeTehMarbuta: boolean;
}

export interface SearchMatchSegment {
  text: string;
  isMatch: boolean;
}

export interface ArabicSearchResult {
  normalizedText: string;
  normalizedQuery: string;
  tokenCount: number;
  matchCount: number;
  uniqueTerms: number;
  reductionPercent: number;
  segments: SearchMatchSegment[];
  tokens: { word: string; count: number }[];
}

export interface ContactFormValues {
  name: string;
  email: string;
  topic: string;
  message: string;
}
