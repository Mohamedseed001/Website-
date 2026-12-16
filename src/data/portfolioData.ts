import type {
  BlogArticle,
  BenchmarkSuite,
  ChangelogEntry,
  FaqItem,
  RoadmapItem,
} from '../types/portfolio';

export const PROFILE_INFO = {
  brandName: 'mando store',
  domain: 'mando.store',
  developerName: 'مَندو — Full-Stack & Flutter Developer',
  tagline: 'مطور تطبيقات Flutter ومنصات ويب Full-Stack متكاملة',
  bio: 'متخصص في تصميم وبناء تطبيقات الهواتف متعددة المنصات باستخدام Flutter و Dart، وتطوير تطبيقات الويب والخدمات الخلفية المتكاملة (React, TypeScript, Node.js, PostgreSQL) ببنية نظيفة وأداء عملي.',
  email: 'Pvxmando01020@gmail.com',
  githubUrl: 'https://github.com/mando-store',
  location: 'متاح لتطوير تطبيقات الجوال ومنصات الويب',
};

export const BLOG_ARTICLES: BlogArticle[] = [
  {
    id: 'flutter-clean-architecture',
    title: 'هيكلة تطبيقات Flutter القابلة للتوسع باستخدام Clean Architecture و Riverpod',
    category: 'تطوير Flutter',
    date: '2026-11-18',
    readTimeMinutes: 7,
    excerpt:
      'كيف تفصل منطق الأعمال عن واجهات المستخدم في Flutter لضمان سهولة الاختبار وسرعة إضافة الميزات الجديدة دون تعقيد.',
    content: [
      'عند نمو تطبيقات Flutter، يؤدي خلط استدعاءات الشبكة داخل الـ Widgets مباشرة إلى صعوبة الصيانة وتكرار الأخطاء في إدارة الحالة.',
      'تقسيم المشروع إلى طبقات Data و Domain و Presentation مع حقن الاعتماديات عبر Riverpod يتيح اختبار منطق التطبيق بالكامل خارج واجهة المستخدم وبناء ميزات مستقلة.',
      'كما أن توحيد معالجة الأخطاء عبر Result Type يجعل استجابة الواجهة لحالات التحميل والانقطاع متوقعة وسلسة للمستخدم.',
    ],
    codeTitle: 'نموذج AsyncNotifier لإدارة الحالة في Flutter',
    codeSnippet: `class ProjectsController extends AsyncNotifier<List<ProjectModel>> {
  @override
  Future<List<ProjectModel>> build() async {
    return ref.read(projectsRepositoryProvider).fetchAll();
  }
}`,
    relatedProjectId: '',
  },
  {
    id: 'fullstack-type-safety',
    title: 'توحيد الأنواع بين الواجهة والخادم في مشاريع Full-Stack TypeScript',
    category: 'تطوير Full-Stack',
    date: '2026-10-29',
    readTimeMinutes: 5,
    excerpt:
      'استراتيجيات مشاركة العقود البرمجية والتحقق من المدخلات بين React و Node.js و PostgreSQL لتقليل أخطاء التكامل.',
    content: [
      'أكثر ما يبطئ فرق التطوير في الأنظمة المتكاملة هو اختلاف شكل البيانات المتوقعة بين واجهة React ونهايات REST API الخلفية.',
      'باعتماد مخططات تحقق مشتركة (Shared Schemas) ومعالجة الأخطاء بأسلوب موحد، تكتشف أي تغييرات في الحقول أثناء البناء قبل الوصول للإنتاج.',
      'كما يضمن عزل طبقة الوصول لقاعدة البيانات فصلاً واضحاً يسهّل التوسع ومراجعة الاستعلامات.',
    ],
    codeTitle: 'مثال طبقة خدمة متكاملة في Node.js + TypeScript',
    codeSnippet: `export interface ApiResponse<T> {
  ok: boolean;
  data: T;
  timestamp: string;
}`,
    relatedProjectId: '',
  },
  {
    id: 'rtl-developer-ux',
    title: 'تصميم واجهات عربية احترافية متجاوبة للويب والجوال',
    category: 'تجربة المستخدم',
    date: '2026-10-04',
    readTimeMinutes: 6,
    excerpt:
      'قواعد عملية لضبط اتجاه RTL وعزل النصوص البرمجية والأرقام الجدولية في React و Flutter.',
    content: [
      'الجمع بين النصوص العربية والأكواد أو الإيميلات يسبب غالباً انعكاساً غير مقصود لعلامات الترقيم إذا لم تُضبط حدود الاتجاه بدقة.',
      'استخدام `dir="ltr"` لعناصر الكود والبريد الإلكتروني في الويب، و `Directionality` الصريح في Flutter يحافظان على قراءة سليمة في مختلف الشاشات.',
    ],
    codeTitle: 'ضبط العزل الاتجاهي للعناصر التقنية',
    codeSnippet: `<span dir="ltr" className="font-mono tabular-nums">
  Pvxmando01020@gmail.com
</span>`,
    relatedProjectId: '',
  },
];

export const BENCHMARK_SUITES: BenchmarkSuite[] = [
  {
    id: 'flutter-render-bench',
    title: 'أداء قوائم البيانات الضخمة في Flutter',
    subtitle: 'مقارنة استهلاك الإطارات وسلاسة التمرير عند عرض 5,000 عنصر',
    environment: 'Flutter 3.24 · Impeller Engine · 60/120 FPS Target',
    engines: [
      { name: 'SliverList.builder + RepaintBoundary', isMando: true, throughput: 120, latency: 4.1, bundleSize: 18 },
      { name: 'ListView.builder (Standard)', isMando: false, throughput: 95, latency: 8.6, bundleSize: 18 },
      { name: 'SingleChildScrollView + Column', isMando: false, throughput: 24, latency: 38.4, bundleSize: 18 },
    ],
  },
  {
    id: 'fullstack-api-bench',
    title: 'استجابة نقاط API المتكاملة (Node.js + PostgreSQL)',
    subtitle: 'قياس معدل الطلبات تحت ضغط متزامن مع تخزين مؤقت منظم',
    environment: 'Node.js 22 · PostgreSQL 16 · 100 Concurrent Connections',
    engines: [
      { name: 'Express + Prepared Pool + Cache', isMando: true, throughput: 18400, latency: 5.4, bundleSize: 42 },
      { name: 'Standard ORM Queries', isMando: false, throughput: 6200, latency: 16.1, bundleSize: 96 },
      { name: 'Uncached Dynamic Joins', isMando: false, throughput: 2100, latency: 44.8, bundleSize: 96 },
    ],
  },
];

export const CHANGELOG_ENTRIES: ChangelogEntry[] = [
  {
    id: 'cl-1',
    projectId: 'profile-core',
    projectName: 'النظام التعريفي والـ Metadata',
    version: 'v2.0.0',
    date: '2026-12-15',
    type: 'feature',
    typeLabel: 'ميزة جديدة',
    title: 'تحويل الواجهة إلى بطاقة تعريفية مباشرة مع تحميل تلقائي للمشاريع من الـ metadata',
    changes: [
      'إعادة تركيز الملف التعريفي على تخصص Full-Stack & Flutter Developer.',
      'تفعيل قراءة المشاريع تلقائياً من ملفات metadata.json عند إضافتها.',
      'تحديث بيانات التواصل المباشر إلى Pvxmando01020@gmail.com.',
    ],
  },
  {
    id: 'cl-2',
    projectId: 'profile-core',
    projectName: 'تجربة المستخدم',
    version: 'v1.5.0',
    date: '2026-12-10',
    type: 'performance',
    typeLabel: 'تحسين أداء',
    title: 'توافق كامل مع جميع مقاسات الشاشات ودعم الوضعين الداكن والفاتح',
    changes: [
      'ضبط شبكة العرض المتجاوبة من 320px حتى 1440px+ دون تمرير أفقي.',
      'تحسين تباين الألوان ووضوح الأزرار في الوضعين الداكن والفاتح.',
    ],
  },
];

export const INITIAL_ROADMAP_ITEMS: RoadmapItem[] = [
  {
    id: 'rm-1',
    quarter: 'Q1 2027',
    projectName: 'Flutter Suite',
    title: 'إطلاق حزمة مكونات واجهة عربية جاهزة لتطبيقات Flutter',
    description: 'مجموعة Widgets مخصصة تدعم RTL والخطوط العربية والوضع الداكن افتراضياً.',
    status: 'in_progress',
    statusLabel: 'قيد التنفيذ',
    progress: 65,
    votes: 112,
  },
  {
    id: 'rm-2',
    quarter: 'Q1 2027',
    projectName: 'Full-Stack Starter',
    title: 'قالب Full-Stack متكامل (React + Node.js + PostgreSQL + Auth)',
    description: 'بنية جاهزة للإنتاج مع التحقق من البيانات والتوثيق البرمجي التلقائي.',
    status: 'planned',
    statusLabel: 'مخطط له',
    progress: 25,
    votes: 89,
  },
  {
    id: 'rm-3',
    quarter: 'Q4 2026',
    projectName: 'Portfolio Metadata',
    title: 'نظام عرض المشاريع التلقائي المعتمد على Metadata',
    description: 'اكتشاف وعرض أي مشروع جديد بمجرد إضافة ملف metadata الخاص به.',
    status: 'completed',
    statusLabel: 'مكتمل',
    progress: 100,
    votes: 145,
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-1',
    question: 'ما هي مجالات التطوير التي تتخصص فيها؟',
    answer:
      'أتخصص في تطوير تطبيقات الهواتف متعددة المنصات باستخدام Flutter و Dart، بالإضافة إلى بناء تطبيقات الويب الكاملة (Full-Stack) باستخدام React و TypeScript و Node.js وقواعد البيانات العلائقية.',
  },
  {
    id: 'faq-2',
    question: 'كيف يتم عرض المشاريع الجديدة في الموقع؟',
    answer:
      'يعتمد الموقع على نظام metadata تلقائي؛ بمجرد إضافة بيانات أي مشروع جديد في ملف metadata المخصص، يتعرف النظام عليه ويعرض بطاقته وتفاصيله تلقائياً دون تعديل الشيفرة.',
  },
  {
    id: 'faq-3',
    question: 'هل أنت متاح لتنفيذ تطبيقات Flutter أو مشاريع Full-Stack؟',
    answer:
      'نعم، يمكنك التواصل مباشرة عبر البريد Pvxmando01020@gmail.com أو استخدام نموذج التواصل السريع لمناقشة فكرة مشروعك أو طلب استشارة تقنية.',
  },
  {
    id: 'faq-4',
    question: 'ما هي آلية العمل وتسليم المشاريع؟',
    answer:
      'ألتزم ببنية كود نظيفة وقابلة للصيانة، مع اختبارات للوظائف الأساسية، وتوثيق واضح، ومتابعة مراحل البناء خطوة بخطوة حتى النشر.',
  },
];
