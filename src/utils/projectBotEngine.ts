import {
  CHANGELOG_ENTRIES,
  FAQ_ITEMS,
  INITIAL_ROADMAP_ITEMS,
  PROFILE_INFO,
} from '../data/portfolioData';
import type { ArabicSearchOptions, Project, TechId } from '../types/portfolio';
import { normalizeArabicWithMap } from './portfolioEngine';
import { sanitizePlainText } from './security';

export type BotTechFilter = 'all' | TechId;

export interface BotAction {
  type: 'open_project' | 'navigate_contact' | 'copy_email';
  label: string;
  projectId?: string;
}

export interface BotProjectSummary {
  id: string;
  name: string;
  version: string;
  categoryLabel: string;
  summary: string;
  techStack: TechId[];
  architectureHighlight?: string;
  challengeHighlight?: string;
  solutionHighlight?: string;
}

export interface BotResponse {
  text: string;
  matchedProjects: BotProjectSummary[];
  actions: BotAction[];
}

const DEFAULT_NORM_OPTIONS: ArabicSearchOptions = {
  normalizeAlef: true,
  stripDiacritics: true,
  normalizeTehMarbuta: true,
};

function normalizeQuery(input: string): string {
  return normalizeArabicWithMap(input.trim().toLowerCase(), DEFAULT_NORM_OPTIONS).normalized;
}

function toProjectSummary(project: Project): BotProjectSummary {
  return {
    id: project.id,
    name: project.name,
    version: project.version,
    categoryLabel: project.categoryLabel,
    summary: project.summary,
    techStack: project.techStack,
    architectureHighlight: project.architectureNotes[0],
    challengeHighlight: project.engineeringChallenges?.[0],
    solutionHighlight: project.implementedSolutions?.[0],
  };
}

export function filterProjectsByTech(
  projects: Project[],
  techFilter: BotTechFilter
): Project[] {
  if (techFilter === 'all') return projects;
  return projects.filter(
    (p) =>
      p.techStack.includes(techFilter) ||
      p.category === techFilter ||
      (techFilter === 'flutter' && p.category === 'flutter')
  );
}

export function getAvailableBotTechFilters(projects: Project[]): Array<{
  id: BotTechFilter;
  label: string;
}> {
  const baseFilters: Array<{ id: BotTechFilter; label: string }> = [
    { id: 'all', label: 'الكل' },
    { id: 'flutter', label: 'Flutter' },
    { id: 'dart', label: 'Dart' },
    { id: 'react', label: 'React' },
    { id: 'typescript', label: 'TypeScript' },
    { id: 'nodejs', label: 'Node.js' },
    { id: 'postgresql', label: 'PostgreSQL' },
  ];

  const seen = new Set(baseFilters.map((f) => f.id));
  for (const project of projects) {
    for (const tech of project.techStack) {
      if (!seen.has(tech)) {
        seen.add(tech);
        baseFilters.push({ id: tech, label: tech });
      }
    }
  }
  return baseFilters;
}

export function buildTechFilterResponse(
  projects: Project[],
  techFilter: BotTechFilter
): BotResponse {
  const filtered = filterProjectsByTech(projects, techFilter);
  const label = techFilter === 'all' ? 'جميع التقنيات' : techFilter;

  if (filtered.length > 0) {
    return {
      text: `تم العثور على ${filtered.length} مشروع ضمن فلتر (${label}) في قاعدة بيانات المشاريع:`,
      matchedProjects: filtered.map(toProjectSummary),
      actions: [],
    };
  }

  if (projects.length === 0) {
    const stackHints: Partial<Record<BotTechFilter, string>> = {
      flutter: 'تطوير تطبيقات الجوال متعددة المنصات (iOS و Android) ببنية Clean Architecture و Riverpod / Bloc.',
      dart: 'بناء منطق الأعمال وإدارة الحالة والنماذج البرمجية الصارمة لتطبيقات Flutter.',
      react: 'بناء واجهات ويب تفاعلية سريعة الاستجابة متوافقة مع RTL والوضع الداكن.',
      typescript: 'توحيد عقود البيانات والأنواع الصارمة بين الواجهة والخادم.',
      nodejs: 'تطوير خوادم وواجهات REST API آمنة وقابلة للتوسع.',
      postgresql: 'تصميم الجداول والفهارس ومعاملات البيانات الموثوقة في الأنظمة المتكاملة.',
    };

    const hint =
      stackHints[techFilter] ??
      'لا توجد مشاريع منشورة حالياً في سجل الـ metadata لهذا الفلتر؛ عند إضافة أي مشروع جديد سيظهر هنا تلقائياً.';

    return {
      text:
        techFilter === 'all'
          ? 'لا توجد مشاريع مضافة حالياً في سجل الـ metadata، بينما تتركز الخبرة الأساسية على تطوير Flutter و Full-Stack. بمجرد إضافة مشروع جديد إلى الـ metadata سيتم عرضه وتلخيصه هنا تلقائياً.'
          : `التركيز التقني في (${label}): ${hint}`,
      matchedProjects: [],
      actions: [{ type: 'navigate_contact', label: 'الانتقال للتواصل السريع' }],
    };
  }

  return {
    text: `لا توجد مشاريع مسجلة حالياً بتقنية (${label}) من أصل ${projects.length} مشروع في قاعدة البيانات.`,
    matchedProjects: [],
    actions: [],
  };
}

export function queryProjectBot(
  rawQuery: string,
  projects: Project[],
  techFilter: BotTechFilter = 'all'
): BotResponse {
  const cleanQuery = sanitizePlainText(rawQuery, 300);
  const norm = normalizeQuery(cleanQuery);
  const scopedProjects = filterProjectsByTech(projects, techFilter);

  if (!norm) {
    return buildTechFilterResponse(projects, techFilter);
  }

  // 1. Contact & Availability queries
  if (
    norm.includes('تواصل') ||
    norm.includes('ايميل') ||
    norm.includes('بريد') ||
    norm.includes('email') ||
    norm.includes('contact') ||
    norm.includes('حجز') ||
    norm.includes('استشار')
  ) {
    return {
      text: `يمكنك التواصل مباشرة مع ${PROFILE_INFO.developerName} عبر البريد الإلكتروني ${PROFILE_INFO.email} أو إرسال تفاصيل مشروعك من صفحة التواصل السريع.`,
      matchedProjects: [],
      actions: [
        { type: 'copy_email', label: `نسخ ${PROFILE_INFO.email}` },
        { type: 'navigate_contact', label: 'فتح نموذج التواصل' },
      ],
    };
  }

  // 2. Direct project search in database (by name, tech, architecture, challenges, solutions)
  if (scopedProjects.length > 0) {
    const queryTokens = norm.split(/\s+/).filter((t) => t.length >= 2);
    const scored = scopedProjects
      .map((project) => {
        const corpus = normalizeQuery(
          [
            project.name,
            project.englishName,
            project.category,
            project.categoryLabel,
            project.summary,
            project.description,
            ...project.techStack,
            ...project.architectureNotes,
            ...(project.engineeringChallenges ?? []),
            ...(project.implementedSolutions ?? []),
          ].join(' ')
        );
        let score = 0;
        if (corpus.includes(norm)) score += 5;
        for (const token of queryTokens) {
          if (corpus.includes(token)) score += 2;
        }
        return { project, score };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score);

    if (scored.length > 0) {
      const top = scored.slice(0, 3).map((s) => toProjectSummary(s.project));
      return {
        text: `إليك ملخص النتائج المطابقة من قاعدة بيانات المشاريع (${scored.length} نتيجة):`,
        matchedProjects: top,
        actions: [],
      };
    }
  }

  // 3. Project summaries / list request
  if (
    norm.includes('ملخص') ||
    norm.includes('مشاريع') ||
    norm.includes('مشروع') ||
    norm.includes('عرض') ||
    norm.includes('projects') ||
    norm.includes('summary')
  ) {
    return buildTechFilterResponse(projects, techFilter);
  }

  // 4. Architecture, challenges & solutions inquiry
  if (
    norm.includes('معمار') ||
    norm.includes('تحدي') ||
    norm.includes('حلول') ||
    norm.includes('architecture') ||
    norm.includes('challenge') ||
    norm.includes('solution')
  ) {
    if (scopedProjects.length > 0) {
      return {
        text: 'ملخص البنية المعمارية، التحديات البرمجية، والحلول الهندسية المنفذة في المشاريع المسجلة:',
        matchedProjects: scopedProjects.slice(0, 3).map(toProjectSummary),
        actions: [],
      };
    }
    return {
      text: 'يرتكز العمل الهندسي هنا على فصل الطبقات المعمارية (Data / Domain / Presentation)، ومعالجة تحديات التزامن والأداء عبر حلول عملية في Flutter و Full-Stack TypeScript و PostgreSQL.',
      matchedProjects: [],
      actions: [{ type: 'navigate_contact', label: 'مناقشة بنية مشروعك' }],
    };
  }

  // 5. Flutter / Mobile or Full-Stack / Web skills inquiry
  if (
    norm.includes('flutter') ||
    norm.includes('dart') ||
    norm.includes('فلاتر') ||
    norm.includes('جوال') ||
    norm.includes('موبايل') ||
    norm.includes('تطبيق')
  ) {
    return buildTechFilterResponse(projects, 'flutter');
  }

  if (
    norm.includes('full-stack') ||
    norm.includes('fullstack') ||
    norm.includes('فول ستاك') ||
    norm.includes('react') ||
    norm.includes('node') ||
    norm.includes('ويب') ||
    norm.includes('خادم') ||
    norm.includes('قاعده') ||
    norm.includes('postgres')
  ) {
    const webStack = scopedProjects.filter((p) =>
      p.techStack.some((t) => ['react', 'nextjs', 'nodejs', 'postgresql', 'typescript'].includes(t))
    );
    if (webStack.length > 0) {
      return {
        text: `مشاريع الويب و Full-Stack المتوفرة (${webStack.length}):`,
        matchedProjects: webStack.map(toProjectSummary),
        actions: [],
      };
    }
    return {
      text: 'في مسار Full-Stack، يتم بناء واجهات React و TypeScript متكاملة مع خوادم Node.js و Express وقواعد بيانات PostgreSQL و SQLite مع توحيد عقود البيانات والتحقق الصارم من المدخلات.',
      matchedProjects: [],
      actions: [{ type: 'navigate_contact', label: 'تواصل لمشروع ويب' }],
    };
  }

  // 6. Metadata / Automation workflow inquiry
  if (norm.includes('metadata') || norm.includes('ميتاداتا') || norm.includes('تلقائ') || norm.includes('github')) {
    return {
      text: 'يعتمد النظام على ملفات الـ metadata وسكربت الأتمتة عبر GitHub Actions لتحليل ملفات المشاريع واستخراج الوصف والمعمارية والتقاط الصور وربط التعليقات تلقائياً دون تدخل يدوي.',
      matchedProjects: [],
      actions: [],
    };
  }

  // 7. FAQ match
  const matchedFaq = FAQ_ITEMS.find((faq) => {
    const faqCorpus = normalizeQuery(`${faq.question} ${faq.answer}`);
    return norm
      .split(/\s+/)
      .filter((w) => w.length >= 3)
      .some((w) => faqCorpus.includes(w));
  });
  if (matchedFaq) {
    return {
      text: `${matchedFaq.question}\n${matchedFaq.answer}`,
      matchedProjects: [],
      actions: [],
    };
  }

  // 8. Roadmap / Changelog match
  if (norm.includes('خارط') || norm.includes('خريط') || norm.includes('roadmap') || norm.includes('تحديث') || norm.includes('اصدار')) {
    const latestChangelog = CHANGELOG_ENTRIES[0];
    const nextRoadmap = INITIAL_ROADMAP_ITEMS[0];
    return {
      text: `أحدث تحديث مسجل: ${latestChangelog.title} (${latestChangelog.version}). وعلى خريطة الطريق القادمة: ${nextRoadmap.title} (${nextRoadmap.quarter}).`,
      matchedProjects: [],
      actions: [],
    };
  }

  // Fallback deterministic answer
  return {
    text:
      projects.length > 0
        ? `لم أجد تطابقاً مباشراً لعبارة "${cleanQuery}" في قاعدة بيانات المشاريع (${projects.length} مشروع). جرّب اختيار أحد الفلاتر التقنية أعلاه أو اسأل عن Flutter أو Full-Stack أو المعمارية.`
        : `أنا ${PROFILE_INFO.developerName}. لا توجد مشاريع منشورة في قاعدة بيانات الـ metadata حالياً، ويمكنك استخدام الفلاتر التقنية أعلاه لاستعراض التخصصات أو السؤال عن الخبرة في Flutter و Full-Stack أو بيانات التواصل.`,
    matchedProjects: [],
    actions: [{ type: 'copy_email', label: `نسخ ${PROFILE_INFO.email}` }],
  };
}
