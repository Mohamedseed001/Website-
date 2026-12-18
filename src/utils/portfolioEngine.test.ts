import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePortfolioStats,
  filterChangelog,
  filterProjects,
  formatCompactNumber,
  runArabicSearchDemo,
  validateContactForm,
} from './portfolioEngine';
import {
  loadProjectsFromMetadataSources,
  normalizeProjectMetadata,
} from './projectMetadataLoader';
import {
  buildAutomatedProjectMetadata,
  detectStackAndCategory,
  parseReadmeProjectInfo,
  stripAiToolMentions,
} from './readmeAnalyzer';
import {
  buildTechFilterResponse,
  filterProjectsByTech,
  queryProjectBot,
} from './projectBotEngine';
import {
  createSlidingWindowRateLimiter,
  isValidGiscusRepo,
  parseStoredComments,
  parseStoredRoadmapItems,
  sanitizeAssetOrHttpsUrl,
  sanitizeHttpUrl,
  sanitizePlainText,
} from './security';
import type { ChangelogEntry, Project } from '../types/portfolio';

const sampleProjects: Project[] = [
  {
    id: 'mando-store',
    name: 'mando store',
    englishName: 'mando-store-wasm',
    category: 'wasm',
    categoryLabel: 'webMando',
    status: 'stable',
    statusLabel: 'مستقر',
    version: 'v2.4.0',
    summary: 'محرك فهرسة وبحث عربي فوري عبر webMando.',
    description: 'تفاصيل',
    downloads: 42500,
    stars: 1480,
    license: 'MIT',
    repoUrl: 'https://github.com/mando-store/mando-store-wasm',
    downloadUrl: 'https://github.com/mando-store/mando-store-wasm/releases',
    techStack: ['rust', 'wasm', 'typescript'],
    installCommand: 'npm i mando-store-wasm',
    apiSnippet: '',
    architectureNotes: [],
    requirements: [],
    screenshots: [],
    videoDurationSec: 30,
    videoChapters: [],
  },
  {
    id: 'raseef',
    name: 'رَصيف',
    englishName: 'raseef-cli',
    category: 'cli',
    categoryLabel: 'أدوات سطر الأوامر',
    status: 'beta',
    statusLabel: 'تجريبي',
    version: 'v0.9.2',
    summary: 'مولد توثيق تقني يدعم RTL بالكامل.',
    description: 'تفاصيل',
    downloads: 18200,
    stars: 640,
    license: 'MIT',
    repoUrl: 'https://github.com/mando-store/raseef',
    downloadUrl: 'https://github.com/mando-store/raseef/releases',
    techStack: ['nodejs', 'typescript'],
    installCommand: 'npx raseef init',
    apiSnippet: '',
    architectureNotes: [],
    requirements: [],
    screenshots: [],
    videoDurationSec: 30,
    videoChapters: [],
  },
];

test('filterProjects filters by category and Arabic/English query', () => {
  assert.equal(filterProjects(sampleProjects, 'all', '').length, 2);
  assert.equal(filterProjects(sampleProjects, 'wasm', '').length, 1);
  assert.equal(filterProjects(sampleProjects, 'all', 'raseef').length, 1);
  assert.equal(filterProjects(sampleProjects, 'all', 'بحث عربي').length, 1);
  assert.equal(filterProjects(sampleProjects, 'cli', 'mando').length, 0);
});

test('computePortfolioStats sums downloads, stars, and stable projects', () => {
  const stats = computePortfolioStats(sampleProjects);
  assert.equal(stats.projectCount, 2);
  assert.equal(stats.totalDownloads, 60700);
  assert.equal(stats.totalStars, 2120);
  assert.equal(stats.stableCount, 1);
  assert.equal(formatCompactNumber(60700), '60.7K');
});

test('runArabicSearchDemo normalizes alef, diacritics, and teh marbuta accurately', () => {
  const result = runArabicSearchDemo(
    'تطوير أنظمة البحث العربية المتقدمة والبرمجة السريعة',
    'انظمه',
    { normalizeAlef: true, stripDiacritics: true, normalizeTehMarbuta: true }
  );
  assert.equal(result.matchCount, 1);
  assert.equal(result.segments.some((s) => s.isMatch && s.text === 'أنظمة'), true);

  const strictResult = runArabicSearchDemo(
    'تطوير أنظمة البحث',
    'انظمه',
    { normalizeAlef: false, stripDiacritics: false, normalizeTehMarbuta: false }
  );
  assert.equal(strictResult.matchCount, 0);
});

test('filterChangelog filters by projectId and releaseType', () => {
  const entries: ChangelogEntry[] = [
    {
      id: '1',
      projectId: 'mando-store',
      projectName: 'mando store',
      version: 'v2.4.0',
      date: '2026-11-10',
      type: 'performance',
      typeLabel: 'تحسين أداء',
      title: 'تسريع الفهرسة',
      changes: ['تحسين الذاكرة'],
    },
    {
      id: '2',
      projectId: 'raseef',
      projectName: 'رَصيف',
      version: 'v0.9.2',
      date: '2026-11-02',
      type: 'fix',
      typeLabel: 'إصلاح',
      title: 'إصلاح القوائم',
      changes: ['تصحيح المحاذاة'],
    },
  ];
  assert.equal(filterChangelog(entries, 'all', 'all').length, 2);
  assert.equal(filterChangelog(entries, 'mando-store', 'all').length, 1);
  assert.equal(filterChangelog(entries, 'all', 'fix').length, 1);
});

test('validateContactForm enforces valid name, email, and message length', () => {
  const invalid = validateContactForm({ name: 'أ', email: 'bad', topic: '', message: 'قصير' });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.message);

  const valid = validateContactForm({
    name: 'أحمد العتيبي',
    email: 'ahmad@example.com',
    topic: 'support',
    message: 'أرغب في الاستفسار حول دمج محرك البحث في تطبيقنا.',
  });
  assert.equal(valid.valid, true);
});

test('loadProjectsFromMetadataSources returns empty list when no metadata projects exist', () => {
  const projects = loadProjectsFromMetadataSources({
    rootMetadata: { name: 'mando store', description: 'Profile' },
    manifestMetadata: { projects: [] },
    globModules: {},
  });
  assert.equal(projects.length, 0);
});

test('loadProjectsFromMetadataSources automatically normalizes and sorts new Flutter & Full-Stack metadata projects', () => {
  const projects = loadProjectsFromMetadataSources({
    manifestMetadata: {
      projects: [
        {
          id: 'api-gateway',
          name: 'Mando API',
          category: 'fullstack',
          summary: 'منصة إدارة API متكاملة',
          techStack: ['react', 'nodejs', 'postgresql'],
          publishedAt: '2026-12-01',
        },
      ],
    },
    globModules: {
      '../projects/mando-pay/metadata.json': {
        default: {
          id: 'mando-pay',
          name: 'MandoPay Flutter',
          category: 'flutter',
          status: 'stable',
          summary: 'تطبيق مدفوعات متعدد المنصات بـ Flutter و Dart',
          techStack: ['flutter', 'dart'],
          featured: true,
          publishedAt: '2026-12-15',
        },
      },
    },
  });

  assert.equal(projects.length, 2);
  assert.equal(projects[0].id, 'mando-pay');
  assert.equal(projects[0].categoryLabel, 'تطبيقات Flutter');
  assert.equal(projects[0].statusLabel, 'مستقر');
  assert.equal(projects[1].id, 'api-gateway');
  assert.equal(projects[1].categoryLabel, 'Full-Stack');
});

test('normalizeProjectMetadata rejects entries missing required id, name, or summary', () => {
  assert.equal(normalizeProjectMetadata({ id: 'only-id' }), null);
  assert.notEqual(
    normalizeProjectMetadata({ id: 'demo', name: 'Demo', summary: 'Summary text' }),
    null
  );
});

test('parseReadmeProjectInfo extracts description, usage, liveUrl, and features from README', () => {
  const readme = `
# MandoPay App

تطبيق مدفوعات متكامل مبني بـ Flutter و Node.js.

## Overview
يدعم الدفع الفوري وإدارة الفواتير في iOS و Android.

Live Demo: https://demo.mando.store/mandopay

## Installation
\`\`\`bash
flutter pub get && flutter run
\`\`\`

## Usage
\`\`\`dart
final client = MandoPayClient();
await client.init();
\`\`\`

## Features
- دعم كامل للغة العربية
- إشعارات فورية للعمليات

## Requirements
- Flutter 3.24+
`;

  const parsed = parseReadmeProjectInfo(readme);
  assert.equal(parsed.title, 'MandoPay App');
  assert.equal(parsed.summary, 'تطبيق مدفوعات متكامل مبني بـ Flutter و Node.js.');
  assert.equal(parsed.installCommand, 'flutter pub get && flutter run');
  assert.ok(parsed.apiSnippet.includes('MandoPayClient'));
  assert.equal(parsed.liveUrl, 'https://demo.mando.store/mandopay');
  assert.equal(parsed.architectureNotes.length, 2);
  assert.equal(parsed.requirements.length, 1);
});

test('detectStackAndCategory identifies Flutter and Full-Stack stacks from manifests', () => {
  const flutterResult = detectStackAndCategory({
    readmeText: 'Built with Flutter',
    pubspecYaml: 'dependencies:\n  flutter:\n    sdk: flutter',
  });
  assert.equal(flutterResult.category, 'flutter');
  assert.deepEqual(flutterResult.techStack, ['flutter', 'dart']);

  const fullStackResult = detectStackAndCategory({
    readmeText: 'Full-Stack App',
    packageJson: {
      dependencies: {
        react: '^19.0.0',
        express: '^4.21.0',
        pg: '^8.0.0',
      },
      devDependencies: {
        typescript: '^5.0.0',
      },
    },
    hasDockerfile: true,
  });
  assert.equal(fullStackResult.category, 'fullstack');
  assert.ok(fullStackResult.techStack.includes('react'));
  assert.ok(fullStackResult.techStack.includes('nodejs'));
  assert.ok(fullStackResult.techStack.includes('postgresql'));
  assert.ok(fullStackResult.techStack.includes('docker'));
});

test('buildAutomatedProjectMetadata attaches Playwright screenshots and auto-links comments', () => {
  const meta = buildAutomatedProjectMetadata({
    id: 'mando-portal',
    readmeContent: '# Mando Portal\n\nمنصة إدارة متكاملة.\n\nLive: https://portal.mando.store',
    packageJson: {
      version: '2.1.0',
      dependencies: { react: '19.0.0', express: '4.21.0' },
    },
    capturedScreenshots: [
      {
        id: 'mando-portal-desktop',
        title: 'Desktop',
        caption: 'Playwright 1280x800',
        variant: 'image',
        imageUrl: '/screenshots/mando-portal/desktop.png',
        lines: [],
        metrics: [],
      },
    ],
    giscusConfig: {
      repo: 'mando-store/portfolio',
      repoId: 'R_kgDO123',
      category: 'General',
      categoryId: 'DIC_kwDO456',
    },
  });

  assert.equal(meta.id, 'mando-portal');
  assert.equal(meta.version, 'v2.1.0');
  assert.equal(meta.liveUrl, 'https://portal.mando.store');
  assert.equal(meta.screenshots?.[0]?.imageUrl, '/screenshots/mando-portal/desktop.png');
  assert.equal(meta.comments?.enabled, true);
  assert.equal(meta.comments?.provider, 'giscus');
  assert.equal(meta.comments?.term, 'mando-portal');
});

test('readmeAnalyzer excludes all AI tool mentions and extracts architecture, challenges, and solutions', () => {
  const dirtyReadme = `
# Mando Ledger

نظام محاسبي متكامل مبني باستخدام الذكاء الاصطناعي و GitHub Copilot.

## Architecture
- تقسيم الطبقات إلى API Gateway و PostgreSQL Pool
- Generated with ChatGPT for boilerplate

## Challenges
- منع تضارب الرصيد عند تنفيذ المعاملات المتزامنة

## Solutions
- تطبيق Optimistic Locking ومعاملات ACID داخل قاعدة البيانات
`;

  const parsed = parseReadmeProjectInfo(dirtyReadme);
  assert.equal(/copilot|chatgpt|ذكاء اصطناعي/i.test(parsed.summary), false);
  assert.equal(parsed.architectureNotes.length, 1);
  assert.ok(parsed.architectureNotes[0].includes('PostgreSQL Pool'));
  assert.equal(parsed.engineeringChallenges.length, 1);
  assert.equal(parsed.implementedSolutions.length, 1);

  const cleaned = stripAiToolMentions('تطبيق Flutter سريع powered by Gemini and Claude.');
  assert.equal(/gemini|claude|ai/i.test(cleaned), false);
  assert.ok(cleaned.includes('تطبيق Flutter سريع'));

  const autoMeta = buildAutomatedProjectMetadata({
    id: 'mando-ledger',
    readmeContent: dirtyReadme,
    packageJson: { dependencies: { react: '19.0.0', express: '4.21.0', pg: '8.12.0' } },
  });
  assert.equal(
    /copilot|chatgpt|gemini|claude|ذكاء اصطناعي/i.test(JSON.stringify(autoMeta)),
    false
  );
  assert.ok((autoMeta.engineeringChallenges?.length ?? 0) >= 1);
  assert.ok((autoMeta.implementedSolutions?.length ?? 0) >= 1);
});

test('projectBotEngine filters projects by tech, summarizes architecture/solutions, and answers visitor queries with zero AI mentions', () => {
  const dbProjects: Project[] = [
    {
      ...sampleProjects[0],
      id: 'mando-pay',
      name: 'MandoPay Flutter',
      category: 'flutter',
      categoryLabel: 'تطبيقات Flutter',
      techStack: ['flutter', 'dart', 'postgresql'],
      summary: 'تطبيق إدارة فواتير متعدد المنصات.',
      architectureNotes: ['بنية Clean Architecture متعددة الطبقات'],
      engineeringChallenges: ['مزامنة المعاملات عند ضعف الاتصال'],
      implementedSolutions: ['طابور مزامنة محلي بـ SQLite و Optimistic UI'],
    },
    {
      ...sampleProjects[1],
      id: 'mando-web',
      name: 'Mando Dashboard',
      category: 'fullstack',
      categoryLabel: 'Full-Stack',
      techStack: ['react', 'typescript', 'nodejs', 'postgresql'],
      summary: 'لوحة تحكم ويب متكاملة.',
      architectureNotes: ['توحيد العقود البرمجية بين React و Express'],
      engineeringChallenges: ['تقليل زمن استعلام التقارير الكبيرة'],
      implementedSolutions: ['استعلامات مفهرسة وتخزين مؤقت مرحلي'],
    },
  ];

  assert.equal(filterProjectsByTech(dbProjects, 'flutter').length, 1);
  assert.equal(filterProjectsByTech(dbProjects, 'postgresql').length, 2);

  const filterReply = buildTechFilterResponse(dbProjects, 'flutter');
  assert.equal(filterReply.matchedProjects.length, 1);
  assert.equal(filterReply.matchedProjects[0].id, 'mando-pay');
  assert.ok(filterReply.matchedProjects[0].challengeHighlight?.includes('مزامنة'));

  const searchReply = queryProjectBot('احكي لي عن التحديات والحلول في MandoPay', dbProjects);
  assert.equal(searchReply.matchedProjects[0].id, 'mando-pay');
  assert.ok(searchReply.matchedProjects[0].solutionHighlight?.includes('Optimistic'));

  const contactReply = queryProjectBot('كيف أتواصل معك؟', dbProjects);
  assert.ok(contactReply.text.includes('Pvxmando01020@gmail.com'));
  assert.ok(contactReply.actions.some((a) => a.type === 'copy_email'));

  const emptyDbReply = queryProjectBot('ملخص المشاريع', [], 'flutter');
  assert.equal(emptyDbReply.matchedProjects.length, 0);
  assert.ok(emptyDbReply.text.includes('Flutter') || emptyDbReply.text.includes('flutter'));

  const combinedText = JSON.stringify([filterReply, searchReply, contactReply, emptyDbReply]);
  assert.equal(
    /ذكاء|اصطناعي|copilot|chatgpt|gemini|claude|openai|llm|\bai\b/i.test(combinedText),
    false
  );
});

test('security helpers strip XSS payloads, block unsafe URLs/SSRF, and validate stored schemas', () => {
  const dirty = '<img src=x onerror=alert(1)>مرحباً<script>evil()</script>';
  const cleaned = sanitizePlainText(dirty);
  assert.equal(cleaned.includes('<script>'), false);
  assert.equal(cleaned.includes('<img'), false);
  assert.equal(cleaned.includes('مرحباً'), true);

  assert.equal(sanitizeHttpUrl('javascript:alert(1)'), undefined);
  assert.equal(sanitizeHttpUrl('data:text/html,<script>alert(1)</script>'), undefined);
  assert.equal(sanitizeHttpUrl('http://169.254.169.254/latest/meta-data/'), undefined);
  assert.equal(sanitizeHttpUrl('https://10.0.0.5/internal'), undefined);
  assert.equal(sanitizeHttpUrl('https://mando.store/demo'), 'https://mando.store/demo');

  assert.equal(sanitizeAssetOrHttpsUrl('//evil.example/payload.png'), undefined);
  assert.equal(sanitizeAssetOrHttpsUrl('/../../etc/passwd'), undefined);
  assert.equal(
    sanitizeAssetOrHttpsUrl('/screenshots/mando-pay/desktop.png'),
    '/screenshots/mando-pay/desktop.png'
  );

  assert.equal(isValidGiscusRepo('mando-store/portfolio'), true);
  assert.equal(isValidGiscusRepo('bad repo/<script>'), false);

  const validMeta = normalizeProjectMetadata({
    id: 'safe-app',
    name: '<b>Safe</b> App',
    summary: '<script>alert(1)</script>تطبيق آمن',
    repoUrl: 'javascript:alert(1)',
    liveUrl: 'http://169.254.169.254/latest/meta-data/',
    downloadUrl: 'https://mando.store/downloads/safe-app',
  });
  assert.ok(validMeta);
  assert.equal(validMeta.name, 'Safe App');
  assert.equal(validMeta.summary, 'تطبيق آمن');
  assert.equal(validMeta.repoUrl, 'https://github.com/mando-store');
  assert.equal(validMeta.liveUrl, undefined);
  assert.equal(validMeta.downloadUrl, 'https://mando.store/downloads/safe-app');

  assert.deepEqual(parseStoredComments('[{"id":"1","author":"<script>","body":"ok"}]'), []);
  assert.deepEqual(parseStoredRoadmapItems('[{"id":"1","status":"invalid_status"}]'), []);
});

test('slidingWindowRateLimiter enforces request quotas and recovers after time window', () => {
  const limiter = createSlidingWindowRateLimiter({
    key: 'test_action',
    maxRequests: 2,
    windowMs: 10_000,
    actionLabelAr: 'الاختبار',
  });

  const t0 = 1_000_000;
  assert.equal(limiter.consume(t0).allowed, true);
  assert.equal(limiter.consume(t0 + 1000).allowed, true);

  const blocked = limiter.consume(t0 + 2000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec >= 8);
  assert.ok(blocked.message?.includes('ثانية'));

  const recovered = limiter.consume(t0 + 10_500);
  assert.equal(recovered.allowed, true);
});

