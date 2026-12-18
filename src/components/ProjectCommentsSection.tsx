import { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import type { Project } from '../types/portfolio';
import {
  createSlidingWindowRateLimiter,
  isValidGiscusRepo,
  parseStoredComments,
  ProjectCommentInputSchema,
  sanitizePlainText,
  type SafeStoredComment,
} from '../utils/security';

function getStorageKey(term: string): string {
  const safeTerm = sanitizePlainText(term, 64).replace(/[^a-zA-Z0-9_-]/g, '');
  return `mando_project_comments_${safeTerm || 'default'}`;
}

export function ProjectCommentsSection({ project }: { project: Project }) {
  const commentsConfig = project.comments;
  const term = sanitizePlainText(commentsConfig?.term || project.id, 64) || project.id;
  const isGiscusConfigured =
    commentsConfig?.provider === 'giscus' &&
    isValidGiscusRepo(commentsConfig.repo) &&
    Boolean(commentsConfig.repoId && commentsConfig.categoryId);

  const giscusContainerRef = useRef<HTMLDivElement | null>(null);
  const commentLimiterRef = useRef(
    createSlidingWindowRateLimiter({
      key: 'comment_post',
      maxRequests: 5,
      windowMs: 60_000,
      actionLabelAr: 'نشر التعليقات',
      persistInSession: true,
    })
  );

  const [comments, setComments] = useState<SafeStoredComment[]>(() => {
    try {
      return parseStoredComments(localStorage.getItem(getStorageKey(term)));
    } catch {
      return [];
    }
  });
  const [author, setAuthor] = useState('');
  const [body, setBody] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    try {
      setComments(parseStoredComments(localStorage.getItem(getStorageKey(term))));
    } catch {
      setComments([]);
    }
  }, [term]);

  useEffect(() => {
    if (!isGiscusConfigured || !giscusContainerRef.current || !commentsConfig) return;

    const container = giscusContainerRef.current;
    container.replaceChildren();

    const script = document.createElement('script');
    script.src = 'https://giscus.app/client.js';
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.setAttribute('data-repo', commentsConfig.repo!.trim());
    script.setAttribute('data-repo-id', sanitizePlainText(commentsConfig.repoId, 80));
    script.setAttribute('data-category', sanitizePlainText(commentsConfig.category || 'General', 64));
    script.setAttribute('data-category-id', sanitizePlainText(commentsConfig.categoryId, 80));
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

    const parsed = ProjectCommentInputSchema.safeParse({ author, body });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'يرجى التحقق من صحة المدخلات.');
      return;
    }

    const rateCheck = commentLimiterRef.current.consume();
    if (!rateCheck.allowed) {
      setErrorMsg(rateCheck.message ?? 'يرجى الانتظار قبل إضافة تعليق جديد.');
      return;
    }

    const nextComment: SafeStoredComment = {
      id: `cmt-${Date.now()}`,
      author: parsed.data.author,
      body: parsed.data.body,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    const nextList = [nextComment, ...comments].slice(0, 100);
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
                  maxLength={50}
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
                    maxLength={600}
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
              <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                {errorMsg}
              </p>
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
