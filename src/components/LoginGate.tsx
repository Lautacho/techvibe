import React, { useState } from 'react';
import {
  AlertCircle,
  Clock,
  Globe,
  Lock,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { TechVibeLogo } from './TechVibeLogo';
import { apiFetch, setStoredToken } from '../lib/api';
import { signInStrictWithProvider } from '../lib/firebaseAuth';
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

function formatAuthError(err: unknown, provider: AuthProviderType): string {
  const code = (err as { code?: string })?.code || '';
  const message = err instanceof Error ? err.message : String(err);

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Sign-in window was closed before completing verification.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Browser blocked the sign-in popup. Please allow popups for this site and try again.';
  }
  if (code === 'auth/operation-not-allowed') {
    return `${provider.charAt(0).toUpperCase() + provider.slice(1)} sign-in is not yet enabled in Firebase Console (Authentication > Sign-in method). Please use Google Sign-In or enable ${provider} in Firebase Console.`;
  }
  if (code === 'auth/unauthorized-domain') {
    return 'This domain is not authorized in Firebase Console > Authentication > Settings > Authorized domains.';
  }
  if (code === 'auth/account-exists-with-different-credential') {
    return 'An account already exists with this email using another sign-in provider (such as Google). Please sign in with that provider.';
  }
  return message || 'Verification failed. Please try again.';
}

export function LoginGate({ companyInfo, onAuthenticated }: LoginGateProps) {
  const [loadingProvider, setLoadingProvider] = useState<AuthProviderType | null>(null);
  const [verificationStage, setVerificationStage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleStrictSignIn = async (provider: AuthProviderType) => {
    setError(null);
    setLoadingProvider(provider);
    setVerificationStage(
      provider === 'google'
        ? 'Connecting to Google to confirm your identity...'
        : `Verifying your ${provider} account...`
    );

    try {
      const payload = await signInStrictWithProvider(provider);
      setVerificationStage('Validating account verification directly with Google servers...');

      const result = await apiFetch<{ user: UserAccount; token: string }>(
        '/api/auth/verify-provider',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        }
      );

      setStoredToken(result.token);
      onAuthenticated(result.user);
    } catch (err) {
      setError(formatAuthError(err, provider));
    } finally {
      setLoadingProvider(null);
      setVerificationStage(null);
    }
  };

  const isBusy = loadingProvider !== null;

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex flex-col justify-between">
      <div className="w-full max-w-[1280px] mx-auto px-6 py-6 flex items-center justify-between border-b border-zinc-800/80">
        <TechVibeLogo size="md" />
        <div className="flex items-center gap-2 text-xs text-zinc-400">
          <Lock className="w-3.5 h-3.5 text-amber-400" />
          <span>Verified Portal Access</span>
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
              Sign in with a verified account to explore TechVibe services with transparent EGP pricing, browse delivered case studies across 6 disciplines, request project quotes, or connect with our AI and human support team.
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

        {/* Right Strict Verification Card */}
        <section className="lg:col-span-5">
          <div className="bg-[#111114] border border-zinc-800 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-zinc-100">
                Sign in to continue
              </h2>
              <p className="text-sm text-zinc-400">
                Strict identity verification is enforced—your account is verified directly with the provider before access is granted.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-950/50 border border-red-800/70 text-red-200 text-xs sm:text-sm leading-relaxed"
              >
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {verificationStage && (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs">
                {verificationStage}
              </div>
            )}

            <div className="space-y-3">
              {/* Official Google Sign-In Button */}
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleStrictSignIn('google')}
                className="w-full h-12 px-4 rounded-xl bg-white hover:bg-zinc-100 disabled:opacity-60 text-[#1F1F1F] font-semibold text-sm flex items-center justify-center gap-3 transition-colors shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                </svg>
                <span>
                  {loadingProvider === 'google'
                    ? 'Verifying with Google...'
                    : 'Sign in with Google'}
                </span>
              </button>

              {/* Facebook Popup Sign-In */}
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleStrictSignIn('facebook')}
                className="w-full h-11 px-4 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073Z" />
                </svg>
                <span>
                  {loadingProvider === 'facebook'
                    ? 'Verifying with Facebook...'
                    : 'Continue with Facebook'}
                </span>
              </button>

              {/* GitHub Popup Sign-In */}
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleStrictSignIn('github')}
                className="w-full h-11 px-4 rounded-xl bg-[#18181C] hover:bg-zinc-800 disabled:opacity-60 border border-zinc-700 text-zinc-100 font-semibold text-sm flex items-center justify-center gap-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12Z"
                  />
                </svg>
                <span>
                  {loadingProvider === 'github'
                    ? 'Verifying with GitHub...'
                    : 'Continue with GitHub'}
                </span>
              </button>
            </div>

            <div className="pt-4 border-t border-zinc-800 space-y-2 text-xs text-zinc-400">
              <div className="flex items-center gap-2 text-zinc-300 font-medium">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Server-Verified Authentication</span>
              </div>
              <p className="leading-relaxed">
                Every login token is checked directly with Google servers and must have a verified email address before any account session or admin permission is granted.
              </p>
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
