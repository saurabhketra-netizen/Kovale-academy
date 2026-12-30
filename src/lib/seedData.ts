import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase.ts';

export const HERO_IMAGE = '/src/assets/images/hero_learning_studio_1798605239320.jpg';
export const LEAD_INSTRUCTOR_IMAGE = '/src/assets/images/instructor_portrait_lead_1798605240748.jpg';

const COURSE_IMAGES = {
  fullstack: '/src/assets/images/course_fullstack_arch_1798605239052.jpg',
  data: '/src/assets/images/course_data_science_1798605237994.jpg',
  design: '/src/assets/images/course_ui_systems_1798605238778.jpg',
  security: '/src/assets/images/course_cloud_security_1798605238752.jpg',
};

export interface SeedResult {
  categories: number;
  instructors: number;
  courses: number;
  lessons: number;
  coupons: number;
}

export async function seedStarterCurriculum(): Promise<SeedResult> {
  const batch = writeBatch(db);

  const categories = [
    { id: 'cat-engineering', name: 'Software Engineering', slug: 'software-engineering', description: 'Production architecture, distributed backends, and TypeScript systems.', sortOrder: 1 },
    { id: 'cat-data', name: 'Data & Analytics', slug: 'data-analytics', description: 'Statistical modeling, SQL query tuning, and analytical pipelines.', sortOrder: 2 },
    { id: 'cat-design', name: 'Design Systems', slug: 'design-systems', description: 'Interface architecture, typographic rhythm, and accessible UI engineering.', sortOrder: 3 },
    { id: 'cat-security', name: 'Cloud & Security', slug: 'cloud-security', description: 'Identity boundaries, zero-trust infrastructure, and API hardening.', sortOrder: 4 },
  ];

  for (const cat of categories) {
    batch.set(doc(db, 'categories', cat.id), {
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      sortOrder: cat.sortOrder,
      createdAt: serverTimestamp(),
    });
  }

  const instructors = [
    {
      id: 'inst-arjun-mehta',
      name: 'Arjun Mehta',
      title: 'Principal Systems Architect',
      bio: 'Previously led core platform engineering for high-throughput fintech payment gateways processing 180M monthly transactions.',
      avatarUrl: LEAD_INSTRUCTOR_IMAGE,
      expertise: 'Distributed Systems, TypeScript, Payment Architecture',
    },
    {
      id: 'inst-claire-dubois',
      name: 'Claire Dubois',
      title: 'Staff Data Scientist',
      bio: 'Applied statistician focusing on causal inference, time-series forecasting, and production analytics warehouses.',
      avatarUrl: '',
      expertise: 'Statistical Modeling, PostgreSQL, BI Systems',
    },
    {
      id: 'inst-dev-nair',
      name: 'Devika Nair',
      title: 'Design Systems Lead',
      bio: 'Built multi-brand component libraries and WCAG-compliant editorial design languages for enterprise software teams.',
      avatarUrl: '',
      expertise: 'Typography, Design Tokens, Accessibility',
    },
    {
      id: 'inst-rohan-kapoor',
      name: 'Rohan Kapoor',
      title: 'Cloud Security Engineer',
      bio: 'Specializes in threat modeling, OAuth/OIDC authentication protocols, and automated security verification pipelines.',
      avatarUrl: '',
      expertise: 'Application Security, IAM, Infrastructure',
    },
  ];

  for (const inst of instructors) {
    batch.set(doc(db, 'instructors', inst.id), {
      name: inst.name,
      title: inst.title,
      bio: inst.bio,
      avatarUrl: inst.avatarUrl,
      expertise: inst.expertise,
      createdAt: serverTimestamp(),
    });
  }

  const courses = [
    {
      id: 'course-fullstack-arch',
      title: 'Full-Stack System Architecture with TypeScript',
      slug: 'fullstack-system-architecture-typescript',
      subtitle: 'Design resilient REST APIs, relational data layers, and production payment workflows from scratch.',
      description: 'An intensive, code-first curriculum covering clean layered backend architecture, request validation, idempotent webhook processing, authentication boundaries, and scalable React client patterns. Built for engineers ready to ship dependable commercial software.',
      categoryId: 'cat-engineering',
      categoryName: 'Software Engineering',
      instructorId: 'inst-arjun-mehta',
      instructorName: 'Arjun Mehta',
      level: 'Intermediate' as const,
      durationLabel: '18h 30m',
      durationMinutes: 1110,
      priceInr: 7999,
      discountPriceInr: 4499,
      thumbnailUrl: COURSE_IMAGES.fullstack,
      featured: true,
      bestseller: true,
      published: true,
      lessonCount: 4,
      enrollmentCount: 428,
      ratingAvg: 4.9,
      reviewCount: 94,
      highlights: [
        'Clean route-controller-service-repository separation',
        'Cryptographic HMAC payment verification & webhook safety',
        'Structured error handling, rate limiting, and CORS policies',
        'Downloadable architecture blueprints and starter checklists',
      ],
      lessons: [
        { id: 'lesson-1', title: 'Domain Boundaries & Layered API Architecture', description: 'Separating HTTP transport, validation, business logic, and persistence.', order: 1, durationMinutes: 28, isPreview: true, hasResource: true, resourceName: 'Architecture_Blueprint_v1.txt' },
        { id: 'lesson-2', title: 'Relational Modeling & Transaction Integrity', description: 'Designing normalized tables for users, orders, enrollments, and progress.', order: 2, durationMinutes: 36, isPreview: false, hasResource: true, resourceName: 'Schema_Checklist.txt' },
        { id: 'lesson-3', title: 'Secure Payment Gateways & HMAC Verification', description: 'Order creation, timing-safe signature validation, and webhook replay protection.', order: 3, durationMinutes: 42, isPreview: false, hasResource: true, resourceName: 'Webhook_Security_Guide.txt' },
        { id: 'lesson-4', title: 'Production Deployment, Logging & Rate Limiting', description: 'Deploying resilient Node services with clean environment separation.', order: 4, durationMinutes: 31, isPreview: false, hasResource: false, resourceName: '' },
      ],
    },
    {
      id: 'course-data-modeling',
      title: 'Applied Analytics & Statistical Modeling',
      slug: 'applied-analytics-statistical-modeling',
      subtitle: 'Turn raw operational records into defensible cohort, revenue, and retention decisions.',
      description: 'Learn how senior product and finance analysts structure data models, run hypothesis tests, evaluate conversion funnels, and build trustworthy dashboards with clear units, baselines, and uncertainty intervals.',
      categoryId: 'cat-data',
      categoryName: 'Data & Analytics',
      instructorId: 'inst-claire-dubois',
      instructorName: 'Claire Dubois',
      level: 'Intermediate' as const,
      durationLabel: '14h 15m',
      durationMinutes: 855,
      priceInr: 6499,
      discountPriceInr: 3499,
      thumbnailUrl: COURSE_IMAGES.data,
      featured: true,
      bestseller: true,
      published: true,
      lessonCount: 3,
      enrollmentCount: 312,
      ratingAvg: 4.8,
      reviewCount: 68,
      highlights: [
        'Designing clean revenue and monthly cohort tables',
        'Interpreting variance, confidence intervals, and outliers',
        'Structuring executive dashboards with tabular numeric clarity',
      ],
      lessons: [
        { id: 'lesson-1', title: 'Framing Metrics & Analytical Baselines', description: 'Choosing leading indicators over vanity counters.', order: 1, durationMinutes: 24, isPreview: true, hasResource: true, resourceName: 'Metric_Framework.txt' },
        { id: 'lesson-2', title: 'Cohort Retention & Monthly Revenue Analysis', description: 'Calculating net retention, ARPU, and seasonality accurately.', order: 2, durationMinutes: 34, isPreview: false, hasResource: true, resourceName: 'Cohort_SQL_Notes.txt' },
        { id: 'lesson-3', title: 'Communicating Findings to Leadership', description: 'Visual hierarchy and narrative clarity for analytical reviews.', order: 3, durationMinutes: 22, isPreview: false, hasResource: false, resourceName: '' },
      ],
    },
    {
      id: 'course-ui-systems',
      title: 'Editorial UI Engineering & Design Systems',
      slug: 'editorial-ui-engineering-design-systems',
      subtitle: 'Craft calm, high-contrast web interfaces with disciplined typography and reusable tokens.',
      description: 'Master the mathematical foundations of spacing, typographic scale, color allocation, accessibility contrast, and composable React component primitives using modern Tailwind CSS tokens.',
      categoryId: 'cat-design',
      categoryName: 'Design Systems',
      instructorId: 'inst-dev-nair',
      instructorName: 'Devika Nair',
      level: 'Beginner' as const,
      durationLabel: '11h 40m',
      durationMinutes: 700,
      priceInr: 5499,
      discountPriceInr: 2999,
      thumbnailUrl: COURSE_IMAGES.design,
      featured: true,
      bestseller: false,
      published: true,
      lessonCount: 3,
      enrollmentCount: 265,
      ratingAvg: 4.9,
      reviewCount: 51,
      highlights: [
        'Building token-driven palettes and typographic pairings',
        'Implementing keyboard focus rings and WCAG AA contrast',
        'Structuring responsive layouts without visual clutter',
      ],
      lessons: [
        { id: 'lesson-1', title: 'Typography Hierarchy & Measure Rules', description: 'Pairing display serifs with legible sans body type.', order: 1, durationMinutes: 25, isPreview: true, hasResource: true, resourceName: 'Type_Scale_Sheet.txt' },
        { id: 'lesson-2', title: 'Semantic Color Tokens & Contrast Budgets', description: 'Applying disciplined 60-30-10 color allocation.', order: 2, durationMinutes: 29, isPreview: false, hasResource: false, resourceName: '' },
        { id: 'lesson-3', title: 'Composable Cards, Tables & Empty States', description: 'Designing state-complete interfaces that scale gracefully.', order: 3, durationMinutes: 33, isPreview: false, hasResource: true, resourceName: 'Component_Audit.txt' },
      ],
    },
    {
      id: 'course-cloud-security',
      title: 'API Security, Identity & Zero-Trust Engineering',
      slug: 'api-security-identity-zero-trust',
      subtitle: 'Audit real applications for auth bypasses, injection flaws, and unsafe trust boundaries.',
      description: 'A practical engineering guide to threat modeling, role-based access control, secure session lifecycles, webhook verification, rate limiting, and defensive database rule design.',
      categoryId: 'cat-security',
      categoryName: 'Cloud & Security',
      instructorId: 'inst-rohan-kapoor',
      instructorName: 'Rohan Kapoor',
      level: 'Advanced' as const,
      durationLabel: '16h 00m',
      durationMinutes: 960,
      priceInr: 8999,
      discountPriceInr: 4999,
      thumbnailUrl: COURSE_IMAGES.security,
      featured: true,
      bestseller: true,
      published: true,
      lessonCount: 3,
      enrollmentCount: 198,
      ratingAvg: 4.9,
      reviewCount: 42,
      highlights: [
        'Strict RBAC enforcement and owner-scoped queries',
        'Preventing XSS, injection, CSRF, and parameter tampering',
        'Timing-safe signature verification and secret hygiene',
      ],
      lessons: [
        { id: 'lesson-1', title: 'Threat Modeling & Trust Boundaries', description: 'Mapping entry points, sensitive paths, and attacker leverage.', order: 1, durationMinutes: 32, isPreview: true, hasResource: true, resourceName: 'Threat_Model_Template.txt' },
        { id: 'lesson-2', title: 'Authentication, Sessions & Cookie Hardening', description: 'Evaluating token storage, expiration, and origin validation.', order: 2, durationMinutes: 38, isPreview: false, hasResource: false, resourceName: '' },
        { id: 'lesson-3', title: 'Database Security Rules & Red Team Testing', description: 'Blocking shadow fields, role escalation, and unauthorized reads.', order: 3, durationMinutes: 40, isPreview: false, hasResource: true, resourceName: 'Red_Team_Checklist.txt' },
      ],
    },
    {
      id: 'course-sql-mastery',
      title: 'Production PostgreSQL & Query Optimization',
      slug: 'production-postgresql-query-optimization',
      subtitle: 'Master indexing strategies, transactions, and execution plans for fast relational systems.',
      description: 'Deep dive into relational database internals: B-tree and composite indexes, MVCC isolation levels, safe migrations, connection pooling, and avoiding N+1 bottlenecks.',
      categoryId: 'cat-data',
      categoryName: 'Data & Analytics',
      instructorId: 'inst-arjun-mehta',
      instructorName: 'Arjun Mehta',
      level: 'Advanced' as const,
      durationLabel: '12h 20m',
      durationMinutes: 740,
      priceInr: 6999,
      discountPriceInr: 3999,
      thumbnailUrl: '',
      featured: false,
      bestseller: false,
      published: true,
      lessonCount: 2,
      enrollmentCount: 154,
      ratingAvg: 4.8,
      reviewCount: 31,
      highlights: [
        'Reading EXPLAIN ANALYZE output with confidence',
        'Foreign keys, constraints, and safe zero-downtime migrations',
      ],
      lessons: [
        { id: 'lesson-1', title: 'Schema Normalization & Constraint Design', description: 'Enforcing invariants at the database layer.', order: 1, durationMinutes: 30, isPreview: true, hasResource: false, resourceName: '' },
        { id: 'lesson-2', title: 'Composite Indexes & Locking Behavior', description: 'Tuning read-heavy queries while preserving write speed.', order: 2, durationMinutes: 35, isPreview: false, hasResource: true, resourceName: 'Index_Reference.txt' },
      ],
    },
    {
      id: 'course-react-patterns',
      title: 'Scalable React 19 Application Patterns',
      slug: 'scalable-react-19-application-patterns',
      subtitle: 'Structure modular client architectures with clean hooks, predictable state, and fast renders.',
      description: 'Learn how to architect medium-to-large React applications with strict TypeScript boundaries, accessible forms, optimistic UX, error boundaries, and zero unnecessary re-renders.',
      categoryId: 'cat-engineering',
      categoryName: 'Software Engineering',
      instructorId: 'inst-dev-nair',
      instructorName: 'Devika Nair',
      level: 'Beginner' as const,
      durationLabel: '10h 10m',
      durationMinutes: 610,
      priceInr: 4999,
      discountPriceInr: 2499,
      thumbnailUrl: '',
      featured: false,
      bestseller: false,
      published: true,
      lessonCount: 2,
      enrollmentCount: 210,
      ratingAvg: 4.7,
      reviewCount: 44,
      highlights: [
        'Feature-based module organization and strict typing',
        'Resilient loading, empty, and error state orchestration',
      ],
      lessons: [
        { id: 'lesson-1', title: 'Component Composition & State Boundaries', description: 'Keeping state local until sharing is strictly needed.', order: 1, durationMinutes: 27, isPreview: true, hasResource: false, resourceName: '' },
        { id: 'lesson-2', title: 'Data Fetching & Error Boundaries in Production', description: 'Preventing blank screens and handling transient failures cleanly.', order: 2, durationMinutes: 29, isPreview: false, hasResource: true, resourceName: 'React_Patterns_Checklist.txt' },
      ],
    },
  ];

  let totalLessons = 0;
  for (const c of courses) {
    batch.set(doc(db, 'courses', c.id), {
      title: c.title,
      slug: c.slug,
      subtitle: c.subtitle,
      description: c.description,
      categoryId: c.categoryId,
      categoryName: c.categoryName,
      instructorId: c.instructorId,
      instructorName: c.instructorName,
      level: c.level,
      durationLabel: c.durationLabel,
      durationMinutes: c.durationMinutes,
      priceInr: c.priceInr,
      discountPriceInr: c.discountPriceInr,
      thumbnailUrl: c.thumbnailUrl,
      featured: c.featured,
      bestseller: c.bestseller,
      published: c.published,
      lessonCount: c.lessons.length,
      enrollmentCount: c.enrollmentCount,
      ratingAvg: c.ratingAvg,
      reviewCount: c.reviewCount,
      highlights: c.highlights,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (const l of c.lessons) {
      totalLessons += 1;
      batch.set(doc(db, 'courses', c.id, 'lessons', l.id), {
        courseId: c.id,
        title: l.title,
        description: l.description,
        order: l.order,
        durationMinutes: l.durationMinutes,
        isPreview: l.isPreview,
        hasResource: l.hasResource,
        resourceName: l.resourceName,
        createdAt: serverTimestamp(),
      });

      batch.set(doc(db, 'courses', c.id, 'lessonContent', l.id), {
        courseId: c.id,
        lessonId: l.id,
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
        resourceName: l.resourceName || 'Lesson_Summary.txt',
        resourceUrl: '',
        notes: `Lesson ${l.order}: ${l.title}\n\nKey takeaway: ${l.description}\n\nPractice exercise:\n1. Review the architectural diagram and identify every trust boundary.\n2. Document validation rules before writing route or UI code.\n3. Verify edge cases including empty input, unauthorized calls, and duplicate retries.`,
        updatedAt: serverTimestamp(),
      });
    }
  }

  const coupons = [
    { id: 'WELCOME20', code: 'WELCOME20', description: '20% off first enrollment for new learners', discountPercent: 20, maxUses: 500, usedCount: 18, active: true },
    { id: 'LAUNCH30', code: 'LAUNCH30', description: 'Seasonal 30% discount on any engineering track', discountPercent: 30, maxUses: 200, usedCount: 41, active: true },
  ];

  for (const cp of coupons) {
    batch.set(doc(db, 'coupons', cp.id), {
      code: cp.code,
      description: cp.description,
      discountPercent: cp.discountPercent,
      maxUses: cp.maxUses,
      usedCount: cp.usedCount,
      active: cp.active,
      createdAt: serverTimestamp(),
    });
  }

  batch.set(doc(db, 'settings', 'platform'), {
    siteName: 'Kovale Academy',
    tagline: 'Structured engineering, data, and design education taught by practitioners.',
    supportEmail: 'support@kovaleacademy.edu',
    currency: 'INR',
    gstPercent: 18,
    announcementText: 'Use code WELCOME20 at checkout for 20% off your first course enrollment.',
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return {
      categories: categories.length,
      instructors: instructors.length,
      courses: courses.length,
      lessons: totalLessons,
      coupons: coupons.length,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'batch:seedStarterCurriculum');
  }
}
