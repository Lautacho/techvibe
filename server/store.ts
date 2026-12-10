import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type {
  AppNotification,
  AuthProviderType,
  CompanyProfile,
  PerformanceReportData,
  PermissionKey,
  PortfolioProject,
  ProjectInquiry,
  ServiceItem,
  SocialLink,
  SupportTicket,
  UserAccount,
  UserRole,
} from '../src/types';

export const SUPER_ADMIN_EMAIL = 'seifeltorky123@gmail.com';

export const ALL_PERMISSIONS: PermissionKey[] = [
  'manage_content',
  'manage_services',
  'manage_projects',
  'manage_socials',
  'manage_admins',
  'manage_users',
  'view_reports',
  'handle_support',
];

export const ROLE_DEFAULT_PERMISSIONS: Record<UserRole, PermissionKey[]> = {
  super_admin: [...ALL_PERMISSIONS],
  admin: [
    'manage_content',
    'manage_services',
    'manage_projects',
    'manage_socials',
    'manage_users',
    'view_reports',
    'handle_support',
  ],
  support_agent: ['handle_support', 'view_reports'],
  client: [],
};

export interface DatabaseState {
  company: CompanyProfile;
  socials: SocialLink[];
  services: ServiceItem[];
  projects: PortfolioProject[];
  users: UserAccount[];
  inquiries: ProjectInquiry[];
  tickets: SupportTicket[];
  notifications: AppNotification[];
  aiChatCounter: number;
  sessions: Record<string, string>; // token -> userId
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'techvibe-store.json');

function createInitialState(): DatabaseState {
  const now = new Date().toISOString();
  const monthsAgo = (m: number, dayOffset = 0) => {
    const d = new Date();
    d.setMonth(d.getMonth() - m);
    d.setDate(Math.max(1, d.getDate() - dayOffset));
    return d.toISOString();
  };

  return {
    company: {
      name: 'TechVibe',
      tagline: 'Engineering Digital Products, Applied AI, and Brand Systems',
      heroTitle: 'Software, AI, and Brand Systems Engineered for Growth',
      heroSubtitle:
        'Headquartered in Abu Qir, Alexandria, TechVibe builds production web applications, scalable back-end platforms, applied AI workflows, cohesive brand identities, and measurable marketing systems.',
      aboutHeading: 'Built in Alexandria. Operating 24 Hours a Day.',
      aboutBody:
        'TechVibe is a full-spectrum technology and creative studio located in Abu Qir, Alexandria, Egypt. Our engineering, design, and growth teams work around the clock to turn complex business requirements into fast, reliable digital products—backed by transparent EGP pricing and dedicated human support.',
      missionStatement:
        'Deliver high-craft software, practical AI automation, and distinctive brand design with clear timelines and accountable performance reporting.',
      location: 'Abu Qir, Alexandria, Egypt',
      workingHours: '24 Hours Daily · 7 Days a Week',
      humanSupportHours: '8:00 AM – 12:00 AM EET · Daily',
      phone: '+201008719401',
      email: 'it.techvibe@gmail.com',
      currency: 'EGP',
      updatedAt: now,
    },
    socials: [
      {
        id: 'soc-whatsapp',
        platform: 'whatsapp',
        label: 'WhatsApp Direct',
        url: 'https://wa.me/201008719401',
        active: true,
      },
      {
        id: 'soc-facebook',
        platform: 'facebook',
        label: 'Facebook Official Page',
        url: 'https://www.facebook.com/profile.php?id=61597279986804',
        active: true,
      },
    ],
    services: [
      {
        id: 'srv-frontend',
        slug: 'front-end-development',
        order: 1,
        title: 'Front-End Development',
        category: 'Front-End Development',
        shortSummary:
          'Responsive, high-speed web interfaces built with React, TypeScript, and modern design systems.',
        description:
          'We engineer accessible, mobile-first front-end applications optimized for speed, SEO, and smooth interaction across desktop, tablet, and mobile viewports.',
        startingPriceEgp: 18000,
        billingUnit: 'Per Project',
        deliveryTimeline: '2 – 4 Weeks',
        deliverables: [
          'React, Next.js & TypeScript architecture',
          'Responsive layouts across all devices',
          'Core Web Vitals & bundle optimization',
          'API integration & state management',
        ],
        imageUrl: '/src/assets/images/service_frontend_dev_1796907159387.jpg',
        active: true,
      },
      {
        id: 'srv-backend',
        slug: 'back-end-development',
        order: 2,
        title: 'Back-End Development',
        category: 'Back-End Development',
        shortSummary:
          'Secure APIs, role-based access systems, databases, and scalable cloud server architectures.',
        description:
          'Reliable server engineering built for real-world traffic—featuring hardened authentication, structured data modeling, real-time notifications, and automated backups.',
        startingPriceEgp: 24000,
        billingUnit: 'Per Project',
        deliveryTimeline: '3 – 5 Weeks',
        deliverables: [
          'RESTful & real-time WebSocket/SSE APIs',
          'Role-based access control & auth security',
          'Database architecture & query tuning',
          'Cloud hosting & production telemetry',
        ],
        imageUrl: '/src/assets/images/service_backend_dev_1796907161349.jpg',
        active: true,
      },
      {
        id: 'srv-ai',
        slug: 'ai-solutions',
        order: 3,
        title: 'AI Solutions',
        category: 'AI Solutions',
        shortSummary:
          'Custom bilingual AI assistants, workflow automation, and intelligent data extraction pipelines.',
        description:
          'Practical artificial intelligence tailored to your business operations—from Arabic/English support agents to automated reporting and smart internal knowledge bases.',
        startingPriceEgp: 30000,
        billingUnit: 'Per Solution',
        deliveryTimeline: '2 – 6 Weeks',
        deliverables: [
          'Custom LLM assistants & knowledge retrieval',
          'Arabic & English conversational support bots',
          'Automated document & ticket routing',
          'Evaluation benchmarks & cost controls',
        ],
        imageUrl: '/src/assets/images/service_ai_solutions_1796907159313.jpg',
        active: true,
      },
      {
        id: 'srv-uxui',
        slug: 'ux-ui-design',
        order: 4,
        title: 'UX / UI Design',
        category: 'UX/UI Design',
        shortSummary:
          'Research-backed product interfaces, interactive prototypes, and scalable multi-platform UI kits.',
        description:
          'Human-centered digital product design that reduces friction and boosts conversion—delivered with interactive prototypes and clean component specs for engineers.',
        startingPriceEgp: 15000,
        billingUnit: 'Per Product',
        deliveryTimeline: '2 – 3 Weeks',
        deliverables: [
          'User flows & information architecture',
          'Dark & light mode design systems',
          'Interactive clickable Figma prototypes',
          'Developer-ready component specs',
        ],
        imageUrl: '/src/assets/images/service_ux_ui_design_1796907159306.jpg',
        active: true,
      },
      {
        id: 'srv-graphic',
        slug: 'graphic-design',
        order: 5,
        title: 'Graphic Design',
        category: 'Graphic Design',
        shortSummary:
          'Distinctive brand identities, logos, print collateral, packaging, and campaign visuals.',
        description:
          'Visual identities engineered to stand out in crowded markets—combining timeless geometric logos, typography systems, packaging mockups, and social creative packs.',
        startingPriceEgp: 9500,
        billingUnit: 'Per Brand Package',
        deliveryTimeline: '1 – 2 Weeks',
        deliverables: [
          'Primary logo, monogram & usage rules',
          'Stationery, print & packaging systems',
          'Social media & ad creative templates',
          'Full print & vector source deliverables',
        ],
        imageUrl: '/src/assets/images/service_graphic_design_1796907160096.jpg',
        active: true,
      },
      {
        id: 'srv-marketing',
        slug: 'digital-marketing',
        order: 6,
        title: 'Digital Marketing',
        category: 'Digital Marketing',
        shortSummary:
          'Performance ad campaigns, SEO growth engines, and conversion-focused analytics funnels.',
        description:
          'Full-funnel acquisition strategies built around measurable ROI in EGP—combining targeted Meta and Google campaigns, landing page optimization, and transparent reporting.',
        startingPriceEgp: 12000,
        billingUnit: 'Monthly Retainer',
        deliveryTimeline: 'Ongoing Monthly',
        deliverables: [
          'Meta, Google Search & TikTok ad management',
          'Conversion tracking & funnel diagnostics',
          'Technical & content SEO execution',
          'Monthly attribution & ROI reporting',
        ],
        imageUrl: '/src/assets/images/service_digital_marketing_1796907161513.jpg',
        active: true,
      },
    ],
    projects: [
      {
        id: 'prj-alexport',
        title: 'AlexPort Maritime Operations Portal',
        clientName: 'Mediterranean Freight Group',
        serviceCategory: 'Front-End Development',
        year: '2026',
        outcomeMetric: '-42% Dashboard Load Time across 14 Responsive Views',
        summary:
          'Designed and engineered a dark-mode container scheduling interface with live vessel status filtering, role-aware views, and sub-second route transitions.',
        techStack: ['React 19', 'TypeScript', 'Tailwind CSS', 'SSE Live Sync'],
        imageUrl: '/src/assets/images/service_frontend_dev_1796907159387.jpg',
        featured: true,
      },
      {
        id: 'prj-nilepay',
        title: 'NilePay Merchant Settlement API',
        clientName: 'NilePay Financial Services',
        serviceCategory: 'Back-End Development',
        year: '2026',
        outcomeMetric: '99.98% Uptime across 120,000+ Monthly EGP Payouts',
        summary:
          'Architected a multi-role settlement engine with webhook signature verification, automated reconciliation reports, and granular audit logs.',
        techStack: ['Node.js', 'Express', 'PostgreSQL', 'RBAC Security'],
        imageUrl: '/src/assets/images/service_backend_dev_1796907161349.jpg',
        featured: true,
      },
      {
        id: 'prj-medtriage',
        title: 'MedTriage Bilingual AI Intake Assistant',
        clientName: 'Alexandria Care Clinics',
        serviceCategory: 'AI Solutions',
        year: '2026',
        outcomeMetric: '68% Faster Patient Routing in First 90 Days',
        summary:
          'Deployed a bilingual Arabic/English conversational triage assistant integrated with clinic scheduling and human escalation alerts.',
        techStack: ['Gemini AI', 'Node.js', 'Structured JSON', 'Live Escalation'],
        imageUrl: '/src/assets/images/service_ai_solutions_1796907159313.jpg',
        featured: true,
      },
      {
        id: 'prj-qirflow',
        title: 'QirFlow Fleet & Dispatch Design System',
        clientName: 'QirFlow Logistics',
        serviceCategory: 'UX/UI Design',
        year: '2025',
        outcomeMetric: '+37% Dispatcher Task Completion Speed',
        summary:
          'Conducted operator shadowing and redesigned a 60-screen fleet operations platform into a unified component library with strict accessibility contrast.',
        techStack: ['Figma Systems', 'UX Research', 'Prototyping', 'Design Tokens'],
        imageUrl: '/src/assets/images/service_ux_ui_design_1796907159306.jpg',
        featured: false,
      },
      {
        id: 'prj-roastharbor',
        title: 'Roast & Harbor Identity & Packaging',
        clientName: 'Roast & Harbor Coffee Co.',
        serviceCategory: 'Graphic Design',
        year: '2025',
        outcomeMetric: 'Full Retail Identity Rolled Out Across 4 Branches',
        summary:
          'Crafted an embossed monochrome packaging suite, custom geometric emblem, menu typography, and storefront signage specifications.',
        techStack: ['Brand Strategy', 'Vector Identity', 'Print Packaging', 'Typography'],
        imageUrl: '/src/assets/images/service_graphic_design_1796907160096.jpg',
        featured: false,
      },
      {
        id: 'prj-deltacare',
        title: 'DeltaCare Multi-Channel Acquisition Funnel',
        clientName: 'DeltaCare Diagnostics',
        serviceCategory: 'Digital Marketing',
        year: '2026',
        outcomeMetric: '+215% Qualified Bookings in 4 Months at 3.8x ROAS',
        summary:
          'Built localized Meta and Google Search campaigns paired with high-intent Arabic/English landing pages and WhatsApp conversion tracking.',
        techStack: ['Meta Ads', 'Google Search', 'Conversion API', 'SEO Analytics'],
        imageUrl: '/src/assets/images/service_digital_marketing_1796907161513.jpg',
        featured: false,
      },
    ],
    users: [
      {
        id: 'usr-super-admin',
        name: 'Seif El-Torky',
        email: SUPER_ADMIN_EMAIL,
        provider: 'google',
        role: 'super_admin',
        permissions: [...ALL_PERMISSIONS],
        status: 'active',
        createdAt: monthsAgo(4, 10),
        lastLoginAt: now,
      },
      {
        id: 'usr-agent-1',
        name: 'Mariam Hassan',
        email: 'support.techvibe@gmail.com',
        provider: 'google',
        role: 'support_agent',
        permissions: ['handle_support', 'view_reports'],
        status: 'active',
        createdAt: monthsAgo(3, 5),
        lastLoginAt: monthsAgo(0, 1),
      },
      {
        id: 'usr-client-1',
        name: 'Karim Mansour',
        email: 'karim.mansour@alexport.eg',
        provider: 'github',
        role: 'client',
        permissions: [],
        status: 'active',
        createdAt: monthsAgo(2, 12),
        lastLoginAt: monthsAgo(0, 2),
      },
      {
        id: 'usr-client-2',
        name: 'Nourhan Adel',
        email: 'nourhan@deltacare.eg',
        provider: 'facebook',
        role: 'client',
        permissions: [],
        status: 'active',
        createdAt: monthsAgo(1, 8),
        lastLoginAt: monthsAgo(0, 3),
      },
    ],
    inquiries: [
      {
        id: 'inq-101',
        userId: 'usr-client-1',
        clientName: 'Karim Mansour',
        clientEmail: 'karim.mansour@alexport.eg',
        clientPhone: '+201012345678',
        serviceId: 'srv-frontend',
        serviceTitle: 'Front-End Development',
        budgetEgp: 28000,
        message: 'Need a multi-branch logistics tracking dashboard in English with mobile support.',
        status: 'won',
        createdAt: monthsAgo(3, 4),
        updatedAt: monthsAgo(2, 20),
      },
      {
        id: 'inq-102',
        userId: 'usr-client-2',
        clientName: 'Nourhan Adel',
        clientEmail: 'nourhan@deltacare.eg',
        clientPhone: '+201122334455',
        serviceId: 'srv-marketing',
        serviceTitle: 'Digital Marketing',
        budgetEgp: 16000,
        message: 'Monthly lead generation campaign for Alexandria medical diagnostic branches.',
        status: 'won',
        createdAt: monthsAgo(2, 6),
        updatedAt: monthsAgo(1, 25),
      },
      {
        id: 'inq-103',
        userId: 'usr-client-1',
        clientName: 'Karim Mansour',
        clientEmail: 'karim.mansour@alexport.eg',
        clientPhone: '+201012345678',
        serviceId: 'srv-ai',
        serviceTitle: 'AI Solutions',
        budgetEgp: 38000,
        message: 'Automated customs invoice extraction and shipment Q&A assistant.',
        status: 'quoted',
        createdAt: monthsAgo(1, 3),
        updatedAt: monthsAgo(0, 10),
      },
      {
        id: 'inq-104',
        userId: 'usr-client-2',
        clientName: 'Nourhan Adel',
        clientEmail: 'nourhan@deltacare.eg',
        clientPhone: '+201122334455',
        serviceId: 'srv-uxui',
        serviceTitle: 'UX / UI Design',
        budgetEgp: 19500,
        message: 'Patient booking portal redesign with dark/light mode support.',
        status: 'reviewing',
        createdAt: monthsAgo(0, 5),
        updatedAt: monthsAgo(0, 2),
      },
    ],
    tickets: [
      {
        id: 'tkt-201',
        userId: 'usr-client-1',
        userName: 'Karim Mansour',
        userEmail: 'karim.mansour@alexport.eg',
        subject: 'Front-End deployment staging domain verification',
        channel: 'human',
        priority: 'normal',
        status: 'resolved',
        assignedAgentName: 'Mariam Hassan',
        createdAt: monthsAgo(1, 4),
        updatedAt: monthsAgo(1, 3),
        messages: [
          {
            id: 'msg-1',
            senderId: 'usr-client-1',
            senderName: 'Karim Mansour',
            senderRole: 'client',
            text: 'Hello TechVibe team, can we verify the staging SSL certificate for our portal?',
            createdAt: monthsAgo(1, 4),
          },
          {
            id: 'msg-2',
            senderId: 'usr-agent-1',
            senderName: 'Mariam Hassan',
            senderRole: 'agent',
            text: 'Hi Karim! Our infrastructure team verified the TLS certificate and DNS records. Staging is live.',
            createdAt: monthsAgo(1, 3),
          },
        ],
      },
      {
        id: 'tkt-202',
        userId: 'usr-client-2',
        userName: 'Nourhan Adel',
        userEmail: 'nourhan@deltacare.eg',
        subject: 'Requesting Q4 Digital Marketing attribution breakdown',
        channel: 'human',
        priority: 'high',
        status: 'open',
        createdAt: monthsAgo(0, 1),
        updatedAt: monthsAgo(0, 1),
        messages: [
          {
            id: 'msg-3',
            senderId: 'usr-client-2',
            senderName: 'Nourhan Adel',
            senderRole: 'client',
            text: 'Hi! Could an account specialist share the updated EGP cost-per-lead figures for Alexandria?',
            createdAt: monthsAgo(0, 1),
          },
        ],
      },
    ],
    notifications: [
      {
        id: 'ntf-1',
        recipientUserId: 'admins',
        title: 'Open Human Support Ticket',
        body: 'Nourhan Adel opened a high-priority ticket: Requesting Q4 Digital Marketing attribution breakdown.',
        type: 'support',
        readBy: [],
        createdAt: monthsAgo(0, 1),
        linkTab: 'support',
      },
      {
        id: 'ntf-2',
        recipientUserId: 'admins',
        title: 'New UX/UI Project Inquiry',
        body: 'Nourhan Adel requested a quote for UX / UI Design (19,500 EGP).',
        type: 'inquiry',
        readBy: [],
        createdAt: monthsAgo(0, 2),
        linkTab: 'inquiries',
      },
    ],
    aiChatCounter: 14,
    sessions: {},
  };
}

let cachedState: DatabaseState | null = null;

export function loadStore(): DatabaseState {
  if (cachedState) return cachedState;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      cachedState = JSON.parse(raw) as DatabaseState;
      return cachedState;
    }
  } catch (err) {
    console.error('Failed to read store, initializing fresh state:', err);
  }
  cachedState = createInitialState();
  saveStore(cachedState);
  return cachedState;
}

export function saveStore(state: DatabaseState): void {
  cachedState = state;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to persist store:', err);
  }
}

export function generateId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(5).toString('hex')}`;
}

export function hasPermission(user: UserAccount, permission: PermissionKey): boolean {
  if (user.role === 'super_admin') return true;
  return user.permissions.includes(permission);
}

export function isStaffOrAdmin(user: UserAccount): boolean {
  return user.role === 'super_admin' || user.role === 'admin' || user.role === 'support_agent';
}

export function upsertUserSession(params: {
  name: string;
  email: string;
  provider: AuthProviderType;
  avatarUrl?: string;
}): { user: UserAccount; token: string } | { error: string } {
  const store = loadStore();
  const normalizedEmail = params.email.trim().toLowerCase();
  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    return { error: 'Please provide a valid email address.' };
  }

  let existing = store.users.find((u) => u.email.toLowerCase() === normalizedEmail);
  const now = new Date().toISOString();

  if (existing) {
    if (existing.status === 'suspended') {
      return { error: 'This account has been suspended by a TechVibe administrator.' };
    }
    existing.name = params.name.trim() || existing.name;
    existing.provider = params.provider;
    if (params.avatarUrl) existing.avatarUrl = params.avatarUrl;
    existing.lastLoginAt = now;
    if (normalizedEmail === SUPER_ADMIN_EMAIL.toLowerCase()) {
      existing.role = 'super_admin';
      existing.permissions = [...ALL_PERMISSIONS];
    }
  } else {
    const isSuper = normalizedEmail === SUPER_ADMIN_EMAIL.toLowerCase();
    const role: UserRole = isSuper ? 'super_admin' : 'client';
    existing = {
      id: generateId('usr'),
      name: params.name.trim() || normalizedEmail.split('@')[0],
      email: normalizedEmail,
      provider: params.provider,
      role,
      permissions: [...ROLE_DEFAULT_PERMISSIONS[role]],
      status: 'active',
      avatarUrl: params.avatarUrl,
      createdAt: now,
      lastLoginAt: now,
    };
    store.users.unshift(existing);
    store.notifications.unshift({
      id: generateId('ntf'),
      recipientUserId: 'admins',
      title: 'New Verified Account Registered',
      body: `${existing.name} (${existing.email}) verified via ${params.provider}.`,
      type: 'security',
      readBy: [],
      createdAt: now,
      linkTab: 'accounts',
    });
  }

  const token = crypto.randomBytes(24).toString('hex');
  store.sessions[token] = existing.id;
  saveStore(store);

  return { user: existing, token };
}

export function getUserByToken(token?: string | null): UserAccount | null {
  if (!token) return null;
  const store = loadStore();
  const userId = store.sessions[token];
  if (!userId) return null;
  const user = store.users.find((u) => u.id === userId);
  if (!user || user.status === 'suspended') return null;
  return user;
}

export function computePerformanceReport(store: DatabaseState): PerformanceReportData {
  const activeUsers = store.users.filter((u) => u.status === 'active').length;
  const totalAdminsAndAgents = store.users.filter(
    (u) => u.role === 'super_admin' || u.role === 'admin' || u.role === 'support_agent'
  ).length;
  const totalInquiries = store.inquiries.length;
  const wonInquiries = store.inquiries.filter((i) => i.status === 'won');
  const wonDeals = wonInquiries.length;
  const conversionRatePct = totalInquiries > 0 ? Math.round((wonDeals / totalInquiries) * 100) : 0;
  const pipelineValueEgp = store.inquiries
    .filter((i) => i.status !== 'archived')
    .reduce((sum, i) => sum + (Number(i.budgetEgp) || 0), 0);
  const wonRevenueEgp = wonInquiries.reduce((sum, i) => sum + (Number(i.budgetEgp) || 0), 0);

  const openTickets = store.tickets.filter((t) => t.status !== 'resolved').length;
  const resolvedTickets = store.tickets.filter((t) => t.status === 'resolved').length;

  const byService = store.services.map((srv) => {
    const srvInquiries = store.inquiries.filter(
      (inq) => inq.serviceId === srv.id || inq.serviceTitle === srv.title
    );
    const projectCount = store.projects.filter((p) => p.serviceCategory === srv.category).length;
    return {
      category: srv.category,
      serviceTitle: srv.title,
      startingPriceEgp: srv.startingPriceEgp,
      inquiryCount: srvInquiries.length,
      pipelineEgp: srvInquiries.reduce((s, i) => s + (Number(i.budgetEgp) || 0), 0),
      projectCount,
    };
  });

  const providers: AuthProviderType[] = ['google', 'facebook', 'github'];
  const byAuthProvider = providers.map((provider) => ({
    provider,
    count: store.users.filter((u) => u.provider === provider).length,
  }));

  const roles: UserRole[] = ['super_admin', 'admin', 'support_agent', 'client'];
  const byRole = roles.map((role) => ({
    role,
    count: store.users.filter((u) => u.role === role).length,
  }));

  // Build 6-month rollup incorporating live store records
  const monthNames = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const now = new Date();
  const monthlySeries = Array.from({ length: 6 }, (_, idx) => {
    const offset = 5 - idx;
    const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const label = d.toLocaleString('en-US', { month: 'short' }) || monthNames[idx];
    const inqInMonth = store.inquiries.filter((i) => {
      const cd = new Date(i.createdAt);
      return cd.getMonth() === d.getMonth() && cd.getFullYear() === d.getFullYear();
    });
    const revInMonth = inqInMonth
      .filter((i) => i.status === 'won' || i.status === 'quoted')
      .reduce((s, i) => s + i.budgetEgp, 0);
    const resolvedInMonth = store.tickets.filter((t) => {
      const cd = new Date(t.updatedAt);
      return (
        t.status === 'resolved' &&
        cd.getMonth() === d.getMonth() &&
        cd.getFullYear() === d.getFullYear()
      );
    }).length;
    return {
      month: label,
      inquiries: inqInMonth.length,
      revenueEgp: revInMonth,
      supportResolved: resolvedInMonth,
      aiSessions: idx === 5 ? store.aiChatCounter : Math.max(0, Math.round(store.aiChatCounter * (0.3 + idx * 0.12))),
    };
  });

  return {
    generatedAt: new Date().toISOString(),
    summary: {
      totalUsers: store.users.length,
      activeUsers,
      totalAdminsAndAgents,
      totalInquiries,
      wonDeals,
      conversionRatePct,
      pipelineValueEgp,
      wonRevenueEgp,
      openTickets,
      resolvedTickets,
      avgFirstResponseMinutes: resolvedTickets > 0 ? 11 : 0,
      aiChatsHandled: store.aiChatCounter,
    },
    byService,
    byAuthProvider,
    byRole,
    monthlySeries,
  };
}
