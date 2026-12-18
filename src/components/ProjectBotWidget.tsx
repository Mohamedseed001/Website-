import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  ExternalLink,
  Filter,
  MessageSquare,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import { PROFILE_INFO } from '../data/portfolioData';
import type { Project } from '../types/portfolio';
import {
  buildTechFilterResponse,
  getAvailableBotTechFilters,
  queryProjectBot,
  type BotAction,
  type BotProjectSummary,
  type BotTechFilter,
} from '../utils/projectBotEngine';
import { createSlidingWindowRateLimiter, sanitizePlainText } from '../utils/security';
import { TechIcon } from './TechIcon';

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  matchedProjects?: BotProjectSummary[];
  actions?: BotAction[];
}

interface ProjectBotWidgetProps {
  projects: Project[];
  onOpenProject: (projectId: string) => void;
  onNavigateContact: () => void;
}

const QUICK_PROMPTS = [
  'ملخص المشاريع المتاحة',
  'خبرة Flutter و Dart',
  'تطوير Full-Stack',
  'المعمارية والحلول الهندسية',
  'بيانات التواصل',
];

function createWelcomeMessage(projectCount: number): ChatMessage {
  return {
    id: 'welcome',
    sender: 'bot',
    text:
      projectCount > 0
        ? `مرحباً بك في دليل المشاريع التفاعلي. متصل حالياً بقاعدة بيانات تضم ${projectCount} مشروع؛ اختر تقنية للتصفية أو اكتب استفسارك مباشرة.`
        : 'مرحباً بك في البوت التفاعلي للمشاريع. يمكنك تصفية المهارات والمشاريع تقنياً أو طرح استفسارك حول Flutter و Full-Stack وبيانات التواصل مباشرة.',
    actions: [],
  };
}

export function ProjectBotWidget({
  projects,
  onOpenProject,
  onNavigateContact,
}: ProjectBotWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTechFilter, setActiveTechFilter] = useState<BotTechFilter>('all');
  const [inputValue, setInputValue] = useState('');
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    createWelcomeMessage(projects.length),
  ]);

  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const botLimiterRef = useRef(
    createSlidingWindowRateLimiter({
      key: 'bot_query',
      maxRequests: 15,
      windowMs: 30_000,
      actionLabelAr: 'الاستعلامات السريعة',
      persistInSession: true,
    })
  );

  const techFilters = useMemo(() => getAvailableBotTechFilters(projects), [projects]);

  useEffect(() => {
    if (!isOpen) return;
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const handleSelectTechFilter = (filterId: BotTechFilter) => {
    setActiveTechFilter(filterId);
    const response = buildTechFilterResponse(projects, filterId);
    const label = techFilters.find((f) => f.id === filterId)?.label ?? filterId;
    setMessages((prev) => [
      ...prev,
      {
        id: `u-filter-${Date.now()}`,
        sender: 'user',
        text: `تصفية حسب: ${label}`,
      },
      {
        id: `b-filter-${Date.now() + 1}`,
        sender: 'bot',
        text: response.text,
        matchedProjects: response.matchedProjects,
        actions: response.actions,
      },
    ]);
  };

  const handleSendQuery = (rawText: string) => {
    const cleanText = sanitizePlainText(rawText, 300);
    if (!cleanText) return;

    const rateCheck = botLimiterRef.current.consume();
    if (!rateCheck.allowed) {
      setMessages((prev) => [
        ...prev,
        {
          id: `b-rl-${Date.now()}`,
          sender: 'bot',
          text: rateCheck.message ?? 'يرجى الانتظار قليلاً قبل إرسال استعلام جديد.',
          actions: [],
        },
      ]);
      return;
    }

    const response = queryProjectBot(cleanText, projects, activeTechFilter);
    setMessages((prev) => [
      ...prev,
      {
        id: `u-${Date.now()}`,
        sender: 'user',
        text: cleanText,
      },
      {
        id: `b-${Date.now() + 1}`,
        sender: 'bot',
        text: response.text,
        matchedProjects: response.matchedProjects,
        actions: response.actions,
      },
    ]);
    setInputValue('');
  };

  const handleAction = async (action: BotAction) => {
    if (action.type === 'open_project' && action.projectId) {
      setIsOpen(false);
      onOpenProject(action.projectId);
      return;
    }
    if (action.type === 'navigate_contact') {
      setIsOpen(false);
      onNavigateContact();
      return;
    }
    if (action.type === 'copy_email') {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(PROFILE_INFO.email);
        }
      } catch {
        // Ignore clipboard errors
      }
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    }
  };

  const handleReset = () => {
    setActiveTechFilter('all');
    setInputValue('');
    setMessages([createWelcomeMessage(projects.length)]);
  };

  return (
    <>
      {/* Floating Launcher Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="فتح البوت التفاعلي للمشاريع"
          data-testid="project-bot-launcher"
          className="fixed bottom-4 left-4 sm:bottom-6 sm:left-6 z-40 inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-light-primary dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary-container shadow-lg hover:opacity-95 transition-opacity cursor-pointer"
        >
          <Bot className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span className="text-sm font-medium whitespace-nowrap">دليل المشاريع التفاعلي</span>
        </button>
      )}

      {/* Interactive Bot Panel */}
      {isOpen && (
        <aside
          role="dialog"
          aria-modal="false"
          aria-label="البوت التفاعلي لقاعدة بيانات المشاريع"
          data-testid="project-bot-panel"
          className="fixed inset-x-3 bottom-3 sm:inset-x-auto sm:bottom-6 sm:left-6 sm:w-[420px] max-w-[calc(100vw-1.5rem)] max-h-[82vh] z-50 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 px-4 py-3.5 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-b border-light-outline-variant dark:border-dark-outline-variant">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-light-primary dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary-container shrink-0">
                <Bot className="w-4 h-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="font-headline text-sm font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                  دليل المشاريع التفاعلي
                </h2>
                <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  قاعدة البيانات: {projects.length} مشروع مسجل
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleReset}
                aria-label="إعادة ضبط المحادثة"
                title="إعادة ضبط"
                className="inline-flex items-center justify-center w-8 h-8 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="إغلاق الدليل التفاعلي"
                className="inline-flex items-center justify-center w-8 h-8 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Tech Filter Strip */}
          <div className="px-3.5 py-2.5 bg-light-surface-container dark:bg-dark-surface-container border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex items-center gap-1.5 overflow-x-auto">
            <Filter className="w-3.5 h-3.5 text-light-primary dark:text-dark-secondary shrink-0 ms-1" aria-hidden="true" />
            {techFilters.map((f) => {
              const active = activeTechFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => handleSelectTechFilter(f.id)}
                  aria-pressed={active}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-light-primary dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary-container'
                      : 'bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          {/* Conversation Messages */}
          <div
            data-testid="project-bot-messages"
            className="flex-1 min-h-[240px] max-h-[380px] overflow-y-auto p-3.5 flex flex-col gap-3"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col gap-2 ${
                  msg.sender === 'user' ? 'items-start' : 'items-stretch'
                }`}
              >
                <div
                  className={`rounded-xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                    msg.sender === 'user'
                      ? 'bg-light-primary dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary-container self-start max-w-[85%]'
                      : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/70 dark:border-dark-outline-variant/70 text-light-on-surface dark:text-dark-on-surface'
                  }`}
                >
                  {msg.text}
                </div>

                {/* Matched Project Summary Cards */}
                {msg.matchedProjects && msg.matchedProjects.length > 0 && (
                  <div className="flex flex-col gap-2">
                    {msg.matchedProjects.map((proj) => (
                      <div
                        key={proj.id}
                        className="p-3 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col gap-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-headline text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                            {proj.name}
                          </span>
                          <span dir="ltr" className="font-mono text-[11px] text-light-primary dark:text-dark-secondary">
                            {proj.version}
                          </span>
                        </div>
                        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                          {proj.summary}
                        </p>
                        {proj.architectureHighlight && (
                          <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            <strong className="text-light-on-surface dark:text-dark-on-surface">المعمارية: </strong>
                            {proj.architectureHighlight}
                          </p>
                        )}
                        {proj.challengeHighlight && (
                          <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            <strong className="text-light-on-surface dark:text-dark-on-surface">التحدي: </strong>
                            {proj.challengeHighlight}
                          </p>
                        )}
                        {proj.solutionHighlight && (
                          <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            <strong className="text-light-on-surface dark:text-dark-on-surface">الحل: </strong>
                            {proj.solutionHighlight}
                          </p>
                        )}
                        <div className="flex items-center justify-between gap-2 pt-1">
                          <div className="flex flex-wrap items-center gap-1">
                            {proj.techStack.slice(0, 4).map((tech) => (
                              <TechIcon key={tech} tech={tech} />
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              handleAction({
                                type: 'open_project',
                                label: 'التفاصيل',
                                projectId: proj.id,
                              })
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-light-primary dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary-container text-[11px] font-medium cursor-pointer"
                          >
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                            <span>عرض المشروع</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Action Buttons */}
                {msg.actions && msg.actions.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {msg.actions.map((action, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleAction(action)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium cursor-pointer hover:border-light-primary dark:hover:border-dark-primary"
                      >
                        {action.type === 'copy_email' ? (
                          copiedEmail ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-success" aria-hidden="true" />
                              <span>تم نسخ البريد</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              <span dir="ltr" className="font-mono text-[11px]">{PROFILE_INFO.email}</span>
                            </>
                          )
                        ) : (
                          <>
                            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{action.label}</span>
                          </>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <div ref={threadEndRef} />
          </div>

          {/* Quick Visitor Query Suggestions */}
          <div className="px-3.5 py-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex items-center gap-1.5 overflow-x-auto">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => handleSendQuery(prompt)}
                className="px-2.5 py-1 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface border border-light-outline-variant/50 dark:border-dark-outline-variant/50 text-[11px] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Query Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendQuery(inputValue);
            }}
            className="p-3 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-2"
          >
            <label htmlFor="bot-query-input" className="sr-only">
              اكتب استفسارك هنا
            </label>
            <input
              id="bot-query-input"
              type="text"
              maxLength={300}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="اسأل عن مشروع، تقنية، أو معمارية..."
              className="flex-1 min-w-0 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 text-xs sm:text-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
            />
            <button
              type="submit"
              aria-label="إرسال الاستفسار"
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-light-primary dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary-container shrink-0 cursor-pointer hover:opacity-90"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
