import fs from 'node:fs';
import path from 'node:path';
import { execSync, spawn } from 'node:child_process';
import { buildAutomatedProjectMetadata } from '../src/utils/readmeAnalyzer';
import type { ProjectMetadataInput, ProjectScreenshot } from '../src/types/portfolio';

interface RawProjectManifest {
  projects?: ProjectMetadataInput[];
}

const ROOT_DIR = process.cwd();
const PROJECT_SCAN_DIRS = [
  path.join(ROOT_DIR, 'projects'),
  path.join(ROOT_DIR, 'src', 'projects'),
];
const CENTRAL_MANIFEST_PATH = path.join(ROOT_DIR, 'src', 'metadata', 'projects.json');
const SCREENSHOTS_PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'screenshots');

function readJsonSafe<T>(filePath: string): T | undefined {
  if (!fs.existsSync(filePath)) return undefined;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
  } catch {
    return undefined;
  }
}

function readTextSafe(filePath: string): string {
  if (!fs.existsSync(filePath)) return '';
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch {
    return '';
  }
}

async function capturePlaywrightScreenshots(options: {
  projectId: string;
  targetUrl: string;
}): Promise<ProjectScreenshot[]> {
  if (process.argv.includes('--skip-screenshots')) {
    return [];
  }

  const outDir = path.join(SCREENSHOTS_PUBLIC_DIR, options.projectId);
  fs.mkdirSync(outDir, { recursive: true });

  const desktopOut = path.join(outDir, 'desktop.png');
  const mobileOut = path.join(outDir, 'mobile.png');

  try {
    // Dynamically load playwright installed in GitHub Actions CI without bundling it into Vite
    const pwName = 'playwright';
    const pw = (await import(pwName)) as {
      chromium: {
        launch: (opts: { headless: boolean }) => Promise<{
          newContext: (opts: { viewport: { width: number; height: number } }) => Promise<{
            newPage: () => Promise<{
              goto: (url: string, opts: { waitUntil: string; timeout: number }) => Promise<void>;
              screenshot: (opts: { path: string; fullPage: boolean }) => Promise<void>;
            }>;
            close: () => Promise<void>;
          }>;
          close: () => Promise<void>;
        }>;
      };
    };

    const browser = await pw.chromium.launch({ headless: true });
    try {
      const desktopContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const desktopPage = await desktopContext.newPage();
      await desktopPage.goto(options.targetUrl, { waitUntil: 'networkidle', timeout: 30000 });
      await desktopPage.screenshot({ path: desktopOut, fullPage: false });
      await desktopContext.close();

      const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const mobilePage = await mobileContext.newPage();
      await mobilePage.goto(options.targetUrl, { waitUntil: 'networkidle', timeout: 30000 });
      await mobilePage.screenshot({ path: mobileOut, fullPage: false });
      await mobileContext.close();
    } finally {
      await browser.close();
    }

    return [
      {
        id: `${options.projectId}-desktop`,
        title: 'واجهة سطح المكتب (Desktop)',
        caption: 'لقطة شاشة تلقائية عبر Playwright بدقة 1280×800.',
        variant: 'image',
        imageUrl: `/screenshots/${options.projectId}/desktop.png`,
        viewport: '1280×800',
        lines: [`Captured live from ${options.targetUrl}`],
        metrics: [
          { label: 'الدقة', value: '1280×800' },
          { label: 'الأداة', value: 'Playwright' },
          { label: 'الوضع', value: 'Live' },
        ],
      },
      {
        id: `${options.projectId}-mobile`,
        title: 'واجهة الجوال (Mobile)',
        caption: 'لقطة شاشة تلقائية عبر Playwright بدقة 390×844.',
        variant: 'image',
        imageUrl: `/screenshots/${options.projectId}/mobile.png`,
        viewport: '390×844',
        lines: [`Captured responsive view from ${options.targetUrl}`],
        metrics: [
          { label: 'الدقة', value: '390×844' },
          { label: 'التجاوب', value: 'Mobile' },
          { label: 'الأداة', value: 'Playwright' },
        ],
      },
    ];
  } catch (err) {
    console.warn(`[automate-projects] Screenshot capture skipped for ${options.projectId}:`, err);
    return [];
  }
}

async function runPreviewAndCapture(
  projectDir: string,
  projectId: string,
  previewCommand?: string,
  previewPort = 4173
): Promise<ProjectScreenshot[]> {
  if (!previewCommand || process.argv.includes('--skip-screenshots')) return [];

  if (fs.existsSync(path.join(projectDir, 'package.json'))) {
    execSync('npm install --legacy-peer-deps --ignore-scripts', { cwd: projectDir, stdio: 'inherit' });
  }

  const child = spawn(previewCommand, {
    cwd: projectDir,
    shell: true,
    stdio: 'ignore',
    detached: true,
  });

  await new Promise((resolve) => setTimeout(resolve, 4000));
  try {
    return await capturePlaywrightScreenshots({
      projectId,
      targetUrl: `http://127.0.0.1:${previewPort}`,
    });
  } finally {
    if (child.pid) {
      try {
        process.kill(-child.pid);
      } catch {
        // Ignore cleanup errors
      }
    }
  }
}

async function main() {
  const giscusConfig = {
    repo: process.env.GISCUS_REPO,
    repoId: process.env.GISCUS_REPO_ID,
    category: process.env.GISCUS_CATEGORY || 'General',
    categoryId: process.env.GISCUS_CATEGORY_ID,
  };

  const discoveredDirs = new Map<string, string>();
  for (const baseDir of PROJECT_SCAN_DIRS) {
    if (!fs.existsSync(baseDir)) continue;
    for (const entry of fs.readdirSync(baseDir, { withFileTypes: true })) {
      if (entry.isDirectory() && !entry.name.startsWith('.')) {
        discoveredDirs.set(entry.name, path.join(baseDir, entry.name));
      }
    }
  }

  const generatedProjects: ProjectMetadataInput[] = [];

  for (const [projectId, projectDir] of discoveredDirs.entries()) {
    const readmeContent =
      readTextSafe(path.join(projectDir, 'README.md')) ||
      readTextSafe(path.join(projectDir, 'readme.md'));
    const packageJson = readJsonSafe<Record<string, unknown>>(path.join(projectDir, 'package.json'));
    const pubspecYaml = readTextSafe(path.join(projectDir, 'pubspec.yaml'));
    const hasDockerfile = fs.existsSync(path.join(projectDir, 'Dockerfile'));
    const existingMetadata = readJsonSafe<
      Partial<ProjectMetadataInput> & { previewCommand?: string; previewPort?: number }
    >(path.join(projectDir, 'metadata.json'));

    const draft = buildAutomatedProjectMetadata({
      id: projectId,
      readmeContent,
      packageJson,
      pubspecYaml,
      hasDockerfile,
      existingMetadata,
      giscusConfig,
    });

    let capturedScreenshots: ProjectScreenshot[] = [];
    if (draft.liveUrl) {
      capturedScreenshots = await capturePlaywrightScreenshots({
        projectId,
        targetUrl: draft.liveUrl,
      });
    } else if (existingMetadata?.previewCommand) {
      capturedScreenshots = await runPreviewAndCapture(
        projectDir,
        projectId,
        existingMetadata.previewCommand,
        existingMetadata.previewPort ?? 4173
      );
    }

    const finalMetadata = buildAutomatedProjectMetadata({
      id: projectId,
      readmeContent,
      packageJson,
      pubspecYaml,
      hasDockerfile,
      existingMetadata,
      capturedScreenshots,
      giscusConfig,
    });

    const targetMetaDir = path.join(ROOT_DIR, 'src', 'projects', projectId);
    fs.mkdirSync(targetMetaDir, { recursive: true });
    fs.writeFileSync(
      path.join(targetMetaDir, 'metadata.json'),
      `${JSON.stringify(finalMetadata, null, 2)}\n`,
      'utf8'
    );

    generatedProjects.push(finalMetadata);
  }

  const existingManifest = readJsonSafe<RawProjectManifest>(CENTRAL_MANIFEST_PATH) ?? {};
  const mergedById = new Map<string, ProjectMetadataInput>();
  for (const item of existingManifest.projects ?? []) {
    if (item?.id) mergedById.set(item.id, item);
  }
  for (const item of generatedProjects) {
    mergedById.set(item.id, item);
  }

  fs.mkdirSync(path.dirname(CENTRAL_MANIFEST_PATH), { recursive: true });
  fs.writeFileSync(
    CENTRAL_MANIFEST_PATH,
    `${JSON.stringify(
      {
        $schema:
          "Automatic project metadata registry. Managed automatically by GitHub Actions (sync-projects.yml).",
        projects: Array.from(mergedById.values()),
      },
      null,
      2
    )}\n`,
    'utf8'
  );

  console.log(
    `[automate-projects] Synced ${generatedProjects.length} project folder(s) and ${mergedById.size} total manifest project(s).`
  );
}

main().catch((err) => {
  console.error('[automate-projects] Fatal error:', err);
  process.exit(1);
});
