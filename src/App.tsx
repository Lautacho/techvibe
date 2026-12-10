import React, { useCallback, useEffect, useState } from 'react';
import { Bell, X } from 'lucide-react';
import { LoginGate } from './components/LoginGate';
import { PublicPortal } from './components/PublicPortal';
import { AdminDashboard, type AdminTabKey } from './components/AdminDashboard';
import { SupportCenter } from './components/SupportCenter';
import { apiFetch, getStoredToken, setStoredToken, userCanAccessAdmin } from './lib/api';
import { firebaseSignOut, initFirebaseAuth } from './lib/firebaseAuth';
import type {
  AppNotification,
  SiteBootstrapData,
  SupportTicket,
  UserAccount,
} from './types';

interface PublicConfig {
  companyName: string;
  tagline: string;
  location: string;
  workingHours: string;
  humanSupportHours: string;
}

export default function App() {
  const [booting, setBooting] = useState(true);
  const [publicConfig, setPublicConfig] = useState<PublicConfig>({
    companyName: 'TechVibe',
    tagline: 'Engineering Digital Products, Applied AI, and Brand Systems',
    location: 'Abu Qir, Alexandria, Egypt',
    workingHours: '24 Hours Daily · 7 Days a Week',
    humanSupportHours: '8:00 AM – 12:00 AM EET · Daily',
  });
  const [user, setUser] = useState<UserAccount | null>(null);
  const [siteData, setSiteData] = useState<SiteBootstrapData | null>(null);
  const [viewMode, setViewMode] = useState<'portal' | 'admin'>('portal');
  const [adminInitialTab, setAdminInitialTab] = useState<AdminTabKey>('reports');

  const [supportOpen, setSupportOpen] = useState(false);
  const [supportTab, setSupportTab] = useState<'ai' | 'human' | 'notifications'>('ai');
  const [liveToast, setLiveToast] = useState<AppNotification | null>(null);

  const loadSiteData = useCallback(async () => {
    const data = await apiFetch<SiteBootstrapData>('/api/site-data');
    setSiteData(data);
  }, []);

  useEffect(() => {
    const unsubscribe = initFirebaseAuth();
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const pub = await apiFetch<PublicConfig>('/api/public/config');
        if (active) setPublicConfig(pub);
      } catch {
        // fallback defaults already set
      }

      const token = getStoredToken();
      if (token) {
        try {
          const me = await apiFetch<{ user: UserAccount }>('/api/auth/me');
          const data = await apiFetch<SiteBootstrapData>('/api/site-data');
          if (active) {
            setUser(me.user);
            setSiteData(data);
          }
        } catch {
          setStoredToken(null);
        }
      }
      if (active) setBooting(false);
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  // Real-time SSE stream for instant notifications and live human support messages
  useEffect(() => {
    if (!user) return;
    const token = getStoredToken();
    if (!token) return;

    const es = new EventSource(
      `/api/notifications/stream?token=${encodeURIComponent(token)}`
    );

    es.addEventListener('notification', (event) => {
      try {
        const incoming = JSON.parse((event as MessageEvent).data) as AppNotification;
        setSiteData((prev) =>
          prev
            ? {
                ...prev,
                notifications: [
                  incoming,
                  ...prev.notifications.filter((n) => n.id !== incoming.id),
                ],
              }
            : prev
        );
        setLiveToast(incoming);
        setTimeout(() => {
          setLiveToast((curr) => (curr?.id === incoming.id ? null : curr));
        }, 6000);
      } catch {
        // ignore malformed event
      }
    });

    es.addEventListener('ticket', (event) => {
      try {
        const updatedTicket = JSON.parse((event as MessageEvent).data) as SupportTicket;
        setSiteData((prev) => {
          if (!prev) return prev;
          const exists = prev.tickets.some((t) => t.id === updatedTicket.id);
          return {
            ...prev,
            tickets: exists
              ? prev.tickets.map((t) => (t.id === updatedTicket.id ? updatedTicket : t))
              : [updatedTicket, ...prev.tickets],
          };
        });
      } catch {
        // ignore malformed event
      }
    });

    return () => {
      es.close();
    };
  }, [user]);

  const handleAuthenticated = async (authedUser: UserAccount) => {
    setUser(authedUser);
    await loadSiteData();
  };

  const handleSignOut = async () => {
    try {
      await Promise.allSettled([
        apiFetch('/api/auth/logout', { method: 'POST' }),
        firebaseSignOut(),
      ]);
    } catch {
      // ignore
    }
    setStoredToken(null);
    setUser(null);
    setSiteData(null);
    setViewMode('portal');
    setSupportOpen(false);
  };

  if (booting) {
    return (
      <div className="min-h-screen bg-[#09090B] text-zinc-400 flex items-center justify-center text-sm">
        Loading TechVibe workspace...
      </div>
    );
  }

  // Mandatory Login Gate before browsing
  if (!user || !siteData) {
    return (
      <LoginGate
        companyInfo={publicConfig}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  return (
    <>
      {viewMode === 'admin' && userCanAccessAdmin(user) ? (
        <AdminDashboard
          user={user}
          initialTab={adminInitialTab}
          company={siteData.company}
          socials={siteData.socials}
          services={siteData.services}
          projects={siteData.projects}
          inquiries={siteData.inquiries}
          tickets={siteData.tickets}
          onBackToSite={() => setViewMode('portal')}
          onDataChanged={loadSiteData}
        />
      ) : (
        <PublicPortal
          user={user}
          company={siteData.company}
          socials={siteData.socials}
          services={siteData.services}
          projects={siteData.projects}
          onOpenAdmin={() => {
            setAdminInitialTab('reports');
            setViewMode('admin');
          }}
          onSignOut={handleSignOut}
          onInquiryCreated={(inq) =>
            setSiteData((prev) =>
              prev ? { ...prev, inquiries: [inq, ...prev.inquiries] } : prev
            )
          }
          onOpenSupport={(tab) => {
            setSupportTab(tab);
            setSupportOpen(true);
          }}
        />
      )}

      {/* Dual AI + Human Support & Instant Notifications */}
      <SupportCenter
        user={user}
        company={siteData.company}
        tickets={siteData.tickets}
        notifications={siteData.notifications}
        isOpen={supportOpen}
        activeTab={supportTab}
        onOpenChange={setSupportOpen}
        onTabChange={setSupportTab}
        onTicketsUpdated={(tickets) =>
          setSiteData((prev) => (prev ? { ...prev, tickets } : prev))
        }
        onNotificationsUpdated={(notifications) =>
          setSiteData((prev) => (prev ? { ...prev, notifications } : prev))
        }
        onNavigateToAdmin={
          userCanAccessAdmin(user)
            ? (tab) => {
                setAdminInitialTab((tab as AdminTabKey) || 'reports');
                setViewMode('admin');
              }
            : undefined
        }
      />

      {/* Instant Notification Toast */}
      {liveToast && (
        <div
          role="status"
          className="fixed top-20 right-5 z-50 w-80 bg-[#141418] border border-amber-500/50 rounded-xl p-4 shadow-2xl flex items-start gap-3"
        >
          <Bell className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-zinc-100">{liveToast.title}</p>
            <p className="text-xs text-zinc-400 mt-0.5 line-clamp-2">{liveToast.body}</p>
          </div>
          <button
            type="button"
            onClick={() => setLiveToast(null)}
            aria-label="Dismiss notification"
            className="text-zinc-500 hover:text-zinc-200"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </>
  );
}
