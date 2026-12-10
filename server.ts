import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';
import {
  ALL_PERMISSIONS,
  ROLE_DEFAULT_PERMISSIONS,
  SUPER_ADMIN_EMAIL,
  computePerformanceReport,
  generateId,
  getUserByToken,
  hasPermission,
  isStaffOrAdmin,
  loadStore,
  saveStore,
  upsertUserSession,
} from './server/store';
import type {
  AppNotification,
  AuthProviderType,
  PermissionKey,
  PortfolioProject,
  ProjectInquiry,
  ServiceItem,
  SocialLink,
  SupportTicket,
  UserAccount,
  UserRole,
} from './src/types';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.use(express.json({ limit: '2mb' }));

// SSE notification subscribers
interface SseClient {
  id: string;
  userId: string;
  isStaff: boolean;
  res: express.Response;
}
const sseClients = new Map<string, SseClient>();

function broadcastNotification(notification: AppNotification) {
  for (const client of sseClients.values()) {
    const shouldReceive =
      (notification.recipientUserId === 'admins' && client.isStaff) ||
      notification.recipientUserId === client.userId;
    if (shouldReceive) {
      client.res.write(`event: notification\ndata: ${JSON.stringify(notification)}\n\n`);
    }
  }
}

function broadcastTicketUpdate(ticket: SupportTicket) {
  for (const client of sseClients.values()) {
    if (client.isStaff || ticket.userId === client.userId) {
      client.res.write(`event: ticket\ndata: ${JSON.stringify(ticket)}\n\n`);
    }
  }
}

function getBearerToken(req: express.Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (typeof req.query.token === 'string' && req.query.token.trim()) {
    return req.query.token.trim();
  }
  return null;
}

function requireAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const token = getBearerToken(req);
  const user = getUserByToken(token);
  if (!user) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  (req as express.Request & { currentUser: UserAccount; sessionToken: string }).currentUser = user;
  (req as express.Request & { currentUser: UserAccount; sessionToken: string }).sessionToken =
    token!;
  next();
}

function getReqUser(req: express.Request): UserAccount {
  return (req as express.Request & { currentUser: UserAccount }).currentUser;
}

function requirePerm(permission: PermissionKey) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const user = getReqUser(req);
    if (!hasPermission(user, permission)) {
      res.status(403).json({ error: `Insufficient permission: ${permission} required.` });
      return;
    }
    next();
  };
}

// Public config for the mandatory Login Gate screen (no private data exposed)
app.get('/api/public/config', (_req, res) => {
  const store = loadStore();
  res.json({
    companyName: store.company.name,
    tagline: store.company.tagline,
    location: store.company.location,
    workingHours: store.company.workingHours,
    humanSupportHours: store.company.humanSupportHours,
    providers: ['google', 'facebook', 'github'],
    serviceCount: store.services.filter((s) => s.active).length,
  });
});

interface FirebaseLookupUser {
  localId: string;
  email?: string;
  emailVerified?: boolean;
  displayName?: string;
  photoUrl?: string;
  disabled?: boolean;
  providerUserInfo?: { providerId: string; email?: string; displayName?: string }[];
}

function getFirebaseWebApiKey(): string | null {
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (!fs.existsSync(cfgPath)) return null;
    const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as { apiKey?: string };
    return raw.apiKey || null;
  } catch {
    return null;
  }
}

// Strict Authentication: verifies ID token + Google OAuth userinfo directly with Google before opening session
app.post('/api/auth/verify-provider', async (req, res) => {
  const { idToken, googleAccessToken, provider } = req.body as {
    idToken?: string;
    googleAccessToken?: string;
    provider?: AuthProviderType;
  };

  if (!provider || !['google', 'facebook', 'github'].includes(provider)) {
    res.status(400).json({ error: 'Unsupported auth provider.' });
    return;
  }
  if (!idToken || typeof idToken !== 'string') {
    res.status(401).json({ error: 'A valid provider ID token is required.' });
    return;
  }

  const firebaseApiKey = getFirebaseWebApiKey();
  if (!firebaseApiKey) {
    res.status(503).json({ error: 'Authentication configuration is missing on the server.' });
    return;
  }

  try {
    // Step 1: Verify ID Token directly with Google Identity Toolkit
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );

    if (!lookupRes.ok) {
      res.status(401).json({ error: 'Google verification rejected this sign-in token.' });
      return;
    }

    const lookupJson = (await lookupRes.json()) as { users?: FirebaseLookupUser[] };
    const fbUser = lookupJson.users?.[0];
    if (!fbUser || !fbUser.email) {
      res.status(401).json({ error: 'Verified account email was not returned by provider.' });
      return;
    }
    if (fbUser.disabled) {
      res.status(403).json({ error: 'This account is disabled in Google/Firebase Authentication.' });
      return;
    }

    const expectedProviderId =
      provider === 'google'
        ? 'google.com'
        : provider === 'facebook'
          ? 'facebook.com'
          : 'github.com';

    const hasMatchingProvider = fbUser.providerUserInfo?.some(
      (p) => p.providerId === expectedProviderId
    );
    if (!hasMatchingProvider) {
      res.status(401).json({ error: `Token does not match ${provider} authentication provider.` });
      return;
    }

    let verifiedName = fbUser.displayName || '';
    let verifiedEmail = fbUser.email;
    let verifiedAvatar = fbUser.photoUrl;

    // Step 2: For Google Sign-In, strictly require emailVerified === true AND verify directly against Google OAuth UserInfo
    if (provider === 'google') {
      if (!fbUser.emailVerified) {
        res.status(403).json({ error: 'Your Google email address is not verified.' });
        return;
      }
      if (!googleAccessToken || typeof googleAccessToken !== 'string') {
        res.status(401).json({ error: 'Google OAuth verification token is missing.' });
        return;
      }

      const googleRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${googleAccessToken}` },
      });
      if (!googleRes.ok) {
        res.status(401).json({ error: 'Google OAuth userinfo check failed. Please sign in again.' });
        return;
      }

      const googleProfile = (await googleRes.json()) as {
        email?: string;
        email_verified?: boolean;
        name?: string;
        picture?: string;
      };

      if (
        !googleProfile.email ||
        !googleProfile.email_verified ||
        googleProfile.email.toLowerCase() !== fbUser.email.toLowerCase()
      ) {
        res.status(403).json({
          error: 'Google account verification failed: email mismatch or unverified Google account.',
        });
        return;
      }

      verifiedEmail = googleProfile.email;
      verifiedName = googleProfile.name || verifiedName;
      verifiedAvatar = googleProfile.picture || verifiedAvatar;
    } else if (!fbUser.emailVerified) {
      res.status(403).json({
        error: `Please verify your email address with ${provider} before signing in.`,
      });
      return;
    }

    const result = upsertUserSession({
      name: verifiedName,
      email: verifiedEmail,
      provider,
      avatarUrl: verifiedAvatar,
    });
    if ('error' in result) {
      res.status(403).json({ error: result.error });
      return;
    }

    res.json({ user: result.user, token: result.token });
  } catch (err) {
    console.error('Strict auth verification error:', err);
    res.status(502).json({ error: 'Unable to reach Google verification servers. Please try again.' });
  }
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: getReqUser(req) });
});

app.post('/api/auth/logout', requireAuth, (req, res) => {
  const token = getBearerToken(req);
  if (token) {
    const store = loadStore();
    delete store.sessions[token];
    saveStore(store);
  }
  res.json({ ok: true });
});

// Real-time SSE notifications stream
app.get('/api/notifications/stream', requireAuth, (req, res) => {
  const user = getReqUser(req);
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const clientId = generateId('sse');
  sseClients.set(clientId, {
    id: clientId,
    userId: user.id,
    isStaff: isStaffOrAdmin(user),
    res,
  });

  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);

  const keepAlive = setInterval(() => {
    res.write(': ping\n\n');
  }, 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
    sseClients.delete(clientId);
  });
});

// Authenticated site bootstrap data
app.get('/api/site-data', requireAuth, (req, res) => {
  const user = getReqUser(req);
  const store = loadStore();
  const staff = isStaffOrAdmin(user);
  const canManageSocials = hasPermission(user, 'manage_socials');
  const canManageServices = hasPermission(user, 'manage_services');

  const notifications = store.notifications
    .filter(
      (n) =>
        n.recipientUserId === user.id || (n.recipientUserId === 'admins' && staff)
    )
    .slice(0, 40);

  const tickets = staff
    ? store.tickets
    : store.tickets.filter((t) => t.userId === user.id);

  const inquiries =
    hasPermission(user, 'view_reports') || hasPermission(user, 'manage_content')
      ? store.inquiries
      : store.inquiries.filter((i) => i.userId === user.id);

  res.json({
    company: store.company,
    socials: canManageSocials ? store.socials : store.socials.filter((s) => s.active),
    services: canManageServices ? store.services : store.services.filter((s) => s.active),
    projects: store.projects,
    inquiries,
    tickets,
    notifications,
  });
});

// Mark notifications read
app.patch('/api/notifications/read-all', requireAuth, (req, res) => {
  const user = getReqUser(req);
  const store = loadStore();
  const staff = isStaffOrAdmin(user);

  store.notifications.forEach((n) => {
    if (
      (n.recipientUserId === user.id || (n.recipientUserId === 'admins' && staff)) &&
      !n.readBy.includes(user.id)
    ) {
      n.readBy.push(user.id);
    }
  });
  saveStore(store);
  res.json({ ok: true });
});

app.patch('/api/notifications/:id/read', requireAuth, (req, res) => {
  const user = getReqUser(req);
  const store = loadStore();
  const target = store.notifications.find((n) => n.id === req.params.id);
  if (target && !target.readBy.includes(user.id)) {
    target.readBy.push(user.id);
    saveStore(store);
  }
  res.json({ ok: true });
});

// Client submits project inquiry / quote request
app.post('/api/inquiries', requireAuth, (req, res) => {
  const user = getReqUser(req);
  const store = loadStore();
  const { serviceId, clientPhone, budgetEgp, message } = req.body as {
    serviceId?: string;
    clientPhone?: string;
    budgetEgp?: number;
    message?: string;
  };

  const service = store.services.find((s) => s.id === serviceId);
  if (!service) {
    res.status(400).json({ error: 'Selected service not found.' });
    return;
  }
  if (!message || message.trim().length < 5) {
    res.status(400).json({ error: 'Please include brief project details.' });
    return;
  }

  const now = new Date().toISOString();
  const inquiry: ProjectInquiry = {
    id: generateId('inq'),
    userId: user.id,
    clientName: user.name,
    clientEmail: user.email,
    clientPhone: (clientPhone || store.company.phone).trim(),
    serviceId: service.id,
    serviceTitle: service.title,
    budgetEgp: Number(budgetEgp) > 0 ? Number(budgetEgp) : service.startingPriceEgp,
    message: message.trim(),
    status: 'new',
    createdAt: now,
    updatedAt: now,
  };

  store.inquiries.unshift(inquiry);

  const notification: AppNotification = {
    id: generateId('ntf'),
    recipientUserId: 'admins',
    title: `New ${service.title} Inquiry`,
    body: `${user.name} submitted a project inquiry (${inquiry.budgetEgp.toLocaleString('en-US')} EGP).`,
    type: 'inquiry',
    readBy: [],
    createdAt: now,
    linkTab: 'inquiries',
  };
  store.notifications.unshift(notification);
  saveStore(store);
  broadcastNotification(notification);

  res.status(201).json({ inquiry });
});

// AI Support Bot powered by server-side @google/genai (gemini-4-hydrogen)
app.post('/api/support/ai-chat', requireAuth, async (req, res) => {
  const user = getReqUser(req);
  const { messages } = req.body as {
    messages?: { role: 'user' | 'assistant'; text: string }[];
  };
  if (!Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: 'Messages array is required.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured in Settings > Secrets. Please switch to Human Support or check your secret configuration.',
    });
    return;
  }

  const store = loadStore();
  const activeServicesText = store.services
    .filter((s) => s.active)
    .map(
      (s) =>
        `- ${s.title} (${s.category}): starting at ${s.startingPriceEgp.toLocaleString('en-US')} EGP (${s.billingUnit}), timeline ${s.deliveryTimeline}. Deliverables: ${s.deliverables.join(', ')}.`
    )
    .join('\n');

  const activeSocialsText = store.socials
    .filter((s) => s.active)
    .map((s) => `${s.label}: ${s.url}`)
    .join(', ');

  const systemInstruction = `You are TechVibe's official AI Support Specialist assisting authenticated user ${user.name} (${user.email}).
Company Facts (Strictly factual, do not invent details):
- Company Name: ${store.company.name}
- Headquarters: ${store.company.location}
- Working Hours: ${store.company.workingHours}
- Human Support Hours: ${store.company.humanSupportHours}
- Phone & WhatsApp: ${store.company.phone}
- Official Email: ${store.company.email}
- Active Social Channels: ${activeSocialsText}

Services & Current EGP Pricing:
${activeServicesText}

Guidelines:
- Answer clearly, concisely, and professionally in English (or Arabic if the user writes in Arabic).
- Quote exact EGP prices from the service list above and mention that custom enterprise scopes can be requested via the Request Quote form or Human Support tab.
- If the user asks for live human assistance, invoice modifications, or custom negotiations, guide them to click the "Human Support" tab inside this support drawer (available 8:00 AM – 12:00 AM EET daily) or reach out via WhatsApp (${store.company.phone}).`;

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const conversation = messages
      .slice(-10)
      .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`)
      .join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: conversation,
      config: {
        systemInstruction,
      },
    });

    const reply = response.text?.trim();
    if (!reply) {
      res.status(502).json({ error: 'AI assistant returned an empty response.' });
      return;
    }

    store.aiChatCounter += 1;
    saveStore(store);

    res.json({ reply });
  } catch (err) {
    console.error('Gemini support chat error:', err);
    const errMsg = err instanceof Error ? err.message : 'AI service error';
    res.status(502).json({ error: `AI Support unavailable: ${errMsg}` });
  }
});

// Human Support Tickets & Instant Notifications
app.get('/api/support/tickets', requireAuth, (req, res) => {
  const user = getReqUser(req);
  const store = loadStore();
  const tickets = isStaffOrAdmin(user)
    ? store.tickets
    : store.tickets.filter((t) => t.userId === user.id);
  res.json({ tickets });
});

app.post('/api/support/tickets', requireAuth, (req, res) => {
  const user = getReqUser(req);
  const { subject, message, priority, channel } = req.body as {
    subject?: string;
    message?: string;
    priority?: 'normal' | 'high' | 'urgent';
    channel?: 'human' | 'ai_escalated';
  };

  if (!subject?.trim() || !message?.trim()) {
    res.status(400).json({ error: 'Subject and message are required.' });
    return;
  }

  const store = loadStore();
  const now = new Date().toISOString();
  const ticket: SupportTicket = {
    id: generateId('tkt'),
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    subject: subject.trim(),
    channel: channel || 'human',
    priority: priority || 'normal',
    status: 'open',
    createdAt: now,
    updatedAt: now,
    messages: [
      {
        id: generateId('msg'),
        senderId: user.id,
        senderName: user.name,
        senderRole: 'client',
        text: message.trim(),
        createdAt: now,
      },
    ],
  };

  store.tickets.unshift(ticket);

  const notification: AppNotification = {
    id: generateId('ntf'),
    recipientUserId: 'admins',
    title: `New Support Ticket (${ticket.priority.toUpperCase()})`,
    body: `${user.name}: ${ticket.subject}`,
    type: 'support',
    readBy: [],
    createdAt: now,
    linkTab: 'support',
  };
  store.notifications.unshift(notification);
  saveStore(store);

  broadcastTicketUpdate(ticket);
  broadcastNotification(notification);

  res.status(201).json({ ticket });
});

app.post('/api/support/tickets/:id/messages', requireAuth, (req, res) => {
  const user = getReqUser(req);
  const { text } = req.body as { text?: string };
  if (!text?.trim()) {
    res.status(400).json({ error: 'Message text is required.' });
    return;
  }

  const store = loadStore();
  const ticket = store.tickets.find((t) => t.id === req.params.id);
  if (!ticket) {
    res.status(404).json({ error: 'Ticket not found.' });
    return;
  }

  const staff = isStaffOrAdmin(user) && hasPermission(user, 'handle_support');
  if (ticket.userId !== user.id && !staff) {
    res.status(403).json({ error: 'Not authorized to reply to this ticket.' });
    return;
  }

  const now = new Date().toISOString();
  ticket.messages.push({
    id: generateId('msg'),
    senderId: user.id,
    senderName: user.name,
    senderRole: staff ? 'agent' : 'client',
    text: text.trim(),
    createdAt: now,
  });
  ticket.updatedAt = now;
  if (staff) {
    ticket.assignedAgentName = user.name;
    if (ticket.status === 'open') ticket.status = 'in_progress';
  }

  const notification: AppNotification = {
    id: generateId('ntf'),
    recipientUserId: staff ? ticket.userId : 'admins',
    title: staff ? 'Human Support Reply' : 'Client Support Message',
    body: `${user.name} replied on "${ticket.subject}": ${text.trim().slice(0, 90)}`,
    type: 'support',
    readBy: [],
    createdAt: now,
    linkTab: 'support',
  };
  store.notifications.unshift(notification);
  saveStore(store);

  broadcastTicketUpdate(ticket);
  broadcastNotification(notification);

  res.json({ ticket });
});

app.patch(
  '/api/support/tickets/:id',
  requireAuth,
  requirePerm('handle_support'),
  (req, res) => {
    const { status, priority } = req.body as {
      status?: SupportTicket['status'];
      priority?: SupportTicket['priority'];
    };
    const store = loadStore();
    const ticket = store.tickets.find((t) => t.id === req.params.id);
    if (!ticket) {
      res.status(404).json({ error: 'Ticket not found.' });
      return;
    }

    if (status) ticket.status = status;
    if (priority) ticket.priority = priority;
    ticket.updatedAt = new Date().toISOString();

    const notification: AppNotification = {
      id: generateId('ntf'),
      recipientUserId: ticket.userId,
      title: `Ticket Status Updated`,
      body: `"${ticket.subject}" is now marked as ${ticket.status.replace('_', ' ')}.`,
      type: 'support',
      readBy: [],
      createdAt: ticket.updatedAt,
      linkTab: 'support',
    };
    store.notifications.unshift(notification);
    saveStore(store);

    broadcastTicketUpdate(ticket);
    broadcastNotification(notification);
    res.json({ ticket });
  }
);

// === ADMIN CMS ROUTES ===

app.put(
  '/api/admin/company',
  requireAuth,
  requirePerm('manage_content'),
  (req, res) => {
    const store = loadStore();
    const updates = req.body as Partial<typeof store.company>;
    store.company = {
      ...store.company,
      ...updates,
      name: updates.name?.trim() || store.company.name,
      updatedAt: new Date().toISOString(),
    };
    saveStore(store);
    res.json({ company: store.company });
  }
);

// Social Media Manager
app.post(
  '/api/admin/socials',
  requireAuth,
  requirePerm('manage_socials'),
  (req, res) => {
    const { platform, label, url, active } = req.body as Partial<SocialLink>;
    if (!platform || !label?.trim() || !url?.trim()) {
      res.status(400).json({ error: 'Platform, label, and URL are required.' });
      return;
    }
    const store = loadStore();
    const social: SocialLink = {
      id: generateId('soc'),
      platform,
      label: label.trim(),
      url: url.trim(),
      active: active ?? true,
    };
    store.socials.push(social);
    saveStore(store);
    res.status(201).json({ social });
  }
);

app.put(
  '/api/admin/socials/:id',
  requireAuth,
  requirePerm('manage_socials'),
  (req, res) => {
    const store = loadStore();
    const idx = store.socials.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Social link not found.' });
      return;
    }
    store.socials[idx] = { ...store.socials[idx], ...req.body };
    saveStore(store);
    res.json({ social: store.socials[idx] });
  }
);

app.delete(
  '/api/admin/socials/:id',
  requireAuth,
  requirePerm('manage_socials'),
  (req, res) => {
    const store = loadStore();
    store.socials = store.socials.filter((s) => s.id !== req.params.id);
    saveStore(store);
    res.json({ ok: true });
  }
);

// Services & EGP Pricing Manager
app.post(
  '/api/admin/services',
  requireAuth,
  requirePerm('manage_services'),
  (req, res) => {
    const body = req.body as Partial<ServiceItem>;
    if (!body.title?.trim() || !body.category) {
      res.status(400).json({ error: 'Service title and category are required.' });
      return;
    }
    const store = loadStore();
    const service: ServiceItem = {
      id: generateId('srv'),
      slug: body.title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      order: store.services.length + 1,
      title: body.title.trim(),
      category: body.category,
      shortSummary: body.shortSummary?.trim() || '',
      description: body.description?.trim() || '',
      startingPriceEgp: Number(body.startingPriceEgp) || 0,
      billingUnit: body.billingUnit?.trim() || 'Per Project',
      deliveryTimeline: body.deliveryTimeline?.trim() || '2 – 4 Weeks',
      deliverables: Array.isArray(body.deliverables) ? body.deliverables : [],
      imageUrl: body.imageUrl || '/src/assets/images/service_frontend_dev_1796907159387.jpg',
      active: body.active ?? true,
    };
    store.services.push(service);
    saveStore(store);
    res.status(201).json({ service });
  }
);

app.put(
  '/api/admin/services/:id',
  requireAuth,
  requirePerm('manage_services'),
  (req, res) => {
    const store = loadStore();
    const idx = store.services.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Service not found.' });
      return;
    }
    const body = req.body as Partial<ServiceItem>;
    store.services[idx] = {
      ...store.services[idx],
      ...body,
      startingPriceEgp:
        body.startingPriceEgp !== undefined
          ? Math.max(0, Number(body.startingPriceEgp) || 0)
          : store.services[idx].startingPriceEgp,
    };
    saveStore(store);
    res.json({ service: store.services[idx] });
  }
);

app.delete(
  '/api/admin/services/:id',
  requireAuth,
  requirePerm('manage_services'),
  (req, res) => {
    const store = loadStore();
    store.services = store.services.filter((s) => s.id !== req.params.id);
    saveStore(store);
    res.json({ ok: true });
  }
);

// Portfolio / Previous Projects Manager
app.post(
  '/api/admin/projects',
  requireAuth,
  requirePerm('manage_projects'),
  (req, res) => {
    const body = req.body as Partial<PortfolioProject>;
    if (!body.title?.trim() || !body.serviceCategory) {
      res.status(400).json({ error: 'Project title and category are required.' });
      return;
    }
    const store = loadStore();
    const project: PortfolioProject = {
      id: generateId('prj'),
      title: body.title.trim(),
      clientName: body.clientName?.trim() || 'Confidential Client',
      serviceCategory: body.serviceCategory,
      year: body.year?.trim() || String(new Date().getFullYear()),
      outcomeMetric: body.outcomeMetric?.trim() || 'Delivered on Schedule',
      summary: body.summary?.trim() || '',
      techStack: Array.isArray(body.techStack) ? body.techStack : [],
      imageUrl: body.imageUrl || '/src/assets/images/service_frontend_dev_1796907159387.jpg',
      featured: body.featured ?? false,
    };
    store.projects.unshift(project);
    saveStore(store);
    res.status(201).json({ project });
  }
);

app.put(
  '/api/admin/projects/:id',
  requireAuth,
  requirePerm('manage_projects'),
  (req, res) => {
    const store = loadStore();
    const idx = store.projects.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    store.projects[idx] = { ...store.projects[idx], ...req.body };
    saveStore(store);
    res.json({ project: store.projects[idx] });
  }
);

app.delete(
  '/api/admin/projects/:id',
  requireAuth,
  requirePerm('manage_projects'),
  (req, res) => {
    const store = loadStore();
    store.projects = store.projects.filter((p) => p.id !== req.params.id);
    saveStore(store);
    res.json({ ok: true });
  }
);

// Inquiries Management
app.patch(
  '/api/admin/inquiries/:id',
  requireAuth,
  requirePerm('manage_content'),
  (req, res) => {
    const store = loadStore();
    const inquiry = store.inquiries.find((i) => i.id === req.params.id);
    if (!inquiry) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    const { status, budgetEgp } = req.body as Partial<ProjectInquiry>;
    if (status) inquiry.status = status;
    if (budgetEgp !== undefined) inquiry.budgetEgp = Math.max(0, Number(budgetEgp) || 0);
    inquiry.updatedAt = new Date().toISOString();
    saveStore(store);
    res.json({ inquiry });
  }
);

// RBAC Users & Admins Management
app.get('/api/admin/users', requireAuth, (req, res) => {
  const user = getReqUser(req);
  if (!hasPermission(user, 'manage_users') && !hasPermission(user, 'manage_admins')) {
    res.status(403).json({ error: 'Insufficient permissions.' });
    return;
  }
  const store = loadStore();
  res.json({ users: store.users });
});

app.post(
  '/api/admin/users',
  requireAuth,
  requirePerm('manage_users'),
  (req, res) => {
    const actor = getReqUser(req);
    const { name, email, role, provider, permissions } = req.body as {
      name?: string;
      email?: string;
      role?: UserRole;
      provider?: AuthProviderType;
      permissions?: PermissionKey[];
    };

    if (!email?.trim() || !name?.trim()) {
      res.status(400).json({ error: 'Name and email are required.' });
      return;
    }
    const targetRole: UserRole = role || 'client';
    if ((targetRole === 'super_admin' || targetRole === 'admin') && !hasPermission(actor, 'manage_admins')) {
      res.status(403).json({ error: 'Only Super Admins can create Admin accounts.' });
      return;
    }

    const store = loadStore();
    const normalized = email.trim().toLowerCase();
    if (store.users.some((u) => u.email.toLowerCase() === normalized)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const now = new Date().toISOString();
    const newUser: UserAccount = {
      id: generateId('usr'),
      name: name.trim(),
      email: normalized,
      provider: provider || 'google',
      role: targetRole,
      permissions:
        Array.isArray(permissions) && permissions.length > 0
          ? permissions
          : [...ROLE_DEFAULT_PERMISSIONS[targetRole]],
      status: 'active',
      createdAt: now,
      lastLoginAt: now,
    };
    store.users.unshift(newUser);
    saveStore(store);
    res.status(201).json({ user: newUser });
  }
);

app.patch('/api/admin/users/:id', requireAuth, (req, res) => {
  const actor = getReqUser(req);
  if (!hasPermission(actor, 'manage_users') && !hasPermission(actor, 'manage_admins')) {
    res.status(403).json({ error: 'Insufficient permissions.' });
    return;
  }

  const store = loadStore();
  const target = store.users.find((u) => u.id === req.params.id);
  if (!target) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  if (target.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase() && req.body.status === 'suspended') {
    res.status(400).json({ error: 'The primary Super Admin account cannot be suspended.' });
    return;
  }

  const { role, permissions, status, name } = req.body as {
    role?: UserRole;
    permissions?: PermissionKey[];
    status?: 'active' | 'suspended';
    name?: string;
  };

  if (role && role !== target.role) {
    if (!hasPermission(actor, 'manage_admins') && (role === 'admin' || role === 'super_admin' || target.role === 'admin' || target.role === 'super_admin')) {
      res.status(403).json({ error: 'manage_admins permission required to modify admin roles.' });
      return;
    }
    if (target.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase() && role !== 'super_admin') {
      res.status(400).json({ error: 'Primary Super Admin role cannot be downgraded.' });
      return;
    }
    target.role = role;
    if (!permissions) {
      target.permissions = [...ROLE_DEFAULT_PERMISSIONS[role]];
    }
  }

  if (Array.isArray(permissions)) {
    target.permissions =
      target.role === 'super_admin'
        ? [...ALL_PERMISSIONS]
        : permissions.filter((p) => ALL_PERMISSIONS.includes(p));
  }

  if (status) {
    target.status = status;
  }

  if (name?.trim()) {
    target.name = name.trim();
  }

  saveStore(store);
  res.json({ user: target });
});

app.delete(
  '/api/admin/users/:id',
  requireAuth,
  requirePerm('manage_users'),
  (req, res) => {
    const actor = getReqUser(req);
    const store = loadStore();
    const target = store.users.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (target.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase() || target.id === actor.id) {
      res.status(400).json({ error: 'Cannot delete the active or primary Super Admin account.' });
      return;
    }
    if ((target.role === 'admin' || target.role === 'super_admin') && !hasPermission(actor, 'manage_admins')) {
      res.status(403).json({ error: 'manage_admins permission required to remove admin accounts.' });
      return;
    }
    store.users = store.users.filter((u) => u.id !== target.id);
    saveStore(store);
    res.json({ ok: true });
  }
);

// Detailed Performance Reports
app.get(
  '/api/admin/reports',
  requireAuth,
  requirePerm('view_reports'),
  (_req, res) => {
    const store = loadStore();
    res.json(computePerformanceReport(store));
  }
);

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(process.cwd(), 'dist');

  if (!isProd || !fs.existsSync(distPath)) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TechVibe full-stack server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
