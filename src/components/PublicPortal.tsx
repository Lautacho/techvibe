import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Shield,
  X,
  ChevronDown,
} from 'lucide-react';
import { TechVibeLogo } from './TechVibeLogo';
import { apiFetch, formatEgp, userCanAccessAdmin } from '../lib/api';
import type {
  CompanyProfile,
  PortfolioProject,
  ProjectInquiry,
  ServiceItem,
  SocialLink,
  UserAccount,
} from '../types';

interface PublicPortalProps {
  user: UserAccount;
  company: CompanyProfile;
  socials: SocialLink[];
  services: ServiceItem[];
  projects: PortfolioProject[];
  onOpenAdmin: () => void;
  onSignOut: () => void;
  onInquiryCreated: (inquiry: ProjectInquiry) => void;
  onOpenSupport: (tab: 'ai' | 'human' | 'notifications') => void;
}

function ImageWithFallback({
  src,
  alt,
  className = '',
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`bg-gradient-to-br from-zinc-900 via-zinc-900 to-amber-950/30 flex items-center justify-center p-6 text-center ${className}`}
      >
        <span className="text-xs font-medium text-zinc-400">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

function SocialGlyph({ platform }: { platform: SocialLink['platform'] }) {
  if (platform === 'whatsapp') {
    return <MessageCircle className="w-4 h-4 text-emerald-400 shrink-0" />;
  }
  return <ExternalLink className="w-4 h-4 text-amber-400 shrink-0" />;
}

export function PublicPortal({
  user,
  company,
  socials,
  services,
  projects,
  onOpenAdmin,
  onSignOut,
  onInquiryCreated,
  onOpenSupport,
}: PublicPortalProps) {
  const [serviceGroup, setServiceGroup] = useState<'all' | 'engineering' | 'ai' | 'design'>('all');
  const [projectCategory, setProjectCategory] = useState<string>('All');
  const [selectedProject, setSelectedProject] = useState<PortfolioProject | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  // Quote Form State
  const [selectedServiceId, setSelectedServiceId] = useState<string>(services[0]?.id || '');
  const [clientPhone, setClientPhone] = useState<string>('');
  const [budgetEgp, setBudgetEgp] = useState<string>(
    services[0] ? String(services[0].startingPriceEgp) : ''
  );
  const [message, setMessage] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const canAdmin = userCanAccessAdmin(user);
  const activeServices = services.filter((s) => s.active).sort((a, b) => a.order - b.order);
  const activeSocials = socials.filter((s) => s.active);

  const filteredServices = activeServices.filter((s) => {
    if (serviceGroup === 'all') return true;
    if (serviceGroup === 'engineering') {
      return (
        s.category === 'Front-End Development' || s.category === 'Back-End Development'
      );
    }
    if (serviceGroup === 'ai') return s.category === 'AI Solutions';
    return (
      s.category === 'UX/UI Design' ||
      s.category === 'Graphic Design' ||
      s.category === 'Digital Marketing'
    );
  });

  const projectCategories = [
    'All',
    ...Array.from(new Set(projects.map((p) => p.serviceCategory))),
  ];

  const filteredProjects =
    projectCategory === 'All'
      ? projects
      : projects.filter((p) => p.serviceCategory === projectCategory);

  const jumpToQuoteForService = (srv: ServiceItem) => {
    setSelectedServiceId(srv.id);
    setBudgetEgp(String(srv.startingPriceEgp));
    setSubmitSuccess(null);
    const el = document.getElementById('contact');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(null);
    setSubmitting(true);
    try {
      const targetId = selectedServiceId || activeServices[0]?.id;
      const res = await apiFetch<{ inquiry: ProjectInquiry }>('/api/inquiries', {
        method: 'POST',
        body: JSON.stringify({
          serviceId: targetId,
          clientPhone: clientPhone.trim() || company.phone,
          budgetEgp: Number(budgetEgp) || undefined,
          message: message.trim(),
        }),
      });
      onInquiryCreated(res.inquiry);
      setSubmitSuccess(
        `Quote request received for ${res.inquiry.serviceTitle}. Our Alexandria team has been notified.`
      );
      setMessage('');
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to submit request. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100">
      {/* Top Bar Contract: Zone 1 Brand — Zone 2 4-5 Single-Line Nav Links — Zone 3 1 Primary Action */}
      <header className="sticky top-0 z-30 bg-[#09090B]/90 backdrop-blur-md border-b border-zinc-800/80">
        <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a href="#top" className="whitespace-nowrap shrink-0">
            <TechVibeLogo size="md" />
          </a>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-400"
          >
            <a
              href="#services"
              className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              Services
            </a>
            <a
              href="#portfolio"
              className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              Portfolio
            </a>
            <a
              href="#about"
              className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              About
            </a>
            <a
              href="#contact"
              className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              Contact
            </a>
            {canAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="text-amber-400 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 font-semibold"
              >
                Admin Console
              </button>
            )}
          </nav>

          <div className="flex items-center gap-3 shrink-0 relative">
            <button
              type="button"
              onClick={() => setAccountMenuOpen((prev) => !prev)}
              className="hidden md:inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#141418] hover:bg-zinc-800 border border-zinc-800 text-xs font-medium text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              <span className="max-w-[130px] truncate">{user.name}</span>
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            </button>

            {accountMenuOpen && (
              <div
                onMouseLeave={() => setAccountMenuOpen(false)}
                className="hidden md:block absolute right-0 top-12 w-60 rounded-xl bg-[#141418] border border-zinc-800 shadow-xl py-2 z-40"
              >
                <div className="px-4 py-2 border-b border-zinc-800/80">
                  <p className="text-xs font-semibold text-zinc-100 truncate">{user.name}</p>
                  <p className="text-[11px] text-zinc-400 truncate">{user.email}</p>
                  <p className="text-[11px] text-amber-400 mt-0.5 capitalize">
                    Role: {user.role.replace('_', ' ')} · {user.provider}
                  </p>
                </div>
                {canAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onOpenAdmin();
                    }}
                    className="w-full px-4 py-2 text-left text-xs text-zinc-200 hover:bg-zinc-800 flex items-center gap-2"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5 text-amber-400" />
                    <span>Open Admin Console</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    onOpenSupport('human');
                  }}
                  className="w-full px-4 py-2 text-left text-xs text-zinc-200 hover:bg-zinc-800 flex items-center gap-2"
                >
                  <Shield className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Support & Notifications</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    onSignOut();
                  }}
                  className="w-full px-4 py-2 text-left text-xs text-red-300 hover:bg-zinc-800 flex items-center gap-2 border-t border-zinc-800/80 mt-1 pt-2"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 rounded-lg bg-[#141418] border border-zinc-800 text-zinc-200"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-zinc-800 bg-[#0E0E12] px-6 py-4 space-y-3">
            <div className="flex flex-col gap-2.5 text-sm text-zinc-300">
              <a
                href="#services"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-amber-400"
              >
                Services
              </a>
              <a
                href="#portfolio"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-amber-400"
              >
                Portfolio
              </a>
              <a
                href="#about"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-amber-400"
              >
                About
              </a>
              <a
                href="#contact"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-amber-400"
              >
                Contact
              </a>
              {canAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenAdmin();
                  }}
                  className="py-1.5 text-left font-semibold text-amber-400"
                >
                  Admin Console
                </button>
              )}
            </div>
            <div className="pt-3 border-t border-zinc-800 flex items-center justify-between">
              <div className="min-w-0">
                <p className="text-xs font-medium text-zinc-100 truncate">{user.name}</p>
                <p className="text-[11px] text-zinc-400 truncate">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                className="px-3 py-1.5 rounded-lg bg-zinc-800 text-xs text-red-300 shrink-0"
              >
                Sign Out
              </button>
            </div>
          </div>
        )}
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="max-w-[1280px] mx-auto px-6 pt-12 pb-14 lg:pt-20 lg:pb-16">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between space-y-8">
              <div className="space-y-5">
                <p className="text-xs font-medium tracking-wide text-amber-400">
                  {company.location} · {company.workingHours}
                </p>
                <h1 className="font-display text-[clamp(2.25rem,4vw,3.75rem)] font-bold tracking-tight text-zinc-100 leading-[1.08] [text-wrap:balance]">
                  {company.heroTitle}
                </h1>
                <p className="text-zinc-400 text-base sm:text-lg leading-relaxed max-w-2xl">
                  {company.heroSubtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <a
                  href="#contact"
                  className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <span>Request Project Quote</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href="#services"
                  className="px-5 py-3 rounded-xl bg-[#141418] hover:bg-zinc-800 border border-zinc-800 text-zinc-200 font-medium text-sm transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Services & EGP Pricing
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative h-full min-h-[280px] lg:min-h-[380px] rounded-2xl overflow-hidden border border-zinc-800 bg-[#111114]">
                <ImageWithFallback
                  src="/src/assets/images/service_ai_solutions_1796907159313.jpg"
                  alt="TechVibe engineering and applied AI systems studio"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#09090B]/95 via-[#09090B]/30 to-transparent flex flex-col justify-end p-6">
                  <p className="text-xs font-medium text-amber-400">
                    6 Core Disciplines · Transparent EGP Scope
                  </p>
                  <p className="font-display text-lg font-semibold text-zinc-100 mt-1">
                    Full-stack engineering, AI automation, design & digital growth under one studio roof.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Studio Facts Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-10 pt-8 border-t border-zinc-800/80">
            <div className="space-y-1">
              <p className="text-xs text-zinc-400">Headquarters</p>
              <p className="text-sm font-semibold text-zinc-100">{company.location}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-zinc-400">Studio Operations</p>
              <p className="text-sm font-semibold text-zinc-100 font-mono">{company.workingHours}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-zinc-400">Human Support Window</p>
              <p className="text-sm font-semibold text-zinc-100 font-mono">{company.humanSupportHours}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-zinc-400">Direct Contact</p>
              <p className="text-sm font-semibold text-zinc-100 font-mono">{company.phone}</p>
            </div>
          </div>
        </section>

        {/* 01. Services & EGP Pricing */}
        <section id="services" className="max-w-[1280px] mx-auto px-6 py-16 border-t border-zinc-800/80">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="space-y-2 max-w-2xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-100">
                01. Services & EGP Pricing
              </h2>
              <p className="text-sm sm:text-base text-zinc-400">
                Dedicated engineering, AI, creative, and performance marketing engagements priced clearly in Egyptian Pounds (EGP).
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#141418] border border-zinc-800 rounded-xl overflow-x-auto shrink-0">
              {[
                { key: 'all', label: 'All Services' },
                { key: 'engineering', label: 'Engineering' },
                { key: 'ai', label: 'AI Solutions' },
                { key: 'design', label: 'Design & Growth' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() =>
                    setServiceGroup(tab.key as 'all' | 'engineering' | 'ai' | 'design')
                  }
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    serviceGroup === tab.key
                      ? 'bg-zinc-800 text-amber-400'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredServices.map((srv) => (
              <article
                key={srv.id}
                className="bg-[#111114] border border-zinc-800/90 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-zinc-700 transition-colors"
              >
                <div>
                  <div className="aspect-[4/3] w-full overflow-hidden bg-zinc-900 relative">
                    <ImageWithFallback
                      src={srv.imageUrl}
                      alt={srv.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6 space-y-4">
                    <div className="space-y-1.5">
                      <p className="text-xs text-zinc-400">
                        0{srv.order}. {srv.category} · {srv.deliveryTimeline}
                      </p>
                      <h3 className="font-display text-xl font-bold text-zinc-100">
                        {srv.title}
                      </h3>
                      <p className="text-sm text-zinc-400 leading-relaxed">
                        {srv.shortSummary}
                      </p>
                    </div>

                    <ul className="space-y-1.5 pt-2 border-t border-zinc-800/70">
                      {srv.deliverables.slice(0, 4).map((item, idx) => (
                        <li
                          key={idx}
                          className="text-xs text-zinc-300 flex items-start gap-2"
                        >
                          <Check className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="px-6 py-4 bg-[#0D0D10] border-t border-zinc-800/80 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] text-zinc-400">Starting at · {srv.billingUnit}</p>
                    <p className="font-mono text-base font-semibold text-amber-400 tabular-nums">
                      {formatEgp(srv.startingPriceEgp)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => jumpToQuoteForService(srv)}
                    className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-amber-500 hover:text-zinc-950 text-zinc-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    Request Quote
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 02. Portfolio / Delivered Projects */}
        <section id="portfolio" className="max-w-[1280px] mx-auto px-6 py-16 border-t border-zinc-800/80">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="space-y-2 max-w-2xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-100">
                02. Delivered Projects & Case Studies
              </h2>
              <p className="text-sm sm:text-base text-zinc-400">
                Representative client deliveries spanning Front-End, Back-End, Applied AI, UX/UI, Graphic Identity, and Digital Marketing.
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#141418] border border-zinc-800 rounded-xl overflow-x-auto">
              {projectCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setProjectCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    projectCategory === cat
                      ? 'bg-zinc-800 text-amber-400'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjects.map((proj) => (
              <article
                key={proj.id}
                onClick={() => setSelectedProject(proj)}
                className="group cursor-pointer bg-[#111114] border border-zinc-800/90 hover:border-zinc-700 rounded-2xl overflow-hidden flex flex-col justify-between transition-colors"
              >
                <div>
                  <div className="aspect-[4/3] w-full overflow-hidden bg-zinc-900">
                    <ImageWithFallback
                      src={proj.imageUrl}
                      alt={proj.title}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                    />
                  </div>
                  <div className="p-6 space-y-3">
                    <p className="text-xs text-zinc-400">
                      {proj.serviceCategory} · {proj.clientName} · {proj.year}
                    </p>
                    <h3 className="font-display text-lg font-bold text-zinc-100 group-hover:text-amber-400 transition-colors">
                      {proj.title}
                    </h3>
                    <p className="text-sm text-zinc-400 leading-relaxed">
                      {proj.summary}
                    </p>
                  </div>
                </div>

                <div className="px-6 py-4 border-t border-zinc-800/70 space-y-2">
                  <p className="text-xs font-mono font-medium text-amber-400">
                    {proj.outcomeMetric}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {proj.techStack.join(' · ')}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 03. About TechVibe */}
        <section id="about" className="max-w-[1280px] mx-auto px-6 py-16 border-t border-zinc-800/80">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <p className="text-xs font-medium text-amber-400">03. About TechVibe</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-100 [text-wrap:balance]">
                {company.aboutHeading}
              </h2>
              <p className="text-zinc-300 text-base leading-relaxed">
                {company.aboutBody}
              </p>
              <p className="text-zinc-400 text-sm leading-relaxed">
                {company.missionStatement}
              </p>
            </div>

            <div className="lg:col-span-5 bg-[#111114] border border-zinc-800 rounded-2xl p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
                <TechVibeLogo size="md" />
                <span className="text-xs font-mono text-zinc-400">Est. Alexandria</span>
              </div>
              <dl className="space-y-4 text-sm">
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-zinc-400">Location</dt>
                  <dd className="text-zinc-100 font-medium text-right">{company.location}</dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-zinc-400">Working Schedule</dt>
                  <dd className="text-zinc-100 font-medium text-right">{company.workingHours}</dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-zinc-400">Human Support</dt>
                  <dd className="text-zinc-100 font-medium text-right">{company.humanSupportHours}</dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-zinc-400">Billing Currency</dt>
                  <dd className="text-amber-400 font-mono font-semibold text-right">
                    Egyptian Pound ({company.currency})
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        {/* 04. Contact, Social Media Integration & Project Quote Form */}
        <section id="contact" className="max-w-[1280px] mx-auto px-6 py-16 border-t border-zinc-800/80">
          <div className="grid lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5 space-y-8">
              <div className="space-y-2">
                <p className="text-xs font-medium text-amber-400">04. Connect With Us</p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-100">
                  Start Your Next Digital Project
                </h2>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Reach our team directly in Abu Qir, Alexandria, message us on our official social channels, or request an itemized EGP project quote.
                </p>
              </div>

              <div className="space-y-4 text-sm">
                <a
                  href={`tel:${company.phone}`}
                  className="flex items-center gap-3 text-zinc-200 hover:text-amber-400 transition-colors"
                >
                  <Phone className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="font-mono">{company.phone}</span>
                </a>
                <a
                  href={`mailto:${company.email}`}
                  className="flex items-center gap-3 text-zinc-200 hover:text-amber-400 transition-colors"
                >
                  <Mail className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>{company.email}</span>
                </a>
                <div className="flex items-center gap-3 text-zinc-300">
                  <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>{company.location}</span>
                </div>
                <div className="flex items-center gap-3 text-zinc-300">
                  <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>{company.workingHours} · Support {company.humanSupportHours}</span>
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-zinc-800">
                <p className="text-xs font-medium text-zinc-400">Official Social Channels</p>
                {activeSocials.length === 0 ? (
                  <p className="text-xs text-zinc-500">
                    No active social channels configured. Admins can add channels in the Admin Console.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-3">
                    {activeSocials.map((soc) => (
                      <a
                        key={soc.id}
                        href={soc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2.5 rounded-xl bg-[#111114] hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-100 inline-flex items-center gap-2 transition-colors"
                      >
                        <SocialGlyph platform={soc.platform} />
                        <span>{soc.label}</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7">
              <form
                onSubmit={handleInquirySubmit}
                className="bg-[#111114] border border-zinc-800 rounded-2xl p-6 sm:p-8 space-y-5"
              >
                <div className="flex items-center justify-between gap-4 border-b border-zinc-800 pb-4">
                  <h3 className="font-display text-lg font-bold text-zinc-100">
                    Request a Project Quote
                  </h3>
                  <span className="text-xs text-zinc-400">Signed in as {user.email}</span>
                </div>

                {submitSuccess && (
                  <div className="p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-700/60 text-emerald-200 text-sm">
                    {submitSuccess}
                  </div>
                )}
                {submitError && (
                  <div className="p-3.5 rounded-xl bg-red-950/60 border border-red-800/70 text-red-200 text-sm">
                    {submitError}
                  </div>
                )}

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="quote-service"
                      className="block text-xs font-medium text-zinc-300"
                    >
                      Select Service
                    </label>
                    <select
                      id="quote-service"
                      value={selectedServiceId}
                      onChange={(e) => {
                        setSelectedServiceId(e.target.value);
                        const match = activeServices.find((s) => s.id === e.target.value);
                        if (match) setBudgetEgp(String(match.startingPriceEgp));
                      }}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-700 text-sm text-zinc-100 focus:outline-none focus:border-amber-400"
                    >
                      {activeServices.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title} ({formatEgp(s.startingPriceEgp)})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="quote-budget"
                      className="block text-xs font-medium text-zinc-300"
                    >
                      Estimated Budget (EGP)
                    </label>
                    <input
                      id="quote-budget"
                      type="number"
                      min={1000}
                      step={500}
                      value={budgetEgp}
                      onChange={(e) => setBudgetEgp(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-700 text-sm font-mono text-zinc-100 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="quote-phone"
                    className="block text-xs font-medium text-zinc-300"
                  >
                    Phone / WhatsApp Number
                  </label>
                  <input
                    id="quote-phone"
                    type="tel"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="+2010..."
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-700 text-sm font-mono text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="quote-brief"
                    className="block text-xs font-medium text-zinc-300"
                  >
                    Project Scope & Timeline
                  </label>
                  <textarea
                    id="quote-brief"
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share your goals, target launch window, and key features..."
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-700 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-zinc-950 font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2"
                >
                  <span>{submitting ? 'Sending Request...' : 'Submit Quote Request'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-zinc-800/80 bg-[#070709]">
        <div className="max-w-[1280px] mx-auto px-6 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <TechVibeLogo size="sm" />
            <p className="text-xs text-zinc-500">
              {company.location} · {company.phone} · {company.email}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-zinc-400">
            <a href="#services" className="hover:text-zinc-200">
              Services
            </a>
            <a href="#portfolio" className="hover:text-zinc-200">
              Portfolio
            </a>
            <a href="#about" className="hover:text-zinc-200">
              About
            </a>
            <a href="#contact" className="hover:text-zinc-200">
              Contact
            </a>
            <span>© {new Date().getFullYear()} {company.name}</span>
          </div>
        </div>
      </footer>

      {/* Project Detail Modal */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedProject(null)}
        >
          <div
            className="w-full max-w-2xl bg-[#111114] border border-zinc-800 rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="aspect-[16/9] w-full bg-zinc-900 relative">
              <ImageWithFallback
                src={selectedProject.imageUrl}
                alt={selectedProject.title}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                aria-label="Close project preview"
                className="absolute top-3 right-3 p-2 rounded-lg bg-black/70 text-zinc-100 hover:bg-black"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 sm:p-8 space-y-4">
              <p className="text-xs text-zinc-400">
                {selectedProject.serviceCategory} · {selectedProject.clientName} · {selectedProject.year}
              </p>
              <h3 className="font-display text-2xl font-bold text-zinc-100">
                {selectedProject.title}
              </h3>
              <p className="text-sm font-mono text-amber-400">
                Outcome: {selectedProject.outcomeMetric}
              </p>
              <p className="text-sm text-zinc-300 leading-relaxed">
                {selectedProject.summary}
              </p>
              <p className="text-xs text-zinc-400 pt-2 border-t border-zinc-800">
                Stack: {selectedProject.techStack.join(' · ')}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
