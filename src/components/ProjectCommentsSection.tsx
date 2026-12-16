import { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import type { Project } from '../types/portfolio';

interface ProjectComment {
  id: string;
  author: string;
  body: string;
  createdAt: string;
}

function getStorageKey(term: string): string {
  return `mando_project_comments_${term}`;
}

export function ProjectCommentsSection({ project }: { project: Project }) {
  const commentsConfig = project.comments;
  const term = commentsConfig?.term || project.id;
  const isGiscusConfigured =
    commentsConfig?.provider === 'giscus' &&
    Boolean(commentsConfig.repo && commentsConfig.repoId && commentsConfig.categoryId);

  const giscusContainerRef = useRef<HTMLDivElement | null>(null);
  const [comments, setComments] = useState<ProjectComment[]>(() => {
    try {
      const raw = localStorage.getItem(getStorageKey(term));
      return raw ? (JSON.parse(raw) as ProjectComment[]) : [];
    } catch {
      return [];
    }
  });
  const [author, setAuthor] = useState('');
  const [body, setBody] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(getStorageKey(term));
      setComments(raw ? (JSON.parse(raw) as ProjectComment[]) : []);
    } catch {
      setComments([]);
    }
  }, [term]);

  useEffect(() => {
    if (!isGiscusConfigured || !giscusContainerRef.current || !commentsConfig) return;

    const container = giscusContainerRef.current;
    container.innerHTML = '';

    const script = document.createElement('script');
    script.src = 'https://giscus.app/client.js';
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.setAttribute('data-repo', commentsConfig.repo!);
    script.setAttribute('data-repo-id', commentsConfig.repoId!);
    script.setAttribute('data-category', commentsConfig.category || 'General');
    script.setAttribute('data-category-id', commentsConfig.categoryId!);
    script.setAttribute('data-mapping', 'specific');
    script.setAttribute('data-term', term);
    script.setAttribute('data-strict', '0');
    script.setAttribute('data-reactions-enabled', '1');
    script.setAttribute('data-emit-metadata', '0');
    script.setAttribute('data-input-position', 'top');
    script.setAttribute('data-theme', 'preferred_color_scheme');
    script.setAttribute('data-lang', 'ar');
    container.appendChild(script);
  }, [isGiscusConfigured, commentsConfig, term]);

  if (commentsConfig?.enabled === false) {
    return null;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanAuthor = author.trim();
    const cleanBody = body.trim();
    if (cleanAuthor.length < 2) {
      setErrorMsg('يرجى إدخال الاسم (حرفان على الأقل).');
      return;
    }
    if (cleanBody.length < 4) {
      setErrorMsg('يرجى كتابة تعليق لا يقل عن 4 أحرف.');
      return;
    }

    const nextComment: ProjectComment = {
      id: `cmt-${Date.now()}`,
      author: cleanAuthor,
      body: cleanBody,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    const nextList = [nextComment, ...comments];
    setComments(nextList);
    try {
      localStorage.setItem(getStorageKey(term), JSON.stringify(nextList));
    } catch {
      // Ignore storage errors
    }
    setAuthor('');
    setBody('');
    setErrorMsg('');
  };

  return (
    <section
      aria-labelledby="comments-heading"
      className="flex flex-col gap-5 p-5 sm:p-6 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-light-primary dark:text-dark-secondary" aria-hidden="true" />
          <h2
            id="comments-heading"
            className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface"
          >
            التعليقات والنقاشات
          </h2>
        </div>
        <span dir="ltr" className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          thread: {term}
        </span>
      </div>

      {isGiscusConfigured ? (
        <div ref={giscusContainerRef} className="min-h-[160px]" />
      ) : (
        <div className="flex flex-col gap-5">
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-[240px_1fr] gap-3">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="comment-author"
                  className="text-xs font-medium text-light-on-surface dark:text-dark-on-surface"
                >
                  الاسم
                </label>
                <input
                  id="comment-author"
                  type="text"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="اسمك أو معرفك"
                  className="w-full rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2.5 text-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="comment-body"
                  className="text-xs font-medium text-light-on-surface dark:text-dark-on-surface"
                >
                  أضف تعليقك حول {project.name}
                </label>
                <div className="flex gap-2">
                  <input
                    id="comment-body"
                    type="text"
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder="شارك رأيك أو استفسارك..."
                    className="flex-1 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2.5 text-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-light-primary dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary-container text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span>نشر</span>
                  </button>
                </div>
              </div>
            </div>
            {errorMsg && (
              <p className="text-xs text-red-600 dark:text-red-400">{errorMsg}</p>
            )}
          </form>

          {comments.length === 0 ? (
            <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              لا توجد تعليقات حتى الآن. كن أول من يشارك ملاحظاته حول هذا المشروع.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {comments.map((c) => (
                <div
                  key={c.id}
                  className="p-4 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {c.author}
                    </span>
                    <span dir="ltr" className="font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {c.createdAt}
                    </span>
                  </div>
                  <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                    {c.body}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
