import { useMemo, useState } from 'react';
import { BENCHMARK_SUITES, CHANGELOG_ENTRIES } from '../data/portfolioData';
import type { BenchmarkMetricKey, Project, ReleaseType } from '../types/portfolio';
import { filterChangelog } from '../utils/portfolioEngine';

const METRIC_INFO: Record<
  BenchmarkMetricKey,
  { label: string; unit: string; hint: string; lowerIsBetter: boolean }
> = {
  throughput: {
    label: 'معدل التنفيذ (Throughput)',
    unit: 'ops/s',
    hint: 'الأعلى أفضل',
    lowerIsBetter: false,
  },
  latency: {
    label: 'زمن الاستجابة (Latency)',
    unit: 'ms',
    hint: 'الأقل أفضل',
    lowerIsBetter: true,
  },
  bundleSize: {
    label: 'حجم الحزمة (Bundle)',
    unit: 'KB',
    hint: 'الأقل أفضل',
    lowerIsBetter: true,
  },
};

const RELEASE_FILTERS: Array<{ id: ReleaseType; label: string }> = [
  { id: 'all', label: 'كل التحديثات' },
  { id: 'performance', label: 'تحسين أداء' },
  { id: 'feature', label: 'ميزة جديدة' },
  { id: 'fix', label: 'إصلاح' },
];

export function BenchmarksView({ projects = [] }: { projects?: Project[] }) {
  const [suiteId, setSuiteId] = useState(BENCHMARK_SUITES[0].id);
  const [metric, setMetric] = useState<BenchmarkMetricKey>('throughput');
  const [changelogProject, setChangelogProject] = useState('all');
  const [releaseType, setReleaseType] = useState<ReleaseType>('all');

  const activeSuite =
    BENCHMARK_SUITES.find((s) => s.id === suiteId) ?? BENCHMARK_SUITES[0];
  const metricMeta = METRIC_INFO[metric];

  const maxMetricValue = useMemo(() => {
    return Math.max(...activeSuite.engines.map((e) => e[metric]), 1);
  }, [activeSuite, metric]);

  const filteredChangelog = useMemo(() => {
    return filterChangelog(CHANGELOG_ENTRIES, changelogProject, releaseType);
  }, [changelogProject, releaseType]);

  return (
    <div className="flex flex-col gap-12">
      {/* Benchmarks Section */}
      <section aria-labelledby="benchmarks-heading" className="flex flex-col gap-6">
        <div className="flex flex-col gap-2 max-w-2xl">
          <h1
            id="benchmarks-heading"
            className="font-headline text-3xl md:text-4xl font-bold text-light-on-surface dark:text-dark-on-surface text-balance"
          >
            مقارنة الأداء وسجل الإصدارات
          </h1>
          <p className="text-base text-light-on-surface-variant dark:text-dark-on-surface-variant">
            قياسات معيارية حقيقية لمكتبات mando store مقارنة بالحلول الشائعة، مع متابعة زمنية للتحديثات.
          </p>
        </div>

        <div className="min-w-0 p-4 sm:p-6 md:p-8 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {BENCHMARK_SUITES.map((suite) => (
                <button
                  key={suite.id}
                  type="button"
                  onClick={() => setSuiteId(suite.id)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium cursor-pointer transition-colors ${
                    suiteId === suite.id
                      ? 'bg-light-primary dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary-container'
                      : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {suite.title}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-light-surface-container dark:bg-dark-surface-container">
              {(Object.keys(METRIC_INFO) as BenchmarkMetricKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setMetric(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    metric === key
                      ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {METRIC_INFO[key].label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-3">
            <span>{activeSuite.subtitle}</span>
            <span dir="ltr" className="font-mono">
              {activeSuite.environment} · {metricMeta.hint}
            </span>
          </div>

          {/* Visual Comparison Bars */}
          <div className="flex flex-col gap-4" data-testid="benchmark-bars">
            {activeSuite.engines.map((engine) => {
              const val = engine[metric];
              const pct = Math.max(4, Math.round((val / maxMetricValue) * 100));
              return (
                <div key={engine.name} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span
                      dir="ltr"
                      className={`font-mono ${
                        engine.isMando
                          ? 'font-bold text-light-primary dark:text-dark-primary'
                          : 'text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      {engine.name}
                    </span>
                    <span
                      dir="ltr"
                      className="font-mono tabular-nums text-xs font-semibold text-light-on-surface dark:text-dark-on-surface"
                    >
                      {val.toLocaleString('en-US')} {metricMeta.unit}
                    </span>
                  </div>
                  <div className="h-3 w-full rounded-full bg-light-surface-container dark:bg-dark-surface-container overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        engine.isMando
                          ? 'bg-light-primary dark:bg-dark-primary-container'
                          : 'bg-light-outline/45 dark:bg-dark-outline/45'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Tabular Summary */}
          <div className="overflow-x-auto pt-2 -mx-1 px-1">
            <table className="w-full min-w-[460px] text-sm border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <th className="py-2.5 text-right font-medium">المحرك</th>
                  <th className="py-2.5 text-left font-medium">العمليات / ثانية</th>
                  <th className="py-2.5 text-left font-medium">الكمون (ms)</th>
                  <th className="py-2.5 text-left font-medium">الحجم (KB)</th>
                </tr>
              </thead>
              <tbody>
                {activeSuite.engines.map((engine) => (
                  <tr
                    key={engine.name}
                    className="border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50 last:border-none"
                  >
                    <td dir="ltr" className="py-3 text-right font-mono font-medium">
                      {engine.name}
                    </td>
                    <td dir="ltr" className="py-3 text-left font-mono tabular-nums">
                      {engine.throughput.toLocaleString('en-US')}
                    </td>
                    <td dir="ltr" className="py-3 text-left font-mono tabular-nums">
                      {engine.latency.toFixed(2)}
                    </td>
                    <td dir="ltr" className="py-3 text-left font-mono tabular-nums">
                      {engine.bundleSize}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Changelog Section */}
      <section id="changelog" aria-labelledby="changelog-heading" className="flex flex-col gap-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2
              id="changelog-heading"
              className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface"
            >
              سجل الإصدارات والتحديثات
            </h2>
            <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              توثيق مستمر لكل إصدار وما يتضمنه من تحسينات وإصلاحات.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="تصفية السجل حسب المشروع"
              value={changelogProject}
              onChange={(e) => setChangelogProject(e.target.value)}
              className="w-full sm:w-auto rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 text-sm text-light-on-surface dark:text-dark-on-surface"
            >
              <option value="all">جميع السجلات</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
              {RELEASE_FILTERS.map((rf) => (
                <button
                  key={rf.id}
                  type="button"
                  onClick={() => setReleaseType(rf.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    releaseType === rf.id
                      ? 'bg-light-primary dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary-container'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {rf.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          {filteredChangelog.length === 0 ? (
            <div className="p-8 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-center text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              لا توجد إصدارات مطابقة لهذا الفلتر.
            </div>
          ) : (
            filteredChangelog.map((entry) => (
              <article
                key={entry.id}
                className="min-w-0 p-5 sm:p-6 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span className="font-semibold text-light-primary dark:text-dark-secondary">
                      {entry.projectName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span dir="ltr" className="font-mono font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {entry.version}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{entry.typeLabel}</span>
                  </div>
                  <span dir="ltr" className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {entry.date}
                  </span>
                </div>

                <h3 className="font-headline text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {entry.title}
                </h3>

                <ul className="space-y-1.5 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant list-disc list-inside">
                  {entry.changes.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
