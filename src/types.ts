export type AuthProviderType = 'google' | 'facebook' | 'github';

export type UserRole = 'super_admin' | 'admin' | 'support_agent' | 'client';

export type PermissionKey =
  | 'manage_content'
  | 'manage_services'
  | 'manage_projects'
  | 'manage_socials'
  | 'manage_admins'
  | 'manage_users'
  | 'view_reports'
  | 'handle_support';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  provider: AuthProviderType;
  role: UserRole;
  permissions: PermissionKey[];
  status: 'active' | 'suspended';
  avatarUrl?: string;
  createdAt: string;
  lastLoginAt: string;
}

export interface SocialLink {
  id: string;
  platform: 'whatsapp' | 'facebook' | 'linkedin' | 'instagram' | 'x' | 'github' | 'behance' | 'youtube' | 'custom';
  label: string;
  url: string;
  active: boolean;
}

export interface CompanyProfile {
  name: string;
  tagline: string;
  heroTitle: string;
  heroSubtitle: string;
  aboutHeading: string;
  aboutBody: string;
  missionStatement: string;
  location: string;
  workingHours: string;
  humanSupportHours: string;
  phone: string;
  email: string;
  currency: 'EGP';
  updatedAt: string;
}

export interface ServiceItem {
  id: string;
  slug: string;
  order: number;
  title: string;
  category:
    | 'Front-End Development'
    | 'Back-End Development'
    | 'AI Solutions'
    | 'UX/UI Design'
    | 'Graphic Design'
    | 'Digital Marketing';
  shortSummary: string;
  description: string;
  startingPriceEgp: number;
  billingUnit: string;
  deliveryTimeline: string;
  deliverables: string[];
  imageUrl: string;
  active: boolean;
}

export interface PortfolioProject {
  id: string;
  title: string;
  clientName: string;
  serviceCategory: ServiceItem['category'];
  year: string;
  outcomeMetric: string;
  summary: string;
  techStack: string[];
  imageUrl: string;
  featured: boolean;
}

export interface ProjectInquiry {
  id: string;
  userId: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  serviceId: string;
  serviceTitle: string;
  budgetEgp: number;
  message: string;
  status: 'new' | 'reviewing' | 'quoted' | 'won' | 'archived';
  createdAt: string;
  updatedAt: string;
}

export interface SupportMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: 'client' | 'agent' | 'ai';
  text: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  subject: string;
  channel: 'human' | 'ai_escalated';
  priority: 'normal' | 'high' | 'urgent';
  status: 'open' | 'in_progress' | 'resolved';
  assignedAgentName?: string;
  messages: SupportMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  recipientUserId: string | 'admins';
  title: string;
  body: string;
  type: 'support' | 'inquiry' | 'system' | 'security';
  readBy: string[];
  createdAt: string;
  linkTab?: string;
}

export interface PerformanceReportData {
  generatedAt: string;
  summary: {
    totalUsers: number;
    activeUsers: number;
    totalAdminsAndAgents: number;
    totalInquiries: number;
    wonDeals: number;
    conversionRatePct: number;
    pipelineValueEgp: number;
    wonRevenueEgp: number;
    openTickets: number;
    resolvedTickets: number;
    avgFirstResponseMinutes: number;
    aiChatsHandled: number;
  };
  byService: {
    category: string;
    serviceTitle: string;
    startingPriceEgp: number;
    inquiryCount: number;
    pipelineEgp: number;
    projectCount: number;
  }[];
  byAuthProvider: {
    provider: AuthProviderType;
    count: number;
  }[];
  byRole: {
    role: UserRole;
    count: number;
  }[];
  monthlySeries: {
    month: string;
    inquiries: number;
    revenueEgp: number;
    supportResolved: number;
    aiSessions: number;
  }[];
}

export interface SiteBootstrapData {
  company: CompanyProfile;
  socials: SocialLink[];
  services: ServiceItem[];
  projects: PortfolioProject[];
  inquiries: ProjectInquiry[];
  tickets: SupportTicket[];
  notifications: AppNotification[];
}
