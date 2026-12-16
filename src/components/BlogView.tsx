import { useMemo, useState } from 'react';
import { ArrowRight, Check, Copy } from 'lucide-react';
import { BLOG_ARTICLES } from '../data/portfolioData';

import type { Project } from '../types/portfolio';

interface BlogViewProps {
  projects?: Project[];
  onOpenProject: (projectId: string) => void;
}

export function BlogView({ projects = [], onOpenProject }: BlogViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('الكل');
  const [activeArticleId, setActiveArticleId] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const categories = useMemo(
    () => ['الكل', ...Array.from(new Set(BLOG_ARTICLES.map((a) => a.category)))],
    []
  );

  const filteredArticles = useMemo(() => {
    if (selectedCategory === 'الكل') return BLOG_ARTICLES;
    return BLOG_ARTICLES.filter((a) => a.category === selectedCategory);
  }, [selectedCategory]);

  const activeArticle = useMemo(
    () => BLOG_ARTICLES.find((a) => a.id === activeArticleId) ?? null,
    [activeArticleId]
  );

  const handleCopySnippet = async (code: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
      }
    } catch {
      // Ignore
    }
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2000);
  };

  if (activeArticle) {
    return (
      <article className="flex flex-col gap-6 max-w-3xl mx-auto w-full">
        <button
          type="button"
          onClick={() => setActiveArticleId(null)}
          className="inline-flex items-center gap-2 self-start text-sm font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
          <span>العودة إلى المقالات</span>
        </button>

        <header className="flex flex-col gap-3 border-b border-light-outline-variant dark:border-dark-outline-variant pb-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span>{activeArticle.category}</span>
            <span aria-hidden="true">·</span>
            <span dir="ltr" className="font-mono">{activeArticle.date}</span>
            <span aria-hidden="true">·</span>
            <span>{activeArticle.readTimeMinutes} دقائق قراءة</span>
          </div>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-light-on-surface dark:text-dark-on-surface text-balance">
            {activeArticle.title}
          </h1>
          <p className="text-base text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {activeArticle.excerpt}
          </p>
        </header>

        <div className="flex flex-col gap-4 text-base leading-8 text-light-on-surface dark:text-dark-on-surface">
          {activeArticle.content.map((para, idx) => (
            <p key={idx}>{para}</p>
          ))}
        </div>

        <div className="min-w-0 p-4 sm:p-5 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
              {activeArticle.codeTitle}
            </span>
            <button
              type="button"
              onClick={() => handleCopySnippet(activeArticle.codeSnippet)}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high text-xs font-medium text-light-on-surface dark:text-dark-on-surface cursor-pointer"
            >
              {copiedCode ? (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>تم النسخ</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>نسخ</span>
                </>
              )}
            </button>
          </div>
          <pre
            dir="ltr"
            className="p-4 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant font-mono text-xs leading-6 text-light-on-surface dark:text-dark-on-surface overflow-x-auto"
          >
            <code>{activeArticle.codeSnippet}</code>
          </pre>
        </div>

        {activeArticle.relatedProjectId &&
          projects.some((p) => p.id === activeArticle.relatedProjectId) && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onOpenProject(activeArticle.relatedProjectId)}
                className="px-5 py-2.5 rounded-full bg-light-primary dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary-container text-sm font-medium cursor-pointer"
              >
                استعراض المشروع المرتبط
              </button>
            </div>
          )}
      </article>
    );
  }

  return (
    <section aria-labelledby="blog-heading" className="flex flex-col gap-8">
      <div className="flex flex-col gap-2 max-w-2xl">
        <h1
          id="blog-heading"
          className="font-headline text-3xl md:text-4xl font-bold text-light-on-surface dark:text-dark-on-surface text-balance"
        >
          المدونة التقنية والشروحات
        </h1>
        <p className="text-base text-light-on-surface-variant dark:text-dark-on-surface-variant">
          مقالات عملية حول تطوير Flutter، هندسة Full-Stack، وتصميم واجهات المطورين باللغة العربية.
        </p>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant self-start">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap cursor-pointer transition-colors ${
              selectedCategory === cat
                ? 'bg-light-primary dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary-container'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Articles Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {filteredArticles.map((article) => (
          <article
            key={article.id}
            className="min-w-0 flex flex-col justify-between gap-5 p-5 sm:p-6 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary/60 dark:hover:border-dark-primary/60 transition-colors"
          >
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span>{article.category}</span>
                <span aria-hidden="true">·</span>
                <span dir="ltr" className="font-mono">{article.date}</span>
                <span aria-hidden="true">·</span>
                <span>{article.readTimeMinutes} د</span>
              </div>
              <h2 className="font-headline text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                {article.title}
              </h2>
              <p className="text-sm leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {article.excerpt}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setActiveArticleId(article.id)}
              className="self-start px-4 py-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface text-xs font-medium hover:bg-light-primary dark:hover:bg-dark-primary-container hover:text-light-on-primary dark:hover:text-dark-on-primary-container transition-colors cursor-pointer"
            >
              قراءة المقال كاملاً
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
