import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Headphones,
  Bell,
  X,
  Send,
  ArrowUpRight,
  CheckCheck,
  Clock,
  MessageSquarePlus,
  AlertCircle,
} from 'lucide-react';
import { apiFetch, userHasPermission } from '../lib/api';
import type {
  AppNotification,
  CompanyProfile,
  SupportTicket,
  UserAccount,
} from '../types';

interface SupportCenterProps {
  user: UserAccount;
  company: CompanyProfile;
  tickets: SupportTicket[];
  notifications: AppNotification[];
  isOpen: boolean;
  activeTab: 'ai' | 'human' | 'notifications';
  onOpenChange: (open: boolean) => void;
  onTabChange: (tab: 'ai' | 'human' | 'notifications') => void;
  onTicketsUpdated: (tickets: SupportTicket[]) => void;
  onNotificationsUpdated: (notifications: AppNotification[]) => void;
  onNavigateToAdmin?: (tab: string) => void;
}

interface AiChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

export function SupportCenter({
  user,
  company,
  tickets,
  notifications,
  isOpen,
  activeTab,
  onOpenChange,
  onTabChange,
  onTicketsUpdated,
  onNotificationsUpdated,
  onNavigateToAdmin,
}: SupportCenterProps) {
  const [aiMessages, setAiMessages] = useState<AiChatTurn[]>([
    {
      role: 'assistant',
      text: `Welcome to TechVibe, ${user.name}. Ask me about our 6 services, EGP pricing, previous projects, or operating hours in Abu Qir, Alexandria.`,
    },
  ]);
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [newSubject, setNewSubject] = useState('');
  const [newMessage, setNewMessage] = useState('');
  const [newPriority, setNewPriority] = useState<'normal' | 'high' | 'urgent'>('normal');
  const [replyText, setReplyText] = useState('');
  const [creatingTicket, setCreatingTicket] = useState(false);
  const [humanLoading, setHumanLoading] = useState(false);
  const [humanError, setHumanError] = useState<string | null>(null);

  const chatBottomRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.readBy.includes(user.id)).length;
  const activeTicket =
    tickets.find((t) => t.id === selectedTicketId) || tickets[0] || null;
  const isSupportStaff = userHasPermission(user, 'handle_support');

  useEffect(() => {
    if (isOpen) {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [aiMessages, activeTicket?.messages.length, isOpen, activeTab]);

  const sendAiMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim() || aiLoading) return;
    const nextTurn: AiChatTurn = { role: 'user', text: aiInput.trim() };
    const updated = [...aiMessages, nextTurn];
    setAiMessages(updated);
    setAiInput('');
    setAiError(null);
    setAiLoading(true);

    try {
      const data = await apiFetch<{ reply: string }>('/api/support/ai-chat', {
        method: 'POST',
        body: JSON.stringify({ messages: updated }),
      });
      setAiMessages((prev) => [...prev, { role: 'assistant', text: data.reply }]);
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : 'Unable to reach AI Support right now.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const escalateToHuman = () => {
    const lastUserMessage = [...aiMessages].reverse().find((m) => m.role === 'user')?.text;
    setNewSubject('Escalated from AI Assistant');
    setNewMessage(lastUserMessage || 'I would like to speak with a TechVibe specialist.');
    setCreatingTicket(true);
    onTabChange('human');
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubject.trim() || !newMessage.trim()) return;
    setHumanLoading(true);
    setHumanError(null);
    try {
      const res = await apiFetch<{ ticket: SupportTicket }>('/api/support/tickets', {
        method: 'POST',
        body: JSON.stringify({
          subject: newSubject.trim(),
          message: newMessage.trim(),
          priority: newPriority,
          channel: 'human',
        }),
      });
      onTicketsUpdated([res.ticket, ...tickets]);
      setSelectedTicketId(res.ticket.id);
      setCreatingTicket(false);
      setNewSubject('');
      setNewMessage('');
    } catch (err) {
      setHumanError(err instanceof Error ? err.message : 'Failed to create ticket.');
    } finally {
      setHumanLoading(false);
    }
  };

  const handleSendHumanReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim() || humanLoading) return;
    setHumanLoading(true);
    setHumanError(null);
    try {
      const res = await apiFetch<{ ticket: SupportTicket }>(
        `/api/support/tickets/${activeTicket.id}/messages`,
        {
          method: 'POST',
          body: JSON.stringify({ text: replyText.trim() }),
        }
      );
      onTicketsUpdated(tickets.map((t) => (t.id === res.ticket.id ? res.ticket : t)));
      setReplyText('');
    } catch (err) {
      setHumanError(err instanceof Error ? err.message : 'Failed to send reply.');
    } finally {
      setHumanLoading(false);
    }
  };

  const handleMarkTicketStatus = async (
    ticketId: string,
    status: SupportTicket['status']
  ) => {
    try {
      const res = await apiFetch<{ ticket: SupportTicket }>(
        `/api/support/tickets/${ticketId}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        }
      );
      onTicketsUpdated(tickets.map((t) => (t.id === res.ticket.id ? res.ticket : t)));
    } catch (err) {
      setHumanError(err instanceof Error ? err.message : 'Could not update status.');
    }
  };

  const markAllNotificationsRead = async () => {
    try {
      await apiFetch('/api/notifications/read-all', { method: 'PATCH' });
      onNotificationsUpdated(
        notifications.map((n) =>
          n.readBy.includes(user.id) ? n : { ...n, readBy: [...n.readBy, user.id] }
        )
      );
    } catch {
      // ignore
    }
  };

  return (
    <>
      {/* Compact Floating Support & Notifications Launcher */}
      {!isOpen && (
        <div className="fixed bottom-5 right-5 z-40 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onTabChange('notifications');
              onOpenChange(true);
            }}
            aria-label={`Notifications (${unreadCount} unread)`}
            className="relative h-11 px-3.5 rounded-xl bg-[#141418] hover:bg-zinc-800 border border-zinc-700/90 text-zinc-100 shadow-lg flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <Bell className="w-4 h-4 text-zinc-300" />
            {unreadCount > 0 && (
              <span className="font-mono text-xs font-semibold text-amber-400 tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              onTabChange('ai');
              onOpenChange(true);
            }}
            className="h-11 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm shadow-lg flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            <Headphones className="w-4 h-4 shrink-0" />
            <span>AI & Human Support</span>
          </button>
        </div>
      )}

      {/* Slide-Over Support & Notifications Drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[2px]">
          <div
            className="w-full max-w-md bg-[#0E0E12] border-l border-zinc-800 h-full flex flex-col"
            role="dialog"
            aria-label="TechVibe Support and Notifications"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-bold text-zinc-100">
                  TechVibe Support Desk
                </h2>
                <p className="text-xs text-zinc-400 flex items-center gap-1.5 mt-0.5">
                  <Clock className="w-3 h-3 text-amber-400 shrink-0" />
                  <span>Human agents: {company.humanSupportHours}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label="Close support drawer"
                className="p-2 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Segmented Mode Tabs */}
            <div className="px-5 pt-3 pb-2 border-b border-zinc-800/80">
              <div className="grid grid-cols-3 gap-1 p-1 bg-[#16161B] rounded-xl">
                <button
                  type="button"
                  onClick={() => onTabChange('ai')}
                  className={`py-2 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    activeTab === 'ai'
                      ? 'bg-zinc-800 text-amber-400'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Bot className="w-3.5 h-3.5 shrink-0" />
                  <span>AI Bot</span>
                </button>
                <button
                  type="button"
                  onClick={() => onTabChange('human')}
                  className={`py-2 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    activeTab === 'human'
                      ? 'bg-zinc-800 text-amber-400'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Headphones className="w-3.5 h-3.5 shrink-0" />
                  <span>Human</span>
                </button>
                <button
                  type="button"
                  onClick={() => onTabChange('notifications')}
                  className={`py-2 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    activeTab === 'notifications'
                      ? 'bg-zinc-800 text-amber-400'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Bell className="w-3.5 h-3.5 shrink-0" />
                  <span>Alerts ({unreadCount})</span>
                </button>
              </div>
            </div>

            {/* Tab 1: AI Bot */}
            {activeTab === 'ai' && (
              <div className="flex-1 flex flex-col min-h-0">
                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
                  {aiMessages.map((msg, i) => (
                    <div
                      key={i}
                      className={`flex flex-col ${
                        msg.role === 'user' ? 'items-end' : 'items-start'
                      }`}
                    >
                      <span className="text-[11px] text-zinc-500 mb-1">
                        {msg.role === 'user' ? user.name : 'TechVibe AI Assistant'}
                      </span>
                      <div
                        className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                          msg.role === 'user'
                            ? 'bg-amber-500 text-zinc-950 font-medium'
                            : 'bg-[#17171C] border border-zinc-800 text-zinc-200'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  ))}
                  {aiLoading && (
                    <div className="text-xs text-zinc-400 py-1">
                      TechVibe AI Assistant is drafting a response...
                    </div>
                  )}
                  {aiError && (
                    <div className="p-3 rounded-xl bg-red-950/50 border border-red-800/70 text-xs text-red-200 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                      <span>{aiError}</span>
                    </div>
                  )}
                  <div ref={chatBottomRef} />
                </div>

                <div className="p-4 border-t border-zinc-800 space-y-2.5 bg-[#0B0B0F]">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-500">Need an account specialist?</span>
                    <button
                      type="button"
                      onClick={escalateToHuman}
                      className="text-amber-400 hover:text-amber-300 font-medium inline-flex items-center gap-1"
                    >
                      <span>Switch to Human Support</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <form onSubmit={sendAiMessage} className="flex gap-2">
                    <input
                      type="text"
                      value={aiInput}
                      onChange={(e) => setAiInput(e.target.value)}
                      placeholder="Ask about services, EGP pricing, or timelines..."
                      className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#16161B] border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
                    />
                    <button
                      type="submit"
                      disabled={aiLoading || !aiInput.trim()}
                      aria-label="Send message to AI"
                      className="px-3.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-zinc-950 transition-colors"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* Tab 2: Human Support */}
            {activeTab === 'human' && (
              <div className="flex-1 flex flex-col min-h-0">
                <div className="px-5 py-3 border-b border-zinc-800/80 flex items-center justify-between gap-2 bg-[#121217]">
                  <span className="text-xs text-zinc-400">
                    {tickets.length} {tickets.length === 1 ? 'conversation' : 'conversations'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCreatingTicket(!creatingTicket)}
                    className="text-xs font-semibold text-amber-400 hover:text-amber-300 inline-flex items-center gap-1.5"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5" />
                    <span>{creatingTicket ? 'Back to Thread' : 'New Support Ticket'}</span>
                  </button>
                </div>

                {humanError && (
                  <div className="mx-5 mt-3 p-3 rounded-xl bg-red-950/50 border border-red-800/70 text-xs text-red-200">
                    {humanError}
                  </div>
                )}

                {creatingTicket ? (
                  <form onSubmit={handleCreateTicket} className="p-5 space-y-4 overflow-y-auto">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-zinc-300">
                        Subject
                      </label>
                      <input
                        type="text"
                        required
                        value={newSubject}
                        onChange={(e) => setNewSubject(e.target.value)}
                        placeholder="Brief summary of your request"
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#16161B] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-amber-400"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-zinc-300">
                        Priority
                      </label>
                      <select
                        value={newPriority}
                        onChange={(e) =>
                          setNewPriority(e.target.value as 'normal' | 'high' | 'urgent')
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#16161B] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-amber-400"
                      >
                        <option value="normal">Normal</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-zinc-300">
                        Message
                      </label>
                      <textarea
                        required
                        rows={4}
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        placeholder="Describe how our team can help you..."
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#16161B] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-amber-400"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={humanLoading}
                      className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-zinc-950 font-semibold text-sm transition-colors"
                    >
                      {humanLoading ? 'Sending...' : 'Start Human Support Thread'}
                    </button>
                  </form>
                ) : activeTicket ? (
                  <>
                    {tickets.length > 1 && (
                      <div className="px-5 py-2 border-b border-zinc-800/80 flex gap-2 overflow-x-auto">
                        {tickets.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setSelectedTicketId(t.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs whitespace-nowrap shrink-0 border transition-colors ${
                              activeTicket.id === t.id
                                ? 'bg-zinc-800 border-amber-500/60 text-zinc-100 font-medium'
                                : 'bg-[#141418] border-zinc-800 text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            {t.subject.slice(0, 24)}
                            {t.subject.length > 24 ? '…' : ''}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="px-5 py-3 border-b border-zinc-800/80 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-zinc-100 truncate">
                          {activeTicket.subject}
                        </p>
                        <p className="text-xs text-zinc-400">
                          {activeTicket.status.replace('_', ' ')} · Priority: {activeTicket.priority}
                        </p>
                      </div>
                      {isSupportStaff && activeTicket.status !== 'resolved' && (
                        <button
                          type="button"
                          onClick={() => handleMarkTicketStatus(activeTicket.id, 'resolved')}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-700/60 text-emerald-300 text-xs font-medium shrink-0"
                        >
                          Resolve
                        </button>
                      )}
                    </div>

                    <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
                      {activeTicket.messages.map((msg) => {
                        const isMine = msg.senderId === user.id;
                        return (
                          <div
                            key={msg.id}
                            className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                          >
                            <span className="text-[11px] text-zinc-500 mb-1">
                              {msg.senderName} ({msg.senderRole === 'agent' ? 'Support' : 'Client'})
                            </span>
                            <div
                              className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                                isMine
                                  ? 'bg-amber-500 text-zinc-950 font-medium'
                                  : 'bg-[#17171C] border border-zinc-800 text-zinc-200'
                              }`}
                            >
                              {msg.text}
                            </div>
                          </div>
                        );
                      })}
                      <div ref={chatBottomRef} />
                    </div>

                    <form
                      onSubmit={handleSendHumanReply}
                      className="p-4 border-t border-zinc-800 bg-[#0B0B0F] flex gap-2"
                    >
                      <input
                        type="text"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Write a message to support..."
                        className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#16161B] border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
                      />
                      <button
                        type="submit"
                        disabled={humanLoading || !replyText.trim()}
                        aria-label="Send reply"
                        className="px-3.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-zinc-950 transition-colors"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="p-8 text-center space-y-4">
                    <p className="text-sm text-zinc-400">
                      No active human support conversations yet. Start a live thread with our Alexandria support team ({company.humanSupportHours}).
                    </p>
                    <button
                      type="button"
                      onClick={() => setCreatingTicket(true)}
                      className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm"
                    >
                      Open Support Ticket
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Tab 3: Instant Notifications */}
            {activeTab === 'notifications' && (
              <div className="flex-1 flex flex-col min-h-0">
                <div className="px-5 py-3 border-b border-zinc-800/80 flex items-center justify-between">
                  <span className="text-xs text-zinc-400">
                    Real-time alerts ({unreadCount} unread)
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-xs text-amber-400 hover:text-amber-300 inline-flex items-center gap-1"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      <span>Mark all read</span>
                    </button>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto divide-y divide-zinc-800/70">
                  {notifications.length === 0 ? (
                    <div className="p-8 text-center text-sm text-zinc-500">
                      You are all caught up. No notifications right now.
                    </div>
                  ) : (
                    notifications.map((n) => {
                      const isUnread = !n.readBy.includes(user.id);
                      return (
                        <div
                          key={n.id}
                          onClick={() => {
                            if (n.linkTab === 'support') {
                              onTabChange('human');
                            } else if (n.linkTab && onNavigateToAdmin) {
                              onNavigateToAdmin(n.linkTab);
                              onOpenChange(false);
                            }
                          }}
                          className={`px-5 py-4 cursor-pointer transition-colors hover:bg-zinc-900/70 ${
                            isUnread ? 'bg-amber-500/[0.04]' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-zinc-100">{n.title}</p>
                            <span className="text-[11px] font-mono text-zinc-500 shrink-0">
                              {new Date(n.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{n.body}</p>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
