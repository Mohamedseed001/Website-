import type {
  ProjectCategory,
  ProjectMetadataInput,
  ProjectScreenshot,
  TechId,
} from '../types/portfolio';

export interface ParsedReadmeInfo {
  title: string;
  summary: string;
  description: string;
  installCommand: string;
  apiSnippet: string;
  architectureNotes: string[];
  engineeringChallenges: string[];
  implementedSolutions: string[];
  requirements: string[];
  liveUrl?: string;
}

const AI_TOOL_PHRASE_PATTERNS: RegExp[] = [
  /\b(?:built|generated|written|created|powered|assisted|authored|developed)\s+(?:with|using|by|via)\s+(?:ai|chatgpt|openai|gpt-?\d*(?:\.\d+)?|claude|anthropic|gemini|copilot|github\s+copilot|cursor|windsurf|llm|llms)\b[^.،؛\n]*/gi,
  /\b(?:chatgpt|openai|gpt-?\d*(?:\.\d+)?|claude|anthropic|gemini|github\s+copilot|copilot|cursor|windsurf|llm|llms|artificial\s+intelligence|ai-powered|ai-assisted|ai-generated|ai\s+tools?)\b/gi,
  /(?:بمساعدة|باستخدام|عبر|مبني\s+بـ?|توليد\s+بـ?)\s*(?:أدوات\s+)?(?:الذكاء\s+الاصطناعي|ذكاء\s+اصطناعي|شات\s+جي\s+بي\s+تي|جيميني|كلود|كوبايلوت)[^.،؛\n]*/gi,
  /(?:أدوات\s+)?(?:الذكاء\s+الاصطناعي|ذكاء\s+اصطناعي)/gi,
];

export function stripAiToolMentions(text: string): string {
  let cleaned = text;
  for (const pattern of AI_TOOL_PHRASE_PATTERNS) {
    cleaned = cleaned.replace(pattern, '');
  }
  return cleaned
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([،.؛:])/g, '$1')
    .replace(/^[\s،.؛:\-]+|[\s،؛\-]+$/g, '')
    .trim();
}

function containsAiMentionOnly(text: string): boolean {
  const cleaned = stripAiToolMentions(text);
  return cleaned.length < 6;
}

function stripMarkdownFormatting(text: string): string {
  return text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .trim();
}

function extractSections(markdown: string): Map<string, string> {
  const sections = new Map<string, string>();
  const lines = markdown.split(/\r?\n/);
  let currentHeading = '__intro__';
  let buffer: string[] = [];

  for (const line of lines) {
    const headingMatch = line.match(/^##+\s+(.+?)\s*$/);
    if (headingMatch) {
      sections.set(currentHeading, buffer.join('\n').trim());
      currentHeading = headingMatch[1].toLowerCase().trim();
      buffer = [];
    } else {
      buffer.push(line);
    }
  }
  sections.set(currentHeading, buffer.join('\n').trim());
  return sections;
}

function findSectionByKeywords(sections: Map<string, string>, keywords: string[]): string {
  for (const [heading, body] of sections.entries()) {
    if (keywords.some((kw) => heading.includes(kw))) {
      return body;
    }
  }
  return '';
}

function extractFirstCodeBlock(markdown: string): string {
  const match = markdown.match(/```[a-zA-Z0-9_-]*\r?\n([\s\S]*?)```/);
  return match ? match[1].trim() : '';
}

function extractBulletList(markdown: string): string[] {
  return markdown
    .split(/\r?\n/)
    .map((line) => line.match(/^\s*(?:[-*+]|\d+\.)\s+(.+)$/)?.[1])
    .filter((item): item is string => Boolean(item))
    .map((item) => stripAiToolMentions(stripMarkdownFormatting(item)))
    .filter((item) => item.length > 0 && !containsAiMentionOnly(item));
}

export function parseReadmeProjectInfo(readmeContent: string): ParsedReadmeInfo {
  const titleMatch = readmeContent.match(/^#\s+(.+?)\s*$/m);
  const title = titleMatch
    ? stripAiToolMentions(stripMarkdownFormatting(titleMatch[1]))
    : '';

  const sections = extractSections(readmeContent);
  const introBody = (sections.get('__intro__') ?? '').replace(/^#\s+.+$/m, '').trim();

  const introParagraphs = introBody
    .split(/\r?\n\s*\r?\n/)
    .map((p) => stripAiToolMentions(stripMarkdownFormatting(p)))
    .filter((p) => p.length > 0 && !p.startsWith('```'));

  const overviewBody = findSectionByKeywords(sections, [
    'overview',
    'description',
    'about',
    'الوصف',
    'نبذة',
    'عن المشروع',
  ]);
  const overviewParagraphs = overviewBody
    .split(/\r?\n\s*\r?\n/)
    .map((p) => stripAiToolMentions(stripMarkdownFormatting(p)))
    .filter((p) => p.length > 0 && !p.startsWith('```'));

  const summary = introParagraphs[0] || overviewParagraphs[0] || '';
  const description = overviewParagraphs.join(' ') || introParagraphs.join(' ') || summary;

  const installSection = findSectionByKeywords(sections, [
    'install',
    'setup',
    'getting started',
    'التثبيت',
    'التشغيل',
  ]);
  const usageSection = findSectionByKeywords(sections, [
    'usage',
    'example',
    'quickstart',
    'الاستخدام',
    'طريقة الاستخدام',
  ]);

  const installBlock = extractFirstCodeBlock(installSection);
  const installCommand = installBlock
    ? installBlock.split(/\r?\n/).find((l) => l.trim() && !l.trim().startsWith('#'))?.trim() ??
      installBlock
    : '';

  const apiSnippet = extractFirstCodeBlock(usageSection) || extractFirstCodeBlock(readmeContent);

  const architectureSection = findSectionByKeywords(sections, [
    'architecture',
    'system design',
    'المعمارية',
    'البنية',
    'features',
    'highlights',
    'المزايا',
  ]);
  const challengesSection = findSectionByKeywords(sections, [
    'challenge',
    'problem',
    'bottleneck',
    'التحديات',
    'المشاكل',
  ]);
  const solutionsSection = findSectionByKeywords(sections, [
    'solution',
    'implementation',
    'decision',
    'الحلول',
    'التنفيذ',
  ]);
  const requirementsSection = findSectionByKeywords(sections, [
    'requirements',
    'prerequisites',
    'المتطلبات',
    'متطلبات',
  ]);

  const architectureNotes = extractBulletList(architectureSection).slice(0, 5);
  const engineeringChallenges = extractBulletList(challengesSection).slice(0, 5);
  const implementedSolutions = extractBulletList(solutionsSection).slice(0, 5);
  const requirements = extractBulletList(requirementsSection).slice(0, 5);

  const liveUrlMatch = readmeContent.match(
    /(?:Live(?:\s+Demo)?|Demo|Preview|المعاينة(?:\s+المباشرة)?)\s*[:\-]?\s*(?:\[[^\]]*\]\()?(https?:\/\/[^\s)]+)/i
  );

  return {
    title,
    summary,
    description,
    installCommand,
    apiSnippet,
    architectureNotes,
    engineeringChallenges,
    implementedSolutions,
    requirements,
    liveUrl: liveUrlMatch?.[1],
  };
}

export function detectStackAndCategory(options: {
  readmeText: string;
  packageJson?: Record<string, unknown>;
  pubspecYaml?: string;
  hasDockerfile?: boolean;
}): {
  category: Exclude<ProjectCategory, 'all'>;
  techStack: TechId[];
} {
  const stack = new Set<TechId>();
  const lowerReadme = options.readmeText.toLowerCase();
  const lowerPubspec = (options.pubspecYaml ?? '').toLowerCase();

  const pkgDeps: Record<string, unknown> = {
    ...((options.packageJson?.dependencies as Record<string, unknown>) ?? {}),
    ...((options.packageJson?.devDependencies as Record<string, unknown>) ?? {}),
  };
  const depKeys = Object.keys(pkgDeps).map((k) => k.toLowerCase());

  if (lowerPubspec.includes('flutter') || lowerReadme.includes('flutter')) {
    stack.add('flutter');
    stack.add('dart');
  }
  if (depKeys.includes('react') || lowerReadme.includes('react')) stack.add('react');
  if (depKeys.includes('next') || lowerReadme.includes('next.js')) stack.add('nextjs');
  if (depKeys.includes('typescript') || lowerReadme.includes('typescript')) stack.add('typescript');
  if (depKeys.includes('express') || depKeys.includes('fastify') || lowerReadme.includes('node.js')) {
    stack.add('nodejs');
  }
  if (depKeys.includes('pg') || depKeys.includes('postgres') || lowerReadme.includes('postgresql')) {
    stack.add('postgresql');
  }
  if (depKeys.includes('sqlite3') || depKeys.includes('better-sqlite3') || lowerReadme.includes('sqlite')) {
    stack.add('sqlite');
  }
  if (depKeys.includes('tailwindcss') || lowerReadme.includes('tailwind')) stack.add('tailwind');
  if (depKeys.includes('vite') || lowerReadme.includes('vite')) stack.add('vite');
  if (options.hasDockerfile || lowerReadme.includes('docker')) stack.add('docker');

  let category: Exclude<ProjectCategory, 'all'> = 'fullstack';
  if (stack.has('flutter')) {
    category = stack.has('nodejs') || stack.has('postgresql') ? 'fullstack' : 'flutter';
  } else if (stack.has('react') && !stack.has('nodejs') && !stack.has('postgresql')) {
    category = 'web';
  } else if (options.packageJson && 'bin' in options.packageJson) {
    category = 'cli';
  }

  return {
    category,
    techStack: Array.from(stack),
  };
}

function buildFallbackEngineeringFocus(
  category: Exclude<ProjectCategory, 'all'>,
  techStack: TechId[]
): {
  architectureNotes: string[];
  engineeringChallenges: string[];
  implementedSolutions: string[];
} {
  const stackLabel = techStack.length > 0 ? techStack.join(' + ') : category;
  if (category === 'flutter') {
    return {
      architectureNotes: [
        `تقسيم المشروع إلى طبقات معمارية مستقلة (Data / Domain / Presentation) بالاعتماد على ${stackLabel}.`,
        'عزل إدارة الحالة واستدعاءات الشبكة لضمان قابلية الاختبار وسهولة الصيانة.',
      ],
      engineeringChallenges: [
        'ضمان ثبات معدل الإطارات (60/120 FPS) أثناء تمرير القوائم الكثيفة وتعدد حالات الواجهة.',
        'توحيد معالجة الأخطاء وانقطاع الشبكة عبر منصتي iOS و Android.',
      ],
      implementedSolutions: [
        'تطبيق التحميل الكسول (Lazy Rendering) وفصل مكونات الواجهة المتكررة لتقليل إعادة الرسم.',
        'بناء طبقة Repository موحدة مع تخزين محلي مؤقت والتحقق من نماذج البيانات.',
      ],
    };
  }

  return {
    architectureNotes: [
      `هيكلة معمارية متعددة الطبقات تفصل منطق الأعمال عن واجهة العرض والبيانات باستخدام ${stackLabel}.`,
      'توحيد عقود البيانات والتحقق الصارم من المدخلات قبل تمريرها لطبقة التخزين.',
    ],
    engineeringChallenges: [
      'تقليل زمن الاستجابة تحت الحمل المتزامن ومنع تضارب الحالات بين العميل والخادم.',
      'ضمان اتساق البيانات وسلامة العمليات الحرجة عند توسع النظام.',
    ],
    implementedSolutions: [
      'تنفيذ فهرسة واستعلامات محسنة مع طبقة تحقق (Validation) ومعالجة أخطاء مركزية.',
      'اعتماد تقسيم الوحدات (Modular Boundaries) واختبارات منطق الأعمال المستقلة.',
    ],
  };
}

export function buildAutomatedProjectMetadata(input: {
  id: string;
  readmeContent: string;
  packageJson?: Record<string, unknown>;
  pubspecYaml?: string;
  hasDockerfile?: boolean;
  existingMetadata?: Partial<ProjectMetadataInput>;
  capturedScreenshots?: ProjectScreenshot[];
  giscusConfig?: {
    repo?: string;
    repoId?: string;
    category?: string;
    categoryId?: string;
  };
}): ProjectMetadataInput {
  const parsed = parseReadmeProjectInfo(input.readmeContent);
  const detected = detectStackAndCategory({
    readmeText: input.readmeContent,
    packageJson: input.packageJson,
    pubspecYaml: input.pubspecYaml,
    hasDockerfile: input.hasDockerfile,
  });

  const existing = input.existingMetadata ?? {};
  const pkgHomepage =
    typeof input.packageJson?.homepage === 'string' ? input.packageJson.homepage : undefined;
  const pkgVersion =
    typeof input.packageJson?.version === 'string' ? `v${input.packageJson.version}` : undefined;

  const liveUrl = existing.liveUrl || parsed.liveUrl || pkgHomepage;

  const defaultInstall =
    parsed.installCommand ||
    (detected.category === 'flutter'
      ? 'flutter pub get && flutter run'
      : 'npm install && npm run dev');

  const fallbackFocus = buildFallbackEngineeringFocus(detected.category, detected.techStack);

  const sanitizeList = (items?: string[]): string[] =>
    (items ?? []).map(stripAiToolMentions).filter((item) => item.length > 0);

  const architectureNotes =
    sanitizeList(existing.architectureNotes).length > 0
      ? sanitizeList(existing.architectureNotes)
      : parsed.architectureNotes.length > 0
        ? parsed.architectureNotes
        : fallbackFocus.architectureNotes;

  const engineeringChallenges =
    sanitizeList(existing.engineeringChallenges).length > 0
      ? sanitizeList(existing.engineeringChallenges)
      : parsed.engineeringChallenges.length > 0
        ? parsed.engineeringChallenges
        : fallbackFocus.engineeringChallenges;

  const implementedSolutions =
    sanitizeList(existing.implementedSolutions).length > 0
      ? sanitizeList(existing.implementedSolutions)
      : parsed.implementedSolutions.length > 0
        ? parsed.implementedSolutions
        : fallbackFocus.implementedSolutions;

  const screenshots =
    input.capturedScreenshots && input.capturedScreenshots.length > 0
      ? input.capturedScreenshots
      : existing.screenshots ?? [
          {
            id: `${input.id}-auto-shot`,
            title: 'ملخص البنية والتشغيل',
            caption: 'لقطة توثيقية مستخرجة تلقائياً من ملفات البنية والمستودع.',
            variant: 'terminal',
            lines: [
              `$ ${defaultInstall}`,
              `✔ Parsed README.md & project manifest (${detected.techStack.join(', ') || 'auto'})`,
              liveUrl ? `✔ Live Preview ready: ${liveUrl}` : '✔ Architecture, Challenges & Solutions indexed',
            ],
            metrics: [
              { label: 'التقنيات', value: String(detected.techStack.length || 1) },
              { label: 'التصنيف', value: detected.category },
              { label: 'التعليقات', value: 'مربوطة' },
            ],
          },
        ];

  const hasGiscus = Boolean(
    input.giscusConfig?.repo && input.giscusConfig?.repoId && input.giscusConfig?.categoryId
  );

  const cleanSummary = stripAiToolMentions(
    existing.summary || parsed.summary || `نظام ${parsed.title || input.id} مصمم ببنية معمارية معيارية.`
  );
  const cleanDescription = stripAiToolMentions(
    existing.description || parsed.description || cleanSummary
  );

  return {
    id: input.id,
    name: stripAiToolMentions(existing.name || parsed.title || input.id) || input.id,
    englishName: existing.englishName || input.id,
    category: existing.category || detected.category,
    status: existing.status || 'stable',
    version: existing.version || pkgVersion || 'v1.0.0',
    summary: cleanSummary,
    description: cleanDescription,
    repoUrl: existing.repoUrl || `https://github.com/mando-store/${input.id}`,
    downloadUrl: existing.downloadUrl || liveUrl || `https://github.com/mando-store/${input.id}`,
    liveUrl,
    techStack:
      existing.techStack && existing.techStack.length > 0
        ? existing.techStack
        : detected.techStack,
    installCommand: existing.installCommand || defaultInstall,
    apiSnippet:
      existing.apiSnippet ||
      parsed.apiSnippet ||
      `// ${input.id}\n// ${defaultInstall}`,
    architectureNotes,
    engineeringChallenges,
    implementedSolutions,
    requirements:
      sanitizeList(existing.requirements).length > 0
        ? sanitizeList(existing.requirements)
        : parsed.requirements,
    screenshots,
    videoDurationSec: existing.videoDurationSec ?? 24,
    videoChapters: existing.videoChapters ?? [
      {
        id: `${input.id}-ch-1`,
        title: 'البنية والتشغيل الأولي',
        timestampSec: 0,
        summary: 'تشغيل النظام والتحقق من الاعتماديات وتكامل الوحدات البرمجية.',
        command: defaultInstall,
        outputLines: [
          `[${input.id}] تم التحقق من البنية المعمارية والاعتماديات`,
          `[comments] تم ربط نقاشات المشروع تلقائياً (${input.id})`,
        ],
      },
    ],
    comments: {
      enabled: true,
      provider: existing.comments?.provider ?? (hasGiscus ? 'giscus' : 'local'),
      term: existing.comments?.term || input.id,
      repo: existing.comments?.repo || input.giscusConfig?.repo,
      repoId: existing.comments?.repoId || input.giscusConfig?.repoId,
      category: existing.comments?.category || input.giscusConfig?.category || 'General',
      categoryId: existing.comments?.categoryId || input.giscusConfig?.categoryId,
    },
    featured: existing.featured ?? false,
    publishedAt: existing.publishedAt || new Date().toISOString().slice(0, 10),
  };
}
