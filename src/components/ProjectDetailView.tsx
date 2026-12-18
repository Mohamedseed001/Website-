import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  ExternalLink,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import type { Project, ProjectScreenshot } from '../types/portfolio';
import { formatCompactNumber } from '../utils/portfolioEngine';
import { sanitizeAssetOrHttpsUrl, sanitizeHttpUrl } from '../utils/security';
import { ProjectCommentsSection } from './ProjectCommentsSection';
import { TechIcon } from './TechIcon';

interface ProjectDetailViewProps {
  project: Project;
  isDark: boolean;
  onBack: () => void;
}

function ScreenshotCanvas({
  shot,
  large = false,
}: {
  shot: ProjectScreenshot;
  large?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest overflow-hidden flex flex-col ${
        large ? 'p-6 gap-5' : 'p-5 gap-4'
      }`}
    >
      <div className="flex items-center justify-between gap-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-3">
        <span className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
          {shot.title}
        </span>
        <span dir="ltr" className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {shot.variant}
        </span>
      </div>

      {sanitizeAssetOrHttpsUrl(shot.imageUrl) ? (
        <div className="rounded-lg overflow-hidden border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container dark:bg-dark-surface-container">
          <img
            src={sanitizeAssetOrHttpsUrl(shot.imageUrl)}
            alt={shot.title}
            className="w-full h-auto max-h-[360px] object-contain mx-auto"
          />
        </div>
      ) : (
        <div className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container p-4 font-mono text-xs leading-6 text-light-on-surface dark:text-dark-on-surface space-y-1.5 overflow-x-auto">
          {shot.lines.map((line, i) => {
            const isLtrLine =
              shot.variant === 'terminal' || /^[\x00-\x7F]+$/.test(line.trim());
            return (
              <div
                key={i}
                dir={isLtrLine ? 'ltr' : 'rtl'}
                className={`${isLtrLine ? 'text-left' : 'text-right font-body'} ${
                  i === 0 ? 'text-light-primary dark:text-dark-primary font-semibold' : ''
                }`}
              >
                {line}
              </div>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 min-[380px]:grid-cols-3 gap-2.5 sm:gap-3">
        {shot.metrics.map((metric) => (
          <div
            key={metric.label}
            className="p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant/50 dark:border-dark-outline-variant/50"
          >
            <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {metric.label}
            </div>
            <div dir="ltr" className="font-mono tabular-nums text-sm font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
              {metric.value}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function InteractiveWalkthroughPlayer({
  project,
  isDark,
}: {
  project: Project;
  isDark: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSec, setCurrentSec] = useState(0);
  const [speed, setSpeed] = useState<1 | 1.5>(1);

  const duration = project.videoDurationSec;

  const activeChapterIndex = project.videoChapters.reduce((acc, ch, idx) => {
    return currentSec >= ch.timestampSec ? idx : acc;
  }, 0);
  const activeChapter = project.videoChapters[activeChapterIndex] ?? project.videoChapters[0];

  useEffect(() => {
    if (!isPlaying) return;
    let lastTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const deltaSec = ((now - lastTime) / 1000) * speed;
      lastTime = now;
      setCurrentSec((prev) => {
        const next = prev + deltaSec;
        if (next >= duration) {
          setIsPlaying(false);
          return duration;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, speed, duration]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = 760;
    const height = 340;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Background matching theme
    ctx.fillStyle = isDark ? '#110D0D' : '#1F1A1A';
    ctx.fillRect(0, 0, width, height);

    // Subtle header bar inside player
    ctx.fillStyle = '#231E1E';
    ctx.fillRect(0, 0, width, 42);
    ctx.fillStyle = '#5A4138';
    ctx.fillRect(0, 42, width, 1);

    // Header label (LTR anchored on left)
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#E2BFB2';
    ctx.font = '500 13px "Space Mono", monospace';
    ctx.fillText(`mando.store · ${project.englishName} (${project.version})`, 24, 26);

    if (activeChapter) {
      const chapterStart = activeChapter.timestampSec;
      const nextChapterStart =
        project.videoChapters[activeChapterIndex + 1]?.timestampSec ?? duration;
      const chapterSpan = Math.max(1, nextChapterStart - chapterStart);
      const localProgress = Math.min(1, Math.max(0, (currentSec - chapterStart) / chapterSpan));

      // Chapter title badge text (Arabic RTL anchored on right)
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#FFC640';
      ctx.font = '600 14px "Rubik", sans-serif';
      ctx.fillText(`الفصل ${activeChapterIndex + 1}: ${activeChapter.title}`, width - 24, 76);

      // Typed command animation (LTR anchored on left)
      const cmd = `$ ${activeChapter.command}`;
      const visibleChars = Math.max(8, Math.floor(cmd.length * Math.min(1, localProgress * 1.8)));
      ctx.direction = 'ltr';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#FFB599';
      ctx.font = '400 14px "Space Mono", monospace';
      ctx.fillText(cmd.slice(0, visibleChars), 24, 116);

      // Output lines appear progressively (auto-detect Arabic vs ASCII)
      activeChapter.outputLines.forEach((line, idx) => {
        const threshold = 0.28 + idx * 0.28;
        if (localProgress >= threshold || currentSec === 0) {
          const hasArabic = /[\u0600-\u06FF]/.test(line);
          ctx.fillStyle = idx === 0 ? '#34D399' : '#EAE0E0';
          if (hasArabic) {
            ctx.direction = 'rtl';
            ctx.textAlign = 'right';
            ctx.font = '400 13px "Rubik", sans-serif';
            ctx.fillText(line, width - 24, 160 + idx * 32);
          } else {
            ctx.direction = 'ltr';
            ctx.textAlign = 'left';
            ctx.font = '400 13px "Space Mono", monospace';
            ctx.fillText(line, 24, 160 + idx * 32);
          }
        }
      });

      // Live throughput meter visualization
      const barY = 250;
      ctx.fillStyle = '#2E2929';
      ctx.fillRect(24, barY, width - 48, 12);
      ctx.fillStyle = '#F66018';
      ctx.fillRect(24, barY, (width - 48) * (currentSec / duration), 12);

      ctx.direction = 'ltr';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#A98A7E';
      ctx.font = '400 12px "Space Mono", monospace';
      ctx.fillText(
        `Timeline ${currentSec.toFixed(1)}s / ${duration.toFixed(0)}s · ${isPlaying ? 'PLAYING' : 'PAUSED'}`,
        24,
        294
      );
    }
  }, [activeChapter, activeChapterIndex, currentSec, duration, isDark, isPlaying, project]);

  const formatTime = (sec: number) => {
    const s = Math.floor(sec);
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  };

  return (
    <div className="min-w-0 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 sm:p-5 flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="font-headline text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
            فيديو توضيحي تفاعلي للتشغيل
          </h3>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {activeChapter?.summary}
          </p>
        </div>
        <span dir="ltr" className="font-mono tabular-nums text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {formatTime(currentSec)} / {formatTime(duration)}
        </span>
      </div>

      <canvas
        ref={canvasRef}
        dir="ltr"
        data-testid="walkthrough-canvas"
        aria-label={`عرض توضيحي لمشروع ${project.name}`}
        className="w-full aspect-[760/340] rounded-xl border border-light-outline-variant dark:border-dark-outline-variant"
      />

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (currentSec >= duration) setCurrentSec(0);
              setIsPlaying((prev) => !prev);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-light-primary dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary-container text-xs font-medium cursor-pointer"
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                <span>إيقاف مؤقت</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>تشغيل الشرح</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setCurrentSec(0);
            }}
            aria-label="إعادة تشغيل الفيديو من البداية"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setSpeed((s) => (s === 1 ? 1.5 : 1))}
            className="px-3 py-1.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant font-mono text-xs cursor-pointer"
          >
            {speed}x
          </button>
        </div>

        <div className="w-full sm:w-auto sm:flex-1 sm:min-w-[180px]">
          <label htmlFor="video-scrubber" className="sr-only">
            شريط تقدم الفيديو التوضيحي
          </label>
          <input
            id="video-scrubber"
            type="range"
            min={0}
            max={duration}
            step={0.5}
            value={currentSec}
            onChange={(e) => setCurrentSec(Number(e.target.value))}
            className="w-full accent-light-primary dark:accent-dark-primary-container cursor-pointer"
          />
        </div>
      </div>

      {/* Chapters */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        {project.videoChapters.map((ch, idx) => (
          <button
            key={ch.id}
            type="button"
            onClick={() => {
              setCurrentSec(ch.timestampSec);
              setIsPlaying(true);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              idx === activeChapterIndex
                ? 'bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary border border-light-primary/40 dark:border-dark-primary/40'
                : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            {idx + 1}. {ch.title}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ProjectDetailView({ project, isDark, onBack }: ProjectDetailViewProps) {
  const [selectedShotIdx, setSelectedShotIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [showLivePreview, setShowLivePreview] = useState(false);
  const [copiedKey, setCopiedKey] = useState<'install' | 'api' | null>(null);

  const activeShot = project.screenshots[selectedShotIdx] ?? project.screenshots[0];

  useEffect(() => {
    setSelectedShotIdx(0);
    setLightboxOpen(false);
  }, [project.id]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen]);

  const handleCopy = async (text: string, key: 'install' | 'api') => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
    } catch {
      // Ignore clipboard permission errors
    }
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="flex flex-col gap-10">
      {/* Breadcrumb & Header */}
      <div className="flex flex-col gap-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 self-start text-sm font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
          <span>العودة إلى قائمة المشاريع</span>
        </button>

        <div className="p-5 sm:p-6 md:p-8 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="min-w-0 flex flex-col gap-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span>{project.categoryLabel}</span>
              <span aria-hidden="true">·</span>
              <span dir="ltr" className="font-mono">{project.version}</span>
              <span aria-hidden="true">·</span>
              <span>الحالة: {project.statusLabel}</span>
              <span aria-hidden="true">·</span>
              <span>رخصة {project.license}</span>
              <span aria-hidden="true">·</span>
              <span dir="ltr" className="font-mono tabular-nums">
                {formatCompactNumber(project.downloads)} تحميل
              </span>
            </div>

            <h1 className="font-headline text-2xl sm:text-3xl md:text-4xl font-bold text-light-on-surface dark:text-dark-on-surface text-balance">
              {project.name}
            </h1>
            <p className="text-base leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              {project.description}
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {project.techStack.map((tech) => (
                <TechIcon key={tech} tech={tech} showLabel />
              ))}
            </div>
          </div>

          <div className="flex flex-wrap lg:flex-col gap-3 shrink-0">
            <a
              href={sanitizeHttpUrl(project.downloadUrl, { fallback: 'https://github.com/mando-store' })}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-light-primary dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary-container text-sm font-medium whitespace-nowrap"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>تحميل {project.version}</span>
            </a>
            <a
              href={sanitizeHttpUrl(project.repoUrl, { fallback: 'https://github.com/mando-store' })}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant text-sm font-medium whitespace-nowrap"
            >
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
              <span>مستودع GitHub</span>
            </a>
          </div>
        </div>
      </div>

      {/* Screenshots Gallery + Video Walkthrough */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6 items-start">
        {activeShot && (
          <div className="min-w-0 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 sm:p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-headline text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                  صور ولقطات من النظام
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {activeShot.caption}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label="تكبير اللقطة"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>تكبير</span>
              </button>
            </div>

            <ScreenshotCanvas shot={activeShot} />

            <div className="flex flex-wrap items-center gap-2">
              {project.screenshots.map((shot, idx) => (
                <button
                  key={shot.id}
                  type="button"
                  onClick={() => setSelectedShotIdx(idx)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    idx === selectedShotIdx
                      ? 'bg-light-primary dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary-container'
                      : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {shot.title}
                </button>
              ))}
            </div>
          </div>
        )}

        <InteractiveWalkthroughPlayer project={project} isDark={isDark} />
      </div>

      {/* Technical Documentation */}
      <section aria-labelledby="docs-heading" className="flex flex-col gap-5">
        <h2
          id="docs-heading"
          className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface"
        >
          التوثيق الفني والتركيب
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6">
          <div className="min-w-0 flex flex-col gap-5 p-5 sm:p-6 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                  أمر التثبيت السريع
                </h3>
                <button
                  type="button"
                  onClick={() => handleCopy(project.installCommand, 'install')}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high text-xs font-medium text-light-on-surface dark:text-dark-on-surface cursor-pointer"
                >
                  {copiedKey === 'install' ? (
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
                className="p-3.5 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant font-mono text-xs text-light-on-surface dark:text-dark-on-surface overflow-x-auto"
              >
                <code>{project.installCommand}</code>
              </pre>
            </div>

            <div className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                البنية المعمارية
              </h3>
              <ul className="space-y-2 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant list-disc list-inside">
                {project.architectureNotes.map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
              </ul>
            </div>

            {project.engineeringChallenges && project.engineeringChallenges.length > 0 && (
              <div className="flex flex-col gap-2">
                <h3 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                  التحديات البرمجية
                </h3>
                <ul className="space-y-2 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant list-disc list-inside">
                  {project.engineeringChallenges.map((challenge, idx) => (
                    <li key={idx}>{challenge}</li>
                  ))}
                </ul>
              </div>
            )}

            {project.implementedSolutions && project.implementedSolutions.length > 0 && (
              <div className="flex flex-col gap-2">
                <h3 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                  الحلول الهندسية المنفذة
                </h3>
                <ul className="space-y-2 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant list-disc list-inside">
                  {project.implementedSolutions.map((solution, idx) => (
                    <li key={idx}>{solution}</li>
                  ))}
                </ul>
              </div>
            )}

            {project.requirements.length > 0 && (
              <div className="flex flex-col gap-2">
                <h3 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                  متطلبات التشغيل
                </h3>
                <ul className="space-y-1.5 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant list-disc list-inside">
                  {project.requirements.map((req, idx) => (
                    <li key={idx}>{req}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="min-w-0 flex flex-col gap-3 p-5 sm:p-6 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                مثال استخدام البرمجة (API)
              </h3>
              <button
                type="button"
                onClick={() => handleCopy(project.apiSnippet, 'api')}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high text-xs font-medium text-light-on-surface dark:text-dark-on-surface cursor-pointer"
              >
                {copiedKey === 'api' ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>تم النسخ</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>نسخ الكود</span>
                  </>
                )}
              </button>
            </div>
            <pre
              dir="ltr"
              className="flex-1 p-4 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant font-mono text-xs leading-6 text-light-on-surface dark:text-dark-on-surface overflow-x-auto"
            >
              <code>{project.apiSnippet}</code>
            </pre>
          </div>
        </div>
      </section>

      {/* Live Preview Panel (when liveUrl is a verified HTTPS URL in metadata) */}
      {sanitizeHttpUrl(project.liveUrl) && (
        <section
          aria-labelledby="live-preview-heading"
          className="flex flex-col gap-4 p-5 sm:p-6 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                id="live-preview-heading"
                className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface"
              >
                المعاينة المباشرة للتطبيق
              </h2>
              <p dir="ltr" className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {sanitizeHttpUrl(project.liveUrl)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowLivePreview((prev) => !prev)}
                className="px-4 py-2 rounded-full bg-light-primary dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary-container text-xs font-medium cursor-pointer"
              >
                {showLivePreview ? 'إخفاء المعاينة' : 'فتح المعاينة المباشرة'}
              </button>
              <a
                href={sanitizeHttpUrl(project.liveUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                <span>فتح في تبويب مستقل</span>
              </a>
            </div>
          </div>

          {showLivePreview && (
            <div className="rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
              <iframe
                src={sanitizeHttpUrl(project.liveUrl)}
                title={`معاينة ${project.name}`}
                sandbox="allow-scripts allow-forms"
                referrerPolicy="no-referrer"
                className="w-full h-[460px] border-0"
                loading="lazy"
              />
            </div>
          )}
        </section>
      )}

      {/* Automatic Per-Project Comments Section */}
      <ProjectCommentsSection project={project} />

      {/* Lightbox Modal */}
      {lightboxOpen && activeShot && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeShot.title}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant p-4 sm:p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-headline text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                  {activeShot.title}
                </h3>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {activeShot.caption}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="إغلاق المعاينة"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <ScreenshotCanvas shot={activeShot} large />
          </div>
        </div>
      )}
    </div>
  );
}
