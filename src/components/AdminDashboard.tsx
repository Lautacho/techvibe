import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Briefcase,
  Building2,
  Download,
  Headphones,
  Inbox,
  Layers,
  Plus,
  Printer,
  Share2,
  Trash2,
  Users,
  Check,
  AlertCircle,
} from 'lucide-react';
import { TechVibeLogo, TECHVIBE_LOGO_SVG_STRING } from './TechVibeLogo';
import { apiFetch, formatEgp, userHasPermission } from '../lib/api';
import type {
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
} from '../types';

export type AdminTabKey =
  | 'reports'
  | 'cms'
  | 'services'
  | 'projects'
  | 'socials'
  | 'inquiries'
  | 'support'
  | 'accounts';

interface AdminDashboardProps {
  user: UserAccount;
  initialTab?: AdminTabKey;
  company: CompanyProfile;
  socials: SocialLink[];
  services: ServiceItem[];
  projects: PortfolioProject[];
  inquiries: ProjectInquiry[];
  tickets: SupportTicket[];
  onBackToSite: () => void;
  onDataChanged: () => Promise<void>;
}

const ALL_PERMISSION_META: { key: PermissionKey; label: string }[] = [
  { key: 'manage_content', label: 'Manage CMS & Inquiries' },
  { key: 'manage_services', label: 'Manage Services & EGP Pricing' },
  { key: 'manage_projects', label: 'Manage Portfolio Projects' },
  { key: 'manage_socials', label: 'Manage Social Links' },
  { key: 'view_reports', label: 'View Performance Reports' },
  { key: 'handle_support', label: 'Handle Human Support' },
  { key: 'manage_users', label: 'Manage Client Accounts' },
  { key: 'manage_admins', label: 'Manage Admins & Roles' },
];

const SOCIAL_PRESETS: {
  platform: SocialLink['platform'];
  label: string;
  placeholder: string;
}[] = [
  { platform: 'linkedin', label: 'LinkedIn', placeholder: 'https://linkedin.com/company/techvibe' },
  { platform: 'instagram', label: 'Instagram', placeholder: 'https://instagram.com/techvibe' },
  { platform: 'x', label: 'X (Twitter)', placeholder: 'https://x.com/techvibe' },
  { platform: 'github', label: 'GitHub', placeholder: 'https://github.com/techvibe' },
  { platform: 'behance', label: 'Behance', placeholder: 'https://behance.net/techvibe' },
  { platform: 'facebook', label: 'Facebook', placeholder: 'https://facebook.com/...' },
  { platform: 'whatsapp', label: 'WhatsApp', placeholder: 'https://wa.me/201008719401' },
  { platform: 'youtube', label: 'YouTube', placeholder: 'https://youtube.com/@techvibe' },
];

export function AdminDashboard({
  user,
  initialTab = 'reports',
  company,
  socials,
  services,
  projects,
  inquiries,
  tickets,
  onBackToSite,
  onDataChanged,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTabKey>(initialTab);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Reports State
  const [report, setReport] = useState<PerformanceReportData | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);

  // Company CMS State
  const [companyDraft, setCompanyDraft] = useState<CompanyProfile>(company);

  // Service Editor State
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);

  // Social Add Form State
  const [newSocialPlatform, setNewSocialPlatform] = useState<SocialLink['platform']>('linkedin');
  const [newSocialLabel, setNewSocialLabel] = useState('LinkedIn Official');
  const [newSocialUrl, setNewSocialUrl] = useState('');

  // New Project Form State
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProjTitle, setNewProjTitle] = useState('');
  const [newProjClient, setNewProjClient] = useState('');
  const [newProjCategory, setNewProjCategory] =
    useState<ServiceItem['category']>('Front-End Development');
  const [newProjYear, setNewProjYear] = useState('2026');
  const [newProjOutcome, setNewProjOutcome] = useState('');
  const [newProjSummary, setNewProjSummary] = useState('');
  const [newProjStack, setNewProjStack] = useState('React, TypeScript');

  // Accounts & RBAC State
  const [usersList, setUsersList] = useState<UserAccount[]>([]);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('admin');
  const [newUserProvider, setNewUserProvider] = useState<AuthProviderType>('google');

  // Support Queue State
  const [selectedTicketId, setSelectedTicketId] = useState<string>(tickets[0]?.id || '');
  const [agentReply, setAgentReply] = useState('');

  useEffect(() => {
    setCompanyDraft(company);
  }, [company]);

  const notifyOk = (msg: string) => {
    setErrorMessage(null);
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const notifyErr = (err: unknown) => {
    setStatusMessage(null);
    setErrorMessage(err instanceof Error ? err.message : 'Action failed.');
  };

  const loadReports = async () => {
    if (!userHasPermission(user, 'view_reports')) return;
    setLoadingReport(true);
    try {
      const data = await apiFetch<PerformanceReportData>('/api/admin/reports');
      setReport(data);
    } catch (err) {
      notifyErr(err);
    } finally {
      setLoadingReport(false);
    }
  };

  const loadUsers = async () => {
    if (!userHasPermission(user, 'manage_users') && !userHasPermission(user, 'manage_admins')) {
      return;
    }
    try {
      const data = await apiFetch<{ users: UserAccount[] }>('/api/admin/users');
      setUsersList(data.users);
    } catch (err) {
      notifyErr(err);
    }
  };

  useEffect(() => {
    if (activeTab === 'reports') loadReports();
    if (activeTab === 'accounts') loadUsers();
  }, [activeTab]);

  const rawNavItems: {
    key: AdminTabKey;
    label: string;
    icon: React.ReactNode;
    visible: boolean;
  }[] = [
    {
      key: 'reports',
      label: 'Performance Reports',
      icon: <BarChart3 className="w-4 h-4 shrink-0" />,
      visible: userHasPermission(user, 'view_reports'),
    },
    {
      key: 'cms',
      label: 'Brand & Content CMS',
      icon: <Building2 className="w-4 h-4 shrink-0" />,
      visible: userHasPermission(user, 'manage_content'),
    },
    {
      key: 'services',
      label: 'Services & EGP Pricing',
      icon: <Layers className="w-4 h-4 shrink-0" />,
      visible: userHasPermission(user, 'manage_services'),
    },
    {
      key: 'projects',
      label: 'Portfolio Projects',
      icon: <Briefcase className="w-4 h-4 shrink-0" />,
      visible: userHasPermission(user, 'manage_projects'),
    },
    {
      key: 'socials',
      label: 'Social Media Links',
      icon: <Share2 className="w-4 h-4 shrink-0" />,
      visible: userHasPermission(user, 'manage_socials'),
    },
    {
      key: 'inquiries',
      label: 'Client Inquiries',
      icon: <Inbox className="w-4 h-4 shrink-0" />,
      visible: userHasPermission(user, 'manage_content'),
    },
    {
      key: 'support',
      label: 'Human Support Queue',
      icon: <Headphones className="w-4 h-4 shrink-0" />,
      visible: userHasPermission(user, 'handle_support'),
    },
    {
      key: 'accounts',
      label: 'Admins & Permissions',
      icon: <Users className="w-4 h-4 shrink-0" />,
      visible:
        userHasPermission(user, 'manage_users') ||
        userHasPermission(user, 'manage_admins'),
    },
  ];
  const navItems = rawNavItems.filter((item) => item.visible);

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/company', {
        method: 'PUT',
        body: JSON.stringify(companyDraft),
      });
      await onDataChanged();
      notifyOk('Company profile and CMS content updated.');
    } catch (err) {
      notifyErr(err);
    }
  };

  const handleDownloadLogoSvg = () => {
    const blob = new Blob([TECHVIBE_LOGO_SVG_STRING], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'techvibe-logo.svg';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingService) return;
    try {
      await apiFetch(`/api/admin/services/${editingService.id}`, {
        method: 'PUT',
        body: JSON.stringify(editingService),
      });
      setEditingService(null);
      await onDataChanged();
      notifyOk('Service pricing & details saved.');
    } catch (err) {
      notifyErr(err);
    }
  };

  const handleAddSocial = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/socials', {
        method: 'POST',
        body: JSON.stringify({
          platform: newSocialPlatform,
          label: newSocialLabel,
          url: newSocialUrl,
          active: true,
        }),
      });
      setNewSocialUrl('');
      await onDataChanged();
      notifyOk('Social channel added.');
    } catch (err) {
      notifyErr(err);
    }
  };

  const handleToggleSocial = async (soc: SocialLink) => {
    try {
      await apiFetch(`/api/admin/socials/${soc.id}`, {
        method: 'PUT',
        body: JSON.stringify({ active: !soc.active }),
      });
      await onDataChanged();
      notifyOk(`${soc.label} ${!soc.active ? 'enabled' : 'hidden'}.`);
    } catch (err) {
      notifyErr(err);
    }
  };

  const handleDeleteSocial = async (id: string) => {
    try {
      await apiFetch(`/api/admin/socials/${id}`, { method: 'DELETE' });
      await onDataChanged();
      notifyOk('Social channel removed.');
    } catch (err) {
      notifyErr(err);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const matchedService = services.find((s) => s.category === newProjCategory);
    try {
      await apiFetch('/api/admin/projects', {
        method: 'POST',
        body: JSON.stringify({
          title: newProjTitle,
          clientName: newProjClient,
          serviceCategory: newProjCategory,
          year: newProjYear,
          outcomeMetric: newProjOutcome,
          summary: newProjSummary,
          techStack: newProjStack
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
          imageUrl:
            matchedService?.imageUrl ||
            '/src/assets/images/service_frontend_dev_1796907159387.jpg',
          featured: true,
        }),
      });
      setShowNewProject(false);
      setNewProjTitle('');
      setNewProjClient('');
      setNewProjOutcome('');
      setNewProjSummary('');
      await onDataChanged();
      notifyOk('Portfolio project added.');
    } catch (err) {
      notifyErr(err);
    }
  };

  const handleDeleteProject = async (id: string) => {
    try {
      await apiFetch(`/api/admin/projects/${id}`, { method: 'DELETE' });
      await onDataChanged();
      notifyOk('Portfolio project deleted.');
    } catch (err) {
      notifyErr(err);
    }
  };

  const handleUpdateInquiryStatus = async (
    id: string,
    status: ProjectInquiry['status']
  ) => {
    try {
      await apiFetch(`/api/admin/inquiries/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await onDataChanged();
      notifyOk('Inquiry status updated.');
    } catch (err) {
      notifyErr(err);
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          name: newUserName,
          email: newUserEmail,
          role: newUserRole,
          provider: newUserProvider,
        }),
      });
      setNewUserName('');
      setNewUserEmail('');
      await loadUsers();
      notifyOk('Account provisioned.');
    } catch (err) {
      notifyErr(err);
    }
  };

  const handleChangeUserRole = async (targetUser: UserAccount, role: UserRole) => {
    try {
      await apiFetch(`/api/admin/users/${targetUser.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      await loadUsers();
      notifyOk(`Updated role for ${targetUser.name}.`);
    } catch (err) {
      notifyErr(err);
    }
  };

  const handleToggleUserPerm = async (
    targetUser: UserAccount,
    perm: PermissionKey
  ) => {
    const nextPerms = targetUser.permissions.includes(perm)
      ? targetUser.permissions.filter((p) => p !== perm)
      : [...targetUser.permissions, perm];
    try {
      await apiFetch(`/api/admin/users/${targetUser.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ permissions: nextPerms }),
      });
      await loadUsers();
      notifyOk(`Updated permissions for ${targetUser.name}.`);
    } catch (err) {
      notifyErr(err);
    }
  };

  const handleToggleUserSuspend = async (targetUser: UserAccount) => {
    const nextStatus = targetUser.status === 'active' ? 'suspended' : 'active';
    try {
      await apiFetch(`/api/admin/users/${targetUser.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      await loadUsers();
      notifyOk(`${targetUser.name} is now ${nextStatus}.`);
    } catch (err) {
      notifyErr(err);
    }
  };

  const handleSendAgentReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicketId || !agentReply.trim()) return;
    try {
      await apiFetch(`/api/support/tickets/${selectedTicketId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ text: agentReply.trim() }),
      });
      setAgentReply('');
      await onDataChanged();
      notifyOk('Support reply sent & client notified.');
    } catch (err) {
      notifyErr(err);
    }
  };

  const handleResolveTicket = async (ticketId: string, status: SupportTicket['status']) => {
    try {
      await apiFetch(`/api/support/tickets/${ticketId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await onDataChanged();
      notifyOk(`Ticket marked ${status}.`);
    } catch (err) {
      notifyErr(err);
    }
  };

  const handleExportCsv = () => {
    if (!report) return;
    const rows = [
      ['Service', 'Category', 'Starting Price (EGP)', 'Inquiries', 'Pipeline Value (EGP)', 'Portfolio Projects'],
      ...report.byService.map((s) => [
        s.serviceTitle,
        s.category,
        String(s.startingPriceEgp),
        String(s.inquiryCount),
        String(s.pipelineEgp),
        String(s.projectCount),
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `techvibe-performance-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeSupportTicket =
    tickets.find((t) => t.id === selectedTicketId) || tickets[0] || null;

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex flex-col lg:flex-row">
      {/* Sidebar (240px–260px) */}
      <aside className="w-full lg:w-64 bg-[#0D0D11] border-b lg:border-b-0 lg:border-r border-zinc-800 shrink-0 flex flex-col justify-between">
        <div>
          <div className="px-5 h-16 border-b border-zinc-800 flex items-center justify-between">
            <TechVibeLogo size="sm" />
            <button
              type="button"
              onClick={onBackToSite}
              className="lg:hidden px-3 py-1.5 rounded-lg bg-zinc-800 text-xs text-zinc-100 inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Site</span>
            </button>
          </div>

          <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === item.key
                    ? 'bg-zinc-800 text-amber-400'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="hidden lg:block p-4 border-t border-zinc-800 space-y-3">
          <div className="text-xs">
            <p className="font-semibold text-zinc-100 truncate">{user.name}</p>
            <p className="text-zinc-400 truncate">{user.email}</p>
            <p className="text-amber-400 capitalize mt-0.5">{user.role.replace('_', ' ')}</p>
          </div>
          <button
            type="button"
            onClick={onBackToSite}
            className="w-full py-2 px-3 rounded-lg bg-[#16161C] hover:bg-zinc-800 border border-zinc-800 text-xs font-medium text-zinc-200 flex items-center justify-center gap-2 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Website</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 px-6 border-b border-zinc-800 flex items-center justify-between gap-4 bg-[#09090B]">
          <div className="text-xs sm:text-sm text-zinc-400 truncate">
            <span>TechVibe Console</span>
            <span className="mx-2">/</span>
            <span className="text-zinc-100 font-semibold">
              {navItems.find((i) => i.key === activeTab)?.label || 'Workspace'}
            </span>
          </div>
          <button
            type="button"
            onClick={onBackToSite}
            className="hidden lg:inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#141418] hover:bg-zinc-800 border border-zinc-800 text-xs font-medium text-zinc-200 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>View Live Site</span>
          </button>
        </header>

        <main className="flex-1 p-6 max-w-[1200px] w-full space-y-6">
          {statusMessage && (
            <div className="p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-700/60 text-emerald-200 text-sm flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-red-950/60 border border-red-800/70 text-red-200 text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* TAB 1: DETAILED PERFORMANCE REPORTS */}
          {activeTab === 'reports' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold text-zinc-100">
                    Detailed Performance Reports
                  </h1>
                  <p className="text-xs text-zinc-400 mt-1">
                    Real-time revenue pipeline in EGP, service demand, support SLA, and user authentication distribution.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    disabled={!report}
                    className="px-3.5 py-2 rounded-lg bg-[#141418] hover:bg-zinc-800 border border-zinc-800 text-xs font-medium text-zinc-200 inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5 text-amber-400" />
                    <span>Export CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Report</span>
                  </button>
                </div>
              </div>

              {loadingReport || !report ? (
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[1, 2, 3, 4].map((k) => (
                    <div
                      key={k}
                      className="h-24 rounded-xl bg-[#111114] border border-zinc-800 animate-pulse"
                    />
                  ))}
                </div>
              ) : (
                <>
                  {/* KPI Cards */}
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-[#111114] border border-zinc-800 rounded-xl p-5 space-y-1">
                      <p className="text-xs text-zinc-400">Active Pipeline Value</p>
                      <p className="font-mono text-2xl font-bold text-amber-400 tabular-nums">
                        {formatEgp(report.summary.pipelineValueEgp)}
                      </p>
                      <p className="text-[11px] text-zinc-500 font-mono tabular-nums">
                        Won: {formatEgp(report.summary.wonRevenueEgp)} ({report.summary.conversionRatePct}% win rate)
                      </p>
                    </div>
                    <div className="bg-[#111114] border border-zinc-800 rounded-xl p-5 space-y-1">
                      <p className="text-xs text-zinc-400">Inquiries & Deals</p>
                      <p className="font-mono text-2xl font-bold text-zinc-100 tabular-nums">
                        {report.summary.totalInquiries}
                      </p>
                      <p className="text-[11px] text-zinc-500 font-mono tabular-nums">
                        {report.summary.wonDeals} closed-won deals
                      </p>
                    </div>
                    <div className="bg-[#111114] border border-zinc-800 rounded-xl p-5 space-y-1">
                      <p className="text-xs text-zinc-400">Support & AI Volume</p>
                      <p className="font-mono text-2xl font-bold text-zinc-100 tabular-nums">
                        {report.summary.aiChatsHandled + report.summary.openTickets + report.summary.resolvedTickets}
                      </p>
                      <p className="text-[11px] text-zinc-500 font-mono tabular-nums">
                        {report.summary.aiChatsHandled} AI chats · {report.summary.openTickets} open tickets
                      </p>
                    </div>
                    <div className="bg-[#111114] border border-zinc-800 rounded-xl p-5 space-y-1">
                      <p className="text-xs text-zinc-400">Registered Accounts</p>
                      <p className="font-mono text-2xl font-bold text-zinc-100 tabular-nums">
                        {report.summary.totalUsers}
                      </p>
                      <p className="text-[11px] text-zinc-500 font-mono tabular-nums">
                        {report.summary.activeUsers} active · {report.summary.totalAdminsAndAgents} staff
                      </p>
                    </div>
                  </div>

                  {/* Monthly Trend & Provider Split */}
                  <div className="grid lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-8 bg-[#111114] border border-zinc-800 rounded-xl p-6 space-y-5">
                      <div className="flex items-center justify-between">
                        <h2 className="font-display text-sm font-bold text-zinc-100">
                          6-Month Pipeline & AI Support Activity
                        </h2>
                        <span className="text-xs text-zinc-500 font-mono">EGP & Sessions</span>
                      </div>
                      <div className="grid grid-cols-6 gap-3 items-end h-44 pt-4">
                        {(() => {
                          const maxRev = Math.max(
                            1,
                            ...report.monthlySeries.map((m) => m.revenueEgp)
                          );
                          return report.monthlySeries.map((m) => {
                            const heightPct = Math.max(
                              8,
                              Math.round((m.revenueEgp / maxRev) * 100)
                            );
                            return (
                              <div key={m.month} className="flex flex-col items-center gap-2 h-full justify-end">
                                <span className="text-[10px] font-mono text-zinc-400 tabular-nums">
                                  {m.revenueEgp > 0
                                    ? `${Math.round(m.revenueEgp / 1000)}k`
                                    : `${m.aiSessions} AI`}
                                </span>
                                <div className="w-full max-w-[44px] bg-zinc-900 rounded-t-lg h-28 flex items-end overflow-hidden border border-zinc-800">
                                  <div
                                    style={{ height: `${heightPct}%` }}
                                    className="w-full bg-amber-500/85 rounded-t-md transition-all"
                                  />
                                </div>
                                <span className="text-xs font-medium text-zinc-300">{m.month}</span>
                              </div>
                            );
                          });
                        })()}
                      </div>
                    </div>

                    <div className="lg:col-span-4 bg-[#111114] border border-zinc-800 rounded-xl p-6 space-y-5">
                      <h2 className="font-display text-sm font-bold text-zinc-100">
                        Sign-In Providers & Roles
                      </h2>
                      <div className="space-y-3">
                        {report.byAuthProvider.map((item) => (
                          <div key={item.provider} className="flex items-center justify-between text-xs">
                            <span className="capitalize text-zinc-300">{item.provider}</span>
                            <span className="font-mono font-semibold text-zinc-100 tabular-nums">
                              {item.count} users
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="pt-4 border-t border-zinc-800 space-y-3">
                        {report.byRole.map((item) => (
                          <div key={item.role} className="flex items-center justify-between text-xs">
                            <span className="capitalize text-zinc-400">
                              {item.role.replace('_', ' ')}
                            </span>
                            <span className="font-mono font-semibold text-amber-400 tabular-nums">
                              {item.count}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Service Breakdown Table */}
                  <div className="bg-[#111114] border border-zinc-800 rounded-xl overflow-hidden">
                    <div className="px-6 py-4 border-b border-zinc-800">
                      <h2 className="font-display text-sm font-bold text-zinc-100">
                        Performance Breakdown by Service Line
                      </h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-zinc-800 text-zinc-400 bg-[#0D0D10]">
                            <th className="py-3 px-5 font-medium">Service</th>
                            <th className="py-3 px-5 font-medium text-right">Base Price</th>
                            <th className="py-3 px-5 font-medium text-right">Inquiries</th>
                            <th className="py-3 px-5 font-medium text-right">Pipeline Value</th>
                            <th className="py-3 px-5 font-medium text-right">Case Studies</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-800/70">
                          {report.byService.map((row) => (
                            <tr key={row.serviceTitle} className="hover:bg-zinc-900/50">
                              <td className="py-3 px-5 font-medium text-zinc-100">
                                {row.serviceTitle}
                              </td>
                              <td className="py-3 px-5 text-right font-mono tabular-nums text-zinc-300">
                                {formatEgp(row.startingPriceEgp)}
                              </td>
                              <td className="py-3 px-5 text-right font-mono tabular-nums text-zinc-300">
                                {row.inquiryCount}
                              </td>
                              <td className="py-3 px-5 text-right font-mono tabular-nums text-amber-400 font-semibold">
                                {formatEgp(row.pipelineEgp)}
                              </td>
                              <td className="py-3 px-5 text-right font-mono tabular-nums text-zinc-300">
                                {row.projectCount}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 2: BRAND & CONTENT CMS */}
          {activeTab === 'cms' && (
            <div className="space-y-6">
              <div className="bg-[#111114] border border-zinc-800 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <img
                    src="/src/assets/images/techvibe_brand_logo_1796924297785.jpg"
                    alt="TechVibe Brand Emblem"
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-xl object-cover border border-zinc-700 shrink-0"
                  />
                  <TechVibeLogo size="lg" />
                  <div>
                    <h2 className="font-display text-sm font-bold text-zinc-100">
                      TechVibe Brand Logo Suite
                    </h2>
                    <p className="text-xs text-zinc-400">
                      High-resolution 3D metallic emblem and scalable vector SVG wordmark ready for web, social, and print.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href="/src/assets/images/techvibe_brand_logo_1796924297785.jpg"
                    download="techvibe-emblem.jpg"
                    className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-semibold text-zinc-950 inline-flex items-center gap-2"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Logo Image</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleDownloadLogoSvg}
                    className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-100 inline-flex items-center gap-2"
                  >
                    <Download className="w-3.5 h-3.5 text-amber-400" />
                    <span>Download SVG Logo</span>
                  </button>
                </div>
              </div>

              <form
                onSubmit={handleSaveCompany}
                className="bg-[#111114] border border-zinc-800 rounded-xl p-6 space-y-5"
              >
                <h2 className="font-display text-lg font-bold text-zinc-100">
                  Company Copy & Operations CMS
                </h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-zinc-300">Company Name</label>
                    <input
                      type="text"
                      value={companyDraft.name}
                      onChange={(e) =>
                        setCompanyDraft({ ...companyDraft, name: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-700 text-sm text-zinc-100"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-zinc-300">Tagline</label>
                    <input
                      type="text"
                      value={companyDraft.tagline}
                      onChange={(e) =>
                        setCompanyDraft({ ...companyDraft, tagline: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-700 text-sm text-zinc-100"
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-xs font-medium text-zinc-300">Hero Headline</label>
                    <input
                      type="text"
                      value={companyDraft.heroTitle}
                      onChange={(e) =>
                        setCompanyDraft({ ...companyDraft, heroTitle: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-700 text-sm text-zinc-100"
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-xs font-medium text-zinc-300">Hero Subtitle</label>
                    <textarea
                      rows={2}
                      value={companyDraft.heroSubtitle}
                      onChange={(e) =>
                        setCompanyDraft({ ...companyDraft, heroSubtitle: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-700 text-sm text-zinc-100"
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-xs font-medium text-zinc-300">About Us Copy</label>
                    <textarea
                      rows={3}
                      value={companyDraft.aboutBody}
                      onChange={(e) =>
                        setCompanyDraft({ ...companyDraft, aboutBody: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-700 text-sm text-zinc-100"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-zinc-300">Location</label>
                    <input
                      type="text"
                      value={companyDraft.location}
                      onChange={(e) =>
                        setCompanyDraft({ ...companyDraft, location: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-700 text-sm text-zinc-100"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-zinc-300">Working Hours</label>
                    <input
                      type="text"
                      value={companyDraft.workingHours}
                      onChange={(e) =>
                        setCompanyDraft({ ...companyDraft, workingHours: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-700 text-sm text-zinc-100"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-zinc-300">Human Support Hours</label>
                    <input
                      type="text"
                      value={companyDraft.humanSupportHours}
                      onChange={(e) =>
                        setCompanyDraft({
                          ...companyDraft,
                          humanSupportHours: e.target.value,
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-700 text-sm text-zinc-100"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-zinc-300">Phone / Email</label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={companyDraft.phone}
                        onChange={(e) =>
                          setCompanyDraft({ ...companyDraft, phone: e.target.value })
                        }
                        className="px-3 py-2.5 rounded-lg bg-[#09090B] border border-zinc-700 text-xs font-mono text-zinc-100"
                      />
                      <input
                        type="email"
                        value={companyDraft.email}
                        onChange={(e) =>
                          setCompanyDraft({ ...companyDraft, email: e.target.value })
                        }
                        className="px-3 py-2.5 rounded-lg bg-[#09090B] border border-zinc-700 text-xs text-zinc-100"
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm"
                >
                  Save Website Content
                </button>
              </form>
            </div>
          )}

          {/* TAB 3: SERVICES & EGP PRICING */}
          {activeTab === 'services' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-zinc-100">
                  Services & EGP Pricing Editor
                </h1>
                <p className="text-xs text-zinc-400 mt-1">
                  Adjust starting prices in EGP, delivery timelines, or descriptions for any of TechVibe's 6 services.
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                {services.map((srv) => (
                  <div
                    key={srv.id}
                    className="bg-[#111114] border border-zinc-800 rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display font-bold text-zinc-100">{srv.title}</h3>
                        <span className="font-mono text-sm font-semibold text-amber-400 tabular-nums">
                          {formatEgp(srv.startingPriceEgp)}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400">
                        {srv.billingUnit} · {srv.deliveryTimeline} ·{' '}
                        {srv.active ? 'Visible' : 'Hidden'}
                      </p>
                      <p className="text-xs text-zinc-300 leading-relaxed pt-1">
                        {srv.shortSummary}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingService({ ...srv })}
                      className="self-start px-3.5 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-100"
                    >
                      Edit Price & Details
                    </button>
                  </div>
                ))}
              </div>

              {editingService && (
                <form
                  onSubmit={handleSaveService}
                  className="bg-[#111114] border border-amber-500/40 rounded-xl p-6 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-zinc-100">
                      Editing: {editingService.title}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setEditingService(null)}
                      className="text-xs text-zinc-400 hover:text-zinc-200"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs text-zinc-300">Starting Price (EGP)</label>
                      <input
                        type="number"
                        min={0}
                        value={editingService.startingPriceEgp}
                        onChange={(e) =>
                          setEditingService({
                            ...editingService,
                            startingPriceEgp: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full px-3.5 py-2 rounded-lg bg-[#09090B] border border-zinc-700 text-sm font-mono text-zinc-100"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs text-zinc-300">Billing Unit</label>
                      <input
                        type="text"
                        value={editingService.billingUnit}
                        onChange={(e) =>
                          setEditingService({
                            ...editingService,
                            billingUnit: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2 rounded-lg bg-[#09090B] border border-zinc-700 text-sm text-zinc-100"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs text-zinc-300">Delivery Timeline</label>
                      <input
                        type="text"
                        value={editingService.deliveryTimeline}
                        onChange={(e) =>
                          setEditingService({
                            ...editingService,
                            deliveryTimeline: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2 rounded-lg bg-[#09090B] border border-zinc-700 text-sm text-zinc-100"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs text-zinc-300">Summary</label>
                    <textarea
                      rows={2}
                      value={editingService.shortSummary}
                      onChange={(e) =>
                        setEditingService({
                          ...editingService,
                          shortSummary: e.target.value,
                        })
                      }
                      className="w-full px-3.5 py-2 rounded-lg bg-[#09090B] border border-zinc-700 text-sm text-zinc-100"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <label className="flex items-center gap-2 text-xs text-zinc-300">
                      <input
                        type="checkbox"
                        checked={editingService.active}
                        onChange={(e) =>
                          setEditingService({
                            ...editingService,
                            active: e.target.checked,
                          })
                        }
                      />
                      <span>Service Active on Public Website</span>
                    </label>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-xs"
                    >
                      Save Changes
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* TAB 4: PORTFOLIO PROJECTS */}
          {activeTab === 'projects' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold text-zinc-100">
                    Portfolio Case Studies
                  </h1>
                  <p className="text-xs text-zinc-400 mt-1">
                    Manage delivered projects displayed across all 6 service categories.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowNewProject((p) => !p)}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-xs inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>{showNewProject ? 'Cancel' : 'Add Project'}</span>
                </button>
              </div>

              {showNewProject && (
                <form
                  onSubmit={handleCreateProject}
                  className="bg-[#111114] border border-zinc-800 rounded-xl p-6 space-y-4"
                >
                  <div className="grid sm:grid-cols-2 gap-4">
                    <input
                      type="text"
                      required
                      placeholder="Project Title"
                      value={newProjTitle}
                      onChange={(e) => setNewProjTitle(e.target.value)}
                      className="px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-700 text-sm text-zinc-100"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Client Name"
                      value={newProjClient}
                      onChange={(e) => setNewProjClient(e.target.value)}
                      className="px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-700 text-sm text-zinc-100"
                    />
                    <select
                      value={newProjCategory}
                      onChange={(e) =>
                        setNewProjCategory(e.target.value as ServiceItem['category'])
                      }
                      className="px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-700 text-sm text-zinc-100"
                    >
                      <option value="Front-End Development">Front-End Development</option>
                      <option value="Back-End Development">Back-End Development</option>
                      <option value="AI Solutions">AI Solutions</option>
                      <option value="UX/UI Design">UX/UI Design</option>
                      <option value="Graphic Design">Graphic Design</option>
                      <option value="Digital Marketing">Digital Marketing</option>
                    </select>
                    <input
                      type="text"
                      required
                      placeholder="Measurable Outcome (e.g. +140% Leads)"
                      value={newProjOutcome}
                      onChange={(e) => setNewProjOutcome(e.target.value)}
                      className="px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-700 text-sm text-zinc-100"
                    />
                    <input
                      type="text"
                      placeholder="Tech Stack (comma separated)"
                      value={newProjStack}
                      onChange={(e) => setNewProjStack(e.target.value)}
                      className="px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-700 text-sm text-zinc-100"
                    />
                    <input
                      type="text"
                      placeholder="Year"
                      value={newProjYear}
                      onChange={(e) => setNewProjYear(e.target.value)}
                      className="px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-700 text-sm font-mono text-zinc-100"
                    />
                  </div>
                  <textarea
                    rows={2}
                    required
                    placeholder="Project Summary"
                    value={newProjSummary}
                    onChange={(e) => setNewProjSummary(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-700 text-sm text-zinc-100"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-xs"
                  >
                    Publish Project to Portfolio
                  </button>
                </form>
              )}

              <div className="space-y-3">
                {projects.map((p) => (
                  <div
                    key={p.id}
                    className="bg-[#111114] border border-zinc-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <p className="text-xs text-zinc-400">
                        {p.serviceCategory} · {p.clientName} · {p.year}
                      </p>
                      <h3 className="font-display font-bold text-zinc-100">{p.title}</h3>
                      <p className="text-xs font-mono text-amber-400">{p.outcomeMetric}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteProject(p.id)}
                      className="px-3 py-1.5 rounded-lg bg-red-950/50 hover:bg-red-900/60 border border-red-800/60 text-xs text-red-200 inline-flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: SOCIAL MEDIA LINKS MANAGER */}
          {activeTab === 'socials' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-zinc-100">
                  Social Media Integration Manager
                </h1>
                <p className="text-xs text-zinc-400 mt-1">
                  Currently active: WhatsApp and Facebook. Add LinkedIn, Instagram, X, GitHub, Behance, or custom links anytime below.
                </p>
              </div>

              <form
                onSubmit={handleAddSocial}
                className="bg-[#111114] border border-zinc-800 rounded-xl p-6 space-y-4"
              >
                <div className="flex flex-wrap gap-2">
                  {SOCIAL_PRESETS.map((preset) => (
                    <button
                      key={preset.platform}
                      type="button"
                      onClick={() => {
                        setNewSocialPlatform(preset.platform);
                        setNewSocialLabel(preset.label);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        newSocialPlatform === preset.platform
                          ? 'bg-zinc-800 border-amber-400 text-amber-400'
                          : 'bg-[#09090B] border-zinc-800 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      + {preset.label}
                    </button>
                  ))}
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    value={newSocialLabel}
                    onChange={(e) => setNewSocialLabel(e.target.value)}
                    placeholder="Display Label"
                    className="px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-700 text-sm text-zinc-100"
                  />
                  <input
                    type="url"
                    required
                    value={newSocialUrl}
                    onChange={(e) => setNewSocialUrl(e.target.value)}
                    placeholder={
                      SOCIAL_PRESETS.find((p) => p.platform === newSocialPlatform)
                        ?.placeholder || 'https://...'
                    }
                    className="sm:col-span-2 px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-700 text-sm text-zinc-100"
                  />
                </div>

                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-xs inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Social Channel to Website</span>
                </button>
              </form>

              <div className="space-y-3">
                {socials.map((soc) => (
                  <div
                    key={soc.id}
                    className="bg-[#111114] border border-zinc-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-zinc-100">
                        {soc.label}{' '}
                        <span className="text-xs font-normal text-zinc-400">
                          ({soc.platform})
                        </span>
                      </p>
                      <p className="text-xs text-zinc-400 truncate max-w-md">{soc.url}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleSocial(soc)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                          soc.active
                            ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300'
                            : 'bg-zinc-900 border-zinc-700 text-zinc-400'
                        }`}
                      >
                        {soc.active ? 'Active' : 'Hidden'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSocial(soc.id)}
                        className="p-2 rounded-lg bg-red-950/40 hover:bg-red-900/60 text-red-300"
                        aria-label={`Delete ${soc.label}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 6: CLIENT INQUIRIES */}
          {activeTab === 'inquiries' && (
            <div className="space-y-5">
              <h1 className="font-display text-2xl font-bold text-zinc-100">
                Client Project Inquiries
              </h1>
              <div className="space-y-3">
                {inquiries.map((inq) => (
                  <div
                    key={inq.id}
                    className="bg-[#111114] border border-zinc-800 rounded-xl p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-bold text-zinc-100">
                          {inq.serviceTitle} —{' '}
                          <span className="text-amber-400 font-mono">
                            {formatEgp(inq.budgetEgp)}
                          </span>
                        </p>
                        <p className="text-xs text-zinc-400">
                          {inq.clientName} · {inq.clientEmail} · {inq.clientPhone}
                        </p>
                      </div>
                      <select
                        value={inq.status}
                        onChange={(e) =>
                          handleUpdateInquiryStatus(
                            inq.id,
                            e.target.value as ProjectInquiry['status']
                          )
                        }
                        className="px-3 py-1.5 rounded-lg bg-[#09090B] border border-zinc-700 text-xs text-zinc-100"
                      >
                        <option value="new">New</option>
                        <option value="reviewing">Reviewing</option>
                        <option value="quoted">Quoted</option>
                        <option value="won">Won</option>
                        <option value="archived">Archived</option>
                      </select>
                    </div>
                    <p className="text-xs text-zinc-300 leading-relaxed">{inq.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 7: HUMAN SUPPORT QUEUE */}
          {activeTab === 'support' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 space-y-3">
                <h1 className="font-display text-xl font-bold text-zinc-100">
                  Live Support Tickets ({tickets.length})
                </h1>
                {tickets.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTicketId(t.id)}
                    className={`w-full text-left p-4 rounded-xl border transition-colors ${
                      activeSupportTicket?.id === t.id
                        ? 'bg-zinc-800/80 border-amber-500/60'
                        : 'bg-[#111114] border-zinc-800 hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-zinc-100 truncate">
                        {t.subject}
                      </span>
                      <span className="text-[11px] font-mono text-amber-400 capitalize shrink-0">
                        {t.status.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400 mt-1">
                      {t.userName} · Priority: {t.priority}
                    </p>
                  </button>
                ))}
              </div>

              <div className="lg:col-span-7 bg-[#111114] border border-zinc-800 rounded-xl p-5 flex flex-col justify-between min-h-[420px]">
                {activeSupportTicket ? (
                  <>
                    <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
                      <div>
                        <h2 className="font-display text-base font-bold text-zinc-100">
                          {activeSupportTicket.subject}
                        </h2>
                        <p className="text-xs text-zinc-400">
                          {activeSupportTicket.userName} ({activeSupportTicket.userEmail})
                        </p>
                      </div>
                      <select
                        value={activeSupportTicket.status}
                        onChange={(e) =>
                          handleResolveTicket(
                            activeSupportTicket.id,
                            e.target.value as SupportTicket['status']
                          )
                        }
                        className="px-3 py-1.5 rounded-lg bg-[#09090B] border border-zinc-700 text-xs text-zinc-100"
                      >
                        <option value="open">Open</option>
                        <option value="in_progress">In Progress</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    </div>

                    <div className="flex-1 py-4 space-y-3 overflow-y-auto max-h-72">
                      {activeSupportTicket.messages.map((m) => (
                        <div key={m.id} className="space-y-1">
                          <p className="text-[11px] text-zinc-500">
                            {m.senderName} ({m.senderRole})
                          </p>
                          <div className="p-3 rounded-lg bg-[#09090B] border border-zinc-800 text-xs text-zinc-200">
                            {m.text}
                          </div>
                        </div>
                      ))}
                    </div>

                    <form onSubmit={handleSendAgentReply} className="flex gap-2 pt-3 border-t border-zinc-800">
                      <input
                        type="text"
                        value={agentReply}
                        onChange={(e) => setAgentReply(e.target.value)}
                        placeholder="Reply as TechVibe human support..."
                        className="flex-1 px-3.5 py-2 rounded-lg bg-[#09090B] border border-zinc-700 text-xs text-zinc-100"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-xs"
                      >
                        Send Reply
                      </button>
                    </form>
                  </>
                ) : (
                  <p className="text-sm text-zinc-500 m-auto">No support tickets yet.</p>
                )}
              </div>
            </div>
          )}

          {/* TAB 8: ADMINS, USERS & GRANULAR PERMISSIONS */}
          {activeTab === 'accounts' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-zinc-100">
                  Admins, Accounts & Permissions (RBAC)
                </h1>
                <p className="text-xs text-zinc-400 mt-1">
                  Manage admin roles, assign granular permissions, suspend accounts, or pre-provision new team members.
                </p>
              </div>

              <form
                onSubmit={handleCreateAccount}
                className="bg-[#111114] border border-zinc-800 rounded-xl p-5 grid sm:grid-cols-5 gap-3 items-end"
              >
                <div className="space-y-1">
                  <label className="text-xs text-zinc-400">Full Name</label>
                  <input
                    type="text"
                    required
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    placeholder="Team Member"
                    className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-zinc-700 text-xs text-zinc-100"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-zinc-400">Email</label>
                  <input
                    type="email"
                    required
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                    placeholder="member@techvibe.eg"
                    className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-zinc-700 text-xs text-zinc-100"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-zinc-400">Role</label>
                  <select
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-zinc-700 text-xs text-zinc-100"
                  >
                    <option value="admin">Admin</option>
                    <option value="support_agent">Support Agent</option>
                    <option value="client">Client</option>
                    {user.role === 'super_admin' && (
                      <option value="super_admin">Super Admin</option>
                    )}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-zinc-400">Auth Provider</label>
                  <select
                    value={newUserProvider}
                    onChange={(e) =>
                      setNewUserProvider(e.target.value as AuthProviderType)
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-zinc-700 text-xs text-zinc-100"
                  >
                    <option value="google">Google</option>
                    <option value="facebook">Facebook</option>
                    <option value="github">GitHub</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="py-2 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-xs"
                >
                  Add Account
                </button>
              </form>

              <div className="space-y-4">
                {usersList.map((u) => (
                  <div
                    key={u.id}
                    className="bg-[#111114] border border-zinc-800 rounded-xl p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-bold text-zinc-100">{u.name}</p>
                        <p className="text-xs text-zinc-400">
                          {u.email} · Provider: {u.provider} · Status: {u.status}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <select
                          value={u.role}
                          disabled={u.email === 'seifeltorky123@gmail.com'}
                          onChange={(e) =>
                            handleChangeUserRole(u, e.target.value as UserRole)
                          }
                          className="px-3 py-1.5 rounded-lg bg-[#09090B] border border-zinc-700 text-xs text-zinc-100"
                        >
                          <option value="super_admin">Super Admin</option>
                          <option value="admin">Admin</option>
                          <option value="support_agent">Support Agent</option>
                          <option value="client">Client</option>
                        </select>
                        {u.email !== 'seifeltorky123@gmail.com' && (
                          <button
                            type="button"
                            onClick={() => handleToggleUserSuspend(u)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                              u.status === 'active'
                                ? 'bg-red-950/40 border-red-800/60 text-red-200'
                                : 'bg-emerald-950/40 border-emerald-800/60 text-emerald-200'
                            }`}
                          >
                            {u.status === 'active' ? 'Suspend' : 'Activate'}
                          </button>
                        )}
                      </div>
                    </div>

                    {u.role !== 'super_admin' && (
                      <div className="pt-3 border-t border-zinc-800/80 flex flex-wrap gap-2">
                        {ALL_PERMISSION_META.map((perm) => {
                          const enabled = u.permissions.includes(perm.key);
                          return (
                            <button
                              key={perm.key}
                              type="button"
                              onClick={() => handleToggleUserPerm(u, perm.key)}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors ${
                                enabled
                                  ? 'bg-zinc-800 border-amber-500/50 text-amber-300'
                                  : 'bg-[#09090B] border-zinc-800 text-zinc-500 hover:text-zinc-300'
                              }`}
                            >
                              {enabled ? '✓ ' : '+ '}
                              {perm.label}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
