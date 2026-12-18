import { useEffect, useMemo, useState } from 'react';
import { BenchmarksView } from './components/BenchmarksView';
import { BlogView } from './components/BlogView';
import { FaqContactView } from './components/FaqContactView';
import { Footer } from './components/Footer';
import { HeroAndStats } from './components/HeroAndStats';
import { Navbar, type ActiveRoute } from './components/Navbar';
import { ProjectBotWidget } from './components/ProjectBotWidget';
import { ProjectDetailView } from './components/ProjectDetailView';
import { ProjectsSection } from './components/ProjectsSection';
import { RoadmapView } from './components/RoadmapView';
import type { ProjectCategory } from './types/portfolio';
import { filterProjects } from './utils/portfolioEngine';
import { loadRegisteredMetadataProjects } from './utils/projectMetadataLoader';

const THEME_STORAGE_KEY = 'mando_theme_mode';

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light') return false;
      return true;
    } catch {
      return true;
    }
  });

  const [activeRoute, setActiveRoute] = useState<ActiveRoute>('home');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<ProjectCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  useEffect(() => {
    const rawPath =
      window.location.pathname.replace(/^\/+|\/+$/g, '') ||
      window.location.hash.replace(/^#\/?/, '');
    const validRoutes: ActiveRoute[] = [
      'home',
      'project',
      'blog',
      'benchmarks',
      'roadmap',
      'contact',
    ];
    if (validRoutes.includes(rawPath as ActiveRoute)) {
      setActiveRoute(rawPath as ActiveRoute);
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  const metadataProjects = useMemo(() => loadRegisteredMetadataProjects(), []);

  const filteredProjects = useMemo(
    () => filterProjects(metadataProjects, selectedCategory, searchQuery),
    [metadataProjects, selectedCategory, searchQuery]
  );

  const activeProject = useMemo(
    () => metadataProjects.find((p) => p.id === selectedProjectId) ?? metadataProjects[0] ?? null,
    [metadataProjects, selectedProjectId]
  );

  const navigateTo = (route: ActiveRoute, sectionId?: string) => {
    setActiveRoute(route);
    if (sectionId) {
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const openProjectDetail = (projectId: string) => {
    setSelectedProjectId(projectId);
    setActiveRoute('project');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface transition-colors duration-150">
      <Navbar
        activeRoute={activeRoute}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        onNavigate={navigateTo}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 md:py-12 flex flex-col gap-10 md:gap-12 justify-center">
        {activeRoute === 'home' && (
          <>
            <HeroAndStats
              metadataProjectCount={metadataProjects.length}
              onJumpToContact={() => navigateTo('contact')}
              onJumpToProjects={() => navigateTo('home', 'projects')}
            />
            {metadataProjects.length > 0 && (
              <ProjectsSection
                allProjects={metadataProjects}
                projects={filteredProjects}
                selectedCategory={selectedCategory}
                searchQuery={searchQuery}
                onSelectCategory={setSelectedCategory}
                onChangeSearch={setSearchQuery}
                onOpenProject={openProjectDetail}
              />
            )}
          </>
        )}

        {activeRoute === 'project' && activeProject && (
          <ProjectDetailView
            project={activeProject}
            isDark={isDark}
            onBack={() => navigateTo('home', 'projects')}
          />
        )}

        {activeRoute === 'blog' && (
          <BlogView projects={metadataProjects} onOpenProject={openProjectDetail} />
        )}

        {activeRoute === 'benchmarks' && <BenchmarksView projects={metadataProjects} />}

        {activeRoute === 'roadmap' && <RoadmapView projects={metadataProjects} />}

        {activeRoute === 'contact' && <FaqContactView />}
      </main>

      <Footer onNavigate={(route) => navigateTo(route)} />

      <ProjectBotWidget
        projects={metadataProjects}
        onOpenProject={openProjectDetail}
        onNavigateContact={() => navigateTo('contact')}
      />
    </div>
  );
}
