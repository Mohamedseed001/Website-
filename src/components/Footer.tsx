import type { ActiveRoute } from './Navbar';

interface FooterProps {
  onNavigate: (route: ActiveRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-right">
        <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          © 2026 mando store — جميع المشاريع مفتوحة المصدر تحت رخصة MIT.
        </p>
        <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <button
            type="button"
            onClick={() => onNavigate('contact')}
            className="hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
          >
            الأسئلة الشائعة
          </button>
          <button
            type="button"
            onClick={() => onNavigate('benchmarks')}
            className="hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
          >
            سجل الإصدارات
          </button>
          <button
            type="button"
            onClick={() => onNavigate('roadmap')}
            className="hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
          >
            خريطة الطريق
          </button>
          <button
            type="button"
            onClick={() => onNavigate('blog')}
            className="hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
          >
            المدونة
          </button>
        </div>
      </div>
    </footer>
  );
}
