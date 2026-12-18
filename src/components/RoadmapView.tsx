import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, CheckCircle2, Clock, Compass, Sparkles } from 'lucide-react';
import { INITIAL_ROADMAP_ITEMS } from '../data/portfolioData';
import type { Project, RoadmapItem, RoadmapStatus } from '../types/portfolio';
import {
  createSlidingWindowRateLimiter,
  parseStoredRoadmapItems,
  parseStoredVoteIds,
  RoadmapProposalInputSchema,
} from '../utils/security';

const STORAGE_VOTES_KEY = 'mando_roadmap_votes_v1';
const STORAGE_PROPOSALS_KEY = 'mando_roadmap_proposals_v1';

const STATUS_FILTERS: Array<{ id: 'all' | RoadmapStatus; label: string }> = [
  { id: 'all', label: 'جميع المراحل' },
  { id: 'in_progress', label: 'قيد التنفيذ' },
  { id: 'planned', label: 'مخطط له' },
  { id: 'completed', label: 'مكتمل' },
  { id: 'proposed', label: 'مقترحات المجتمع' },
];

function RoadmapStatusIcon({ status }: { status: RoadmapStatus }) {
  switch (status) {
    case 'completed':
      return <CheckCircle2 className="w-4 h-4 text-success" aria-hidden="true" />;
    case 'in_progress':
      return <Clock className="w-4 h-4 text-warning" aria-hidden="true" />;
    case 'planned':
      return <Compass className="w-4 h-4 text-info" aria-hidden="true" />;
    case 'proposed':
      return <Sparkles className="w-4 h-4 text-light-primary dark:text-dark-primary" aria-hidden="true" />;
  }
}

const DEFAULT_TARGETS = ['Flutter Suite', 'Full-Stack Starter', 'مشروع جديد'];

export function RoadmapView({ projects = [] }: { projects?: Project[] }) {
  const targetOptions = useMemo(() => {
    const names = projects.map((p) => p.name.split(' — ')[0]);
    return names.length > 0 ? names : DEFAULT_TARGETS;
  }, [projects]);
  const [statusFilter, setStatusFilter] = useState<'all' | RoadmapStatus>('all');
  const [votedIds, setVotedIds] = useState<string[]>(() => {
    try {
      return parseStoredVoteIds(localStorage.getItem(STORAGE_VOTES_KEY));
    } catch {
      return [];
    }
  });
  const [customProposals, setCustomProposals] = useState<RoadmapItem[]>(() => {
    try {
      return parseStoredRoadmapItems(localStorage.getItem(STORAGE_PROPOSALS_KEY));
    } catch {
      return [];
    }
  });

  const [proposalProject, setProposalProject] = useState(
    () => projects[0]?.name.split(' — ')[0] ?? DEFAULT_TARGETS[0]
  );
  const [proposalTitle, setProposalTitle] = useState('');
  const [proposalDesc, setProposalDesc] = useState('');
  const [proposalError, setProposalError] = useState<string | null>(null);
  const [proposalSuccess, setProposalSuccess] = useState(false);
  const proposalLimiterRef = useRef(
    createSlidingWindowRateLimiter({
      key: 'proposal_submit',
      maxRequests: 4,
      windowMs: 120_000,
      actionLabelAr: 'إضافة المقترحات',
      persistInSession: true,
    })
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_VOTES_KEY, JSON.stringify(votedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [votedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROPOSALS_KEY, JSON.stringify(customProposals));
    } catch {
      // Ignore storage quota errors
    }
  }, [customProposals]);

  const allItems = useMemo(() => {
    return [...customProposals, ...INITIAL_ROADMAP_ITEMS];
  }, [customProposals]);

  const filteredItems = useMemo(() => {
    if (statusFilter === 'all') return allItems;
    return allItems.filter((item) => item.status === statusFilter);
  }, [allItems, statusFilter]);

  const toggleVote = (id: string) => {
    setVotedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmitProposal = (e: React.FormEvent) => {
    e.preventDefault();
    setProposalError(null);

    const parsed = RoadmapProposalInputSchema.safeParse({
      projectName: proposalProject,
      title: proposalTitle,
      description: proposalDesc,
    });
    if (!parsed.success) {
      setProposalError(parsed.error.issues[0]?.message ?? 'يرجى التحقق من صحة المدخلات.');
      setProposalSuccess(false);
      return;
    }

    const rateCheck = proposalLimiterRef.current.consume();
    if (!rateCheck.allowed) {
      setProposalError(rateCheck.message ?? 'يرجى الانتظار قبل إرسال مقترح جديد.');
      setProposalSuccess(false);
      return;
    }

    const newItem: RoadmapItem = {
      id: `prop-${Date.now()}`,
      quarter: 'مقترح جديد',
      projectName: parsed.data.projectName,
      title: parsed.data.title,
      description: parsed.data.description,
      status: 'proposed',
      statusLabel: 'مقترح مجتمعي',
      progress: 0,
      votes: 1,
    };

    setCustomProposals((prev) => [newItem, ...prev].slice(0, 50));
    setVotedIds((prev) => [...prev, newItem.id]);
    setProposalTitle('');
    setProposalDesc('');
    setProposalSuccess(true);
    window.setTimeout(() => setProposalSuccess(false), 3000);
  };

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-2 max-w-2xl">
        <h1 className="font-headline text-3xl md:text-4xl font-bold text-light-on-surface dark:text-dark-on-surface text-balance">
          خريطة الطريق للمشاريع المستقبلية
        </h1>
        <p className="text-base text-light-on-surface-variant dark:text-dark-on-surface-variant">
          تابع المعالم القادمة وصوّت للميزات التي تهمك أو أضف مقترحك لتحديد أولويات الإصدارات المقبلة.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant self-start">
        {STATUS_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setStatusFilter(f.id)}
            className={`px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap cursor-pointer transition-colors ${
              statusFilter === f.id
                ? 'bg-light-primary dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary-container'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Two-Column: Roadmap Items + Proposal Form */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_0.75fr] gap-6 lg:gap-8 items-start">
        <div className="min-w-0 flex flex-col gap-4" data-testid="roadmap-list">
          {filteredItems.map((item) => {
            const hasVoted = votedIds.includes(item.id);
            const voteTotal = item.votes + (hasVoted && !item.id.startsWith('prop-') ? 1 : 0);

            return (
              <article
                key={item.id}
                className="min-w-0 p-4 sm:p-6 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex items-start justify-between gap-3 sm:gap-4"
              >
                <div className="flex flex-col gap-2.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <RoadmapStatusIcon status={item.status} />
                    <span className="font-medium text-light-on-surface dark:text-dark-on-surface">
                      {item.statusLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.projectName}</span>
                    <span aria-hidden="true">·</span>
                    <span dir="ltr" className="font-mono">
                      {item.quarter}
                    </span>
                  </div>

                  <h2 className="font-headline text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {item.title}
                  </h2>
                  <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {item.description}
                  </p>

                  {item.progress > 0 && (
                    <div className="flex items-center gap-3 pt-1">
                      <div className="flex-1 h-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container overflow-hidden">
                        <div
                          className="h-full rounded-full bg-light-primary dark:bg-dark-primary-container"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                      <span dir="ltr" className="font-mono tabular-nums text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {item.progress}%
                      </span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => toggleVote(item.id)}
                  aria-pressed={hasVoted}
                  aria-label={`التصويت لميزة ${item.title}`}
                  className={`flex flex-col items-center justify-center min-w-[64px] px-3 py-2.5 rounded-xl border text-xs font-mono tabular-nums transition-colors cursor-pointer shrink-0 ${
                    hasVoted
                      ? 'bg-light-primary dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary-container border-transparent'
                      : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary'
                  }`}
                >
                  <ArrowUp className="w-4 h-4 mb-0.5" aria-hidden="true" />
                  <span>{voteTotal}</span>
                </button>
              </article>
            );
          })}
        </div>

        {/* Propose Feature Form */}
        <aside className="min-w-0 p-5 sm:p-6 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
              اقتراح ميزة جديدة
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              شاركنا فكرتك لتظهر مباشرة في خريطة الطريق للتصويت.
            </p>
          </div>

          <form onSubmit={handleSubmitProposal} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="proposal-project"
                className="text-xs font-medium text-light-on-surface dark:text-dark-on-surface"
              >
                المشروع المستهدف
              </label>
              <select
                id="proposal-project"
                value={proposalProject}
                onChange={(e) => setProposalProject(e.target.value)}
                className="w-full rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2.5 text-sm text-light-on-surface dark:text-dark-on-surface"
              >
                {targetOptions.map((targetName) => (
                  <option key={targetName} value={targetName}>
                    {targetName}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="proposal-title"
                className="text-xs font-medium text-light-on-surface dark:text-dark-on-surface"
              >
                عنوان الميزة
              </label>
              <input
                id="proposal-title"
                type="text"
                required
                minLength={4}
                maxLength={120}
                value={proposalTitle}
                onChange={(e) => setProposalTitle(e.target.value)}
                placeholder="مثال: دعم فهرسة ملفات PDF مباشرة"
                className="w-full rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2.5 text-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="proposal-desc"
                className="text-xs font-medium text-light-on-surface dark:text-dark-on-surface"
              >
                وصف مختصر للفائدة
              </label>
              <textarea
                id="proposal-desc"
                rows={3}
                required
                minLength={8}
                maxLength={500}
                value={proposalDesc}
                onChange={(e) => setProposalDesc(e.target.value)}
                placeholder="كيف ستساعد هذه الميزة مطوري المشاريع العربية؟"
                className="w-full rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2.5 text-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-5 rounded-full bg-light-primary dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary-container text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
            >
              إضافة المقترح إلى الخريطة
            </button>

            {proposalError && (
              <p
                role="alert"
                className="p-3 rounded-xl bg-red-500/15 text-red-700 dark:text-red-300 text-xs font-medium text-center"
              >
                {proposalError}
              </p>
            )}

            {proposalSuccess && (
              <p className="p-3 rounded-xl bg-success/20 text-emerald-800 dark:text-success text-xs font-medium text-center">
                تمت إضافة مقترحك بنجاح إلى خريطة الطريق!
              </p>
            )}
          </form>
        </aside>
      </div>
    </div>
  );
}
