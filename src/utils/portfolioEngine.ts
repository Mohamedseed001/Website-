import type {
  ArabicSearchOptions,
  ArabicSearchResult,
  ChangelogEntry,
  ContactFormValues,
  Project,
  ProjectCategory,
  ReleaseType,
  SearchMatchSegment,
} from '../types/portfolio';

export function filterProjects(
  projects: Project[],
  category: ProjectCategory,
  query: string
): Project[] {
  const cleanQuery = query.trim().toLowerCase();

  return projects.filter((project) => {
    const matchesCategory = category === 'all' || project.category === category;
    if (!matchesCategory) return false;
    if (!cleanQuery) return true;

    const haystack = [
      project.name,
      project.englishName,
      project.summary,
      project.description,
      project.categoryLabel,
      ...project.techStack,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(cleanQuery);
  });
}

export function computePortfolioStats(projects: Project[]): {
  projectCount: number;
  totalDownloads: number;
  totalStars: number;
  stableCount: number;
} {
  return projects.reduce(
    (acc, project) => ({
      projectCount: acc.projectCount + 1,
      totalDownloads: acc.totalDownloads + project.downloads,
      totalStars: acc.totalStars + project.stars,
      stableCount: acc.stableCount + (project.status === 'stable' ? 1 : 0),
    }),
    { projectCount: 0, totalDownloads: 0, totalStars: 0, stableCount: 0 }
  );
}

export function formatCompactNumber(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1)}M`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1)}K`;
  }
  return String(value);
}

const ARABIC_DIACRITICS_REGEX = /[\u064B-\u065F\u0670]/g;
const ALEF_VARIANTS_REGEX = /[أإآ]/g;

export function normalizeArabicChar(char: string, options: ArabicSearchOptions): string {
  if (options.stripDiacritics && ARABIC_DIACRITICS_REGEX.test(char)) {
    ARABIC_DIACRITICS_REGEX.lastIndex = 0;
    return '';
  }
  ARABIC_DIACRITICS_REGEX.lastIndex = 0;

  if (options.normalizeAlef && ALEF_VARIANTS_REGEX.test(char)) {
    ALEF_VARIANTS_REGEX.lastIndex = 0;
    return 'ا';
  }
  ALEF_VARIANTS_REGEX.lastIndex = 0;

  if (options.normalizeTehMarbuta && char === 'ة') {
    return 'ه';
  }

  return char;
}

export function normalizeArabicWithMap(
  input: string,
  options: ArabicSearchOptions
): { normalized: string; indexMap: number[] } {
  let normalized = '';
  const indexMap: number[] = [];

  for (let i = 0; i < input.length; i++) {
    const mapped = normalizeArabicChar(input[i], options);
    if (mapped.length > 0) {
      normalized += mapped;
      indexMap.push(i);
    }
  }

  return { normalized, indexMap };
}

export function runArabicSearchDemo(
  text: string,
  query: string,
  options: ArabicSearchOptions
): ArabicSearchResult {
  const { normalized: normalizedText, indexMap } = normalizeArabicWithMap(text, options);
  const { normalized: normalizedQuery } = normalizeArabicWithMap(query.trim(), options);

  const rawWords = normalizedText
    .split(/[\s،.؛:!؟\-()[\]"']+/)
    .map((w) => w.trim())
    .filter(Boolean);

  const freqMap = new Map<string, number>();
  for (const word of rawWords) {
    freqMap.set(word, (freqMap.get(word) ?? 0) + 1);
  }

  const tokens = Array.from(freqMap.entries())
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const segments: SearchMatchSegment[] = [];
  let matchCount = 0;

  if (!normalizedQuery) {
    if (text.length > 0) {
      segments.push({ text, isMatch: false });
    }
  } else {
    const lowerNormText = normalizedText.toLowerCase();
    const lowerNormQuery = normalizedQuery.toLowerCase();
    const ranges: Array<{ start: number; end: number }> = [];

    let searchFrom = 0;
    while (searchFrom <= lowerNormText.length - lowerNormQuery.length) {
      const idx = lowerNormText.indexOf(lowerNormQuery, searchFrom);
      if (idx === -1) break;

      const origStart = indexMap[idx];
      const lastNormIdx = idx + lowerNormQuery.length - 1;
      const origEndBase = indexMap[lastNormIdx];
      let origEnd = origEndBase + 1;
      // Include trailing stripped diacritics attached to the matched last letter
      while (origEnd < text.length && ARABIC_DIACRITICS_REGEX.test(text[origEnd])) {
        ARABIC_DIACRITICS_REGEX.lastIndex = 0;
        origEnd++;
      }
      ARABIC_DIACRITICS_REGEX.lastIndex = 0;

      ranges.push({ start: origStart, end: origEnd });
      matchCount++;
      searchFrom = idx + lowerNormQuery.length;
    }

    let cursor = 0;
    for (const range of ranges) {
      if (range.start > cursor) {
        segments.push({ text: text.slice(cursor, range.start), isMatch: false });
      }
      segments.push({ text: text.slice(range.start, range.end), isMatch: true });
      cursor = range.end;
    }
    if (cursor < text.length) {
      segments.push({ text: text.slice(cursor), isMatch: false });
    }
  }

  const reductionPercent =
    text.length > 0
      ? Math.max(0, Math.round(((text.length - normalizedText.length) / text.length) * 100))
      : 0;

  return {
    normalizedText,
    normalizedQuery,
    tokenCount: rawWords.length,
    matchCount,
    uniqueTerms: freqMap.size,
    reductionPercent,
    segments,
    tokens,
  };
}

export function filterChangelog(
  entries: ChangelogEntry[],
  projectId: string,
  releaseType: ReleaseType
): ChangelogEntry[] {
  return entries.filter((entry) => {
    const matchesProject = projectId === 'all' || entry.projectId === projectId;
    const matchesType = releaseType === 'all' || entry.type === releaseType;
    return matchesProject && matchesType;
  });
}

export function validateContactForm(
  values: ContactFormValues
): { valid: boolean; errors: Partial<Record<keyof ContactFormValues, string>> } {
  const errors: Partial<Record<keyof ContactFormValues, string>> = {};

  if (values.name.trim().length < 2) {
    errors.name = 'يرجى كتابة الاسم الكامل (حرفان على الأقل).';
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(values.email.trim())) {
    errors.email = 'يرجى إدخال بريد إلكتروني صحيح.';
  }

  if (!values.topic.trim()) {
    errors.topic = 'يرجى اختيار موضوع الرسالة.';
  }

  if (values.message.trim().length < 10) {
    errors.message = 'يرجى كتابة تفاصيل الرسالة (10 أحرف على الأقل).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
