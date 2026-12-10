import React, { useState } from 'react';
import { ArrowRight, Lock, ShieldCheck, Globe, Clock, MapPin, AlertCircle } from 'lucide-react';
import { TechVibeLogo } from './TechVibeLogo';
import { apiFetch, setStoredToken } from '../lib/api';
import type { AuthProviderType, UserAccount } from '../types';

interface LoginGateProps {
  companyInfo: {
    companyName: string;
    tagline: string;
    location: string;
    workingHours: string;
    humanSupportHours: string;
  };
  onAuthenticated: (user: UserAccount) => void;
}

const PROVIDER_META: Record<
  AuthProviderType,
  { label: string; hint: string; iconBg: string }
> = {
  google: {
    label: 'Continue with Google',
    hint: 'Recommended for Super Admin & Workspace accounts',
    iconBg: 'bg-white text-zinc-950',
  },
  facebook: {
    label: 'Continue with Facebook',
    hint: 'Sign in with your Facebook profile email',
    iconBg: 'bg-[#1877F2] text-white',
  },
  github: {
    label: 'Continue with GitHub',
    hint: 'Sign in with your developer GitHub account',
    iconBg: 'bg-zinc-800 text-zinc-100',
  },
};

function ProviderGlyph({ provider }: { provider: AuthProviderType }) {
  if (provider === 'google') {
    return (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97Z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
        />
        <path
          fill="#FBBC05"
          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
        />
        <path
          fill="#EA4335"
          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
        />
      </svg>
    );
  }
  if (provider === 'facebook') {
    return (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073Z" />
      </svg>
    );
  }
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12Z"
      />
    </svg>
  );
}

export function LoginGate({ companyInfo, onAuthenticated }: LoginGateProps) {
  const [selectedProvider, setSelectedProvider] = useState<AuthProviderType | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleOpenProvider = (provider: AuthProviderType) => {
    setError(null);
    setSelectedProvider(provider);
    if (provider === 'google' && !email) {
      setName('Seif El-Torky');
      setEmail('seifeltorky123@gmail.com');
    } else if (provider !== 'google' && email === 'seifeltorky123@gmail.com') {
      setName('');
      setEmail('');
    }
  };

  const submitSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProvider) return;
    setError(null);
    setLoading(true);
    try {
      const result = await apiFetch<{ user: UserAccount; token: string }>('/api/auth/session', {
        method: 'POST',
        body: JSON.stringify({
          provider: selectedProvider,
          name: name.trim(),
          email: email.trim(),
        }),
      });
      setStoredToken(result.token);
      onAuthenticated(result.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const quickLoginAs = async (
    provider: AuthProviderType,
    presetName: string,
    presetEmail: string
  ) => {
    setError(null);
    setLoading(true);
    try {
      const result = await apiFetch<{ user: UserAccount; token: string }>('/api/auth/session', {
        method: 'POST',
        body: JSON.stringify({
          provider,
          name: presetName,
          email: presetEmail,
        }),
      });
      setStoredToken(result.token);
      onAuthenticated(result.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex flex-col justify-between">
      <div className="w-full max-w-[1280px] mx-auto px-6 py-6 flex items-center justify-between border-b border-zinc-800/80">
        <TechVibeLogo size="md" />
        <div className="flex items-center gap-2 text-xs text-zinc-400">
          <Lock className="w-3.5 h-3.5 text-amber-400" />
          <span>Authorized Portal Access</span>
        </div>
      </div>

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-6 py-10 lg:py-16 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left Studio Overview */}
        <section className="lg:col-span-7 space-y-8">
          <div className="space-y-4">
            <p className="text-xs font-medium tracking-wide text-amber-400">
              TechVibe Client & Studio Workspace
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-zinc-100 leading-[1.12] [text-wrap:balance]">
              {companyInfo.tagline}
            </h1>
            <p className="text-zinc-400 text-base sm:text-lg max-w-2xl leading-relaxed">
              Sign in to explore TechVibe services with transparent EGP pricing, browse delivered case studies across 6 disciplines, request project quotes, or connect with our AI and human support team.
            </p>
          </div>

          <div className="grid sm:grid-cols-3 gap-4 pt-2">
            <div className="bg-[#111114] border border-zinc-800/90 rounded-xl p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Headquarters</span>
              </div>
              <p className="text-sm font-medium text-zinc-100">{companyInfo.location}</p>
            </div>

            <div className="bg-[#111114] border border-zinc-800/90 rounded-xl p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Studio Operations</span>
              </div>
              <p className="text-sm font-medium text-zinc-100">24 Hours Daily</p>
            </div>

            <div className="bg-[#111114] border border-zinc-800/90 rounded-xl p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <Globe className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Human Support</span>
              </div>
              <p className="text-sm font-medium text-zinc-100">8:00 AM – 12:00 AM EET</p>
            </div>
          </div>

          <div className="border-t border-zinc-800/80 pt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-zinc-400">
            <span>Front-End & Back-End Engineering</span>
            <span aria-hidden="true">·</span>
            <span>Applied AI Systems</span>
            <span aria-hidden="true">·</span>
            <span>UX/UI & Graphic Design</span>
            <span aria-hidden="true">·</span>
            <span>Digital Marketing</span>
          </div>
        </section>

        {/* Right Sign-In Gate Card */}
        <section className="lg:col-span-5">
          <div className="bg-[#111114] border border-zinc-800 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-zinc-100">
                Sign in to continue
              </h2>
              <p className="text-sm text-zinc-400">
                Authentication is required before browsing the TechVibe platform.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-950/50 border border-red-800/70 text-red-200 text-sm"
              >
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {!selectedProvider ? (
              <div className="space-y-3">
                {(['google', 'facebook', 'github'] as AuthProviderType[]).map((provider) => {
                  const meta = PROVIDER_META[provider];
                  return (
                    <button
                      key={provider}
                      type="button"
                      onClick={() => handleOpenProvider(provider)}
                      disabled={loading}
                      className="w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl bg-[#18181C] hover:bg-zinc-800/90 border border-zinc-700/80 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${meta.iconBg}`}
                        >
                          <ProviderGlyph provider={provider} />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-zinc-100 truncate">
                            {meta.label}
                          </span>
                          <span className="block text-xs text-zinc-400 truncate">
                            {meta.hint}
                          </span>
                        </span>
                      </span>
                      <ArrowRight className="w-4 h-4 text-zinc-400 shrink-0" />
                    </button>
                  );
                })}
              </div>
            ) : (
              <form onSubmit={submitSignIn} className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center ${PROVIDER_META[selectedProvider].iconBg}`}
                    >
                      <ProviderGlyph provider={selectedProvider} />
                    </span>
                    <span className="text-sm font-semibold text-zinc-100">
                      {PROVIDER_META[selectedProvider].label}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProvider(null);
                      setError(null);
                    }}
                    className="text-xs text-zinc-400 hover:text-zinc-200 underline underline-offset-4"
                  >
                    Change provider
                  </button>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="auth-name" className="block text-xs font-medium text-zinc-300">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-700 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="auth-email" className="block text-xs font-medium text-zinc-300">
                    Account Email
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-700 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-zinc-950 font-semibold text-sm transition-colors flex items-center justify-center gap-2"
                >
                  <span>{loading ? 'Verifying session...' : 'Enter TechVibe Workspace'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            <div className="pt-4 border-t border-zinc-800 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Quick Role Access</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    quickLoginAs('google', 'Seif El-Torky', 'seifeltorky123@gmail.com')
                  }
                  className="px-3 py-2 rounded-lg bg-[#18181C] hover:bg-zinc-800 border border-zinc-800 text-xs font-medium text-zinc-200 transition-colors text-left truncate"
                >
                  Super Admin (Google)
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    quickLoginAs('github', 'Karim Mansour', 'karim.mansour@alexport.eg')
                  }
                  className="px-3 py-2 rounded-lg bg-[#18181C] hover:bg-zinc-800 border border-zinc-800 text-xs font-medium text-zinc-200 transition-colors text-left truncate"
                >
                  Client Demo (GitHub)
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="w-full max-w-[1280px] mx-auto px-6 py-5 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-500">
        <span>TechVibe Studio · Abu Qir, Alexandria, Egypt</span>
        <span>+201008719401 · it.techvibe@gmail.com</span>
      </footer>
    </div>
  );
}
