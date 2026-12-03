import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Globe, KeyRound, ShieldCheck, User, Hash } from 'lucide-react';
import { HydraLogo } from './HydraLogo';
import { LANGUAGE_OPTIONS, useI18n } from '../lib/i18n';
import { alertAudio } from '../lib/alertAudio';

export interface AuthenticatedOperator {
  token: string;
  username: string;
  operatorId: string;
}

interface LoginPageProps {
  onAuthenticated: (op: AuthenticatedOperator) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onAuthenticated }) => {
  const { lang, setLang, t } = useI18n();
  const [username, setUsername] = useState('');
  const [operatorId, setOperatorId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [requiresInitialSetup, setRequiresInitialSetup] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/status')
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setRequiresInitialSetup(Boolean(data?.requiresInitialSetup));
      })
      .catch(() => {
        // Keep standard login state if status check temporarily fails
      })
      .finally(() => {
        if (active) setLoadingStatus(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!username.trim() || !operatorId.trim() || !password) {
      setErrorMsg('Username, Operator ID, and Password are required.');
      return;
    }

    alertAudio.unlock();
    setSubmitting(true);

    try {
      const endpoint = requiresInitialSetup ? '/api/auth/claim' : '/api/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          operatorId: operatorId.trim(),
          password,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data?.error || 'Authentication failed.');
        if (res.status === 409) {
          setRequiresInitialSetup(false);
        }
        return;
      }

      onAuthenticated({
        token: data.token,
        username: data.operator.username,
        operatorId: data.operator.operatorId,
      });
    } catch {
      setErrorMsg('Unable to reach authentication server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#060911] text-slate-100 flex flex-col justify-between px-4 py-6 relative overflow-hidden">
      {/* Subtle architectural radar grid backdrop */}
      <div
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(30, 41, 59, 0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(30, 41, 59, 0.45) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
        aria-hidden="true"
      />

      {/* Top Bar: Exclusive Language Selector (English / China / Indonesia) */}
      <header className="relative z-10 w-full max-w-5xl mx-auto flex items-center justify-between gap-4">
        <span className="text-sm font-semibold tracking-tight text-slate-200 whitespace-nowrap">
          {t.brandName}
        </span>

        <div
          className="flex items-center gap-1 p-1 bg-[#0B111C] border border-slate-800 rounded-lg"
          role="group"
          aria-label={t.languageLabel}
        >
          <Globe className="w-3.5 h-3.5 text-cyan-400 ml-2 mr-1 shrink-0" />
          {LANGUAGE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setLang(opt.id)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                lang === opt.id
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              {opt.nativeLabel}
            </button>
          ))}
        </div>
      </header>

      {/* Main Centered Login Column with Hydra Logo Above */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center py-8">
        {/* Hydra Emblem Above the Login Form */}
        <div className="flex flex-col items-center text-center mb-6 max-w-md">
          <HydraLogo size={96} className="mb-3" />
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50">
            {t.brandName}
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1.5">
            {t.brandTagline}
          </p>
        </div>

        {/* Single-Elevation Command Login Surface */}
        <section
          aria-label="Operator Login Form"
          className="w-full max-w-md bg-[#0B111C] border border-slate-800 rounded-xl p-6 sm:p-7"
        >
          <div className="mb-5">
            <h2 className="text-base font-semibold text-slate-100">
              {requiresInitialSetup ? t.loginInitialTitle : t.loginTitle}
            </h2>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              {requiresInitialSetup ? t.loginInitialSubtitle : t.loginSubtitle}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {/* Username */}
            <div>
              <label
                htmlFor="login-username"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                {t.usernameLabel}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={t.usernamePlaceholder}
                  className="w-full bg-[#060911] border border-slate-800 rounded-lg pl-9 pr-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            {/* Operator ID */}
            <div>
              <label
                htmlFor="login-operator-id"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                {t.operatorIdLabel}
              </label>
              <div className="relative">
                <Hash className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-operator-id"
                  name="operatorId"
                  type="text"
                  required
                  value={operatorId}
                  onChange={(e) => setOperatorId(e.target.value)}
                  placeholder={t.operatorIdPlaceholder}
                  className="w-full bg-[#060911] border border-slate-800 rounded-lg pl-9 pr-3.5 py-2.5 text-sm font-mono text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                {t.passwordLabel}
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={requiresInitialSetup ? 'new-password' : 'current-password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.passwordPlaceholder}
                  className="w-full bg-[#060911] border border-slate-800 rounded-lg pl-9 pr-10 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300"
              >
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || loadingStatus}
              className="mt-1 w-full py-2.5 px-4 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-sm hover:bg-cyan-400 disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                {submitting
                  ? t.signingIn
                  : requiresInitialSetup
                    ? t.initializeSignInButton
                    : t.signInButton}
              </span>
            </button>
          </form>
        </section>
      </main>

      <footer className="relative z-10 text-center text-xs text-slate-500">
        {t.brandName} · SCADA Coastal Defense &amp; Renewable Energy Command
      </footer>
    </div>
  );
};
