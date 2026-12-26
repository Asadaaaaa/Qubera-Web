import { useState } from 'react';
import {
  ArrowRight,
  Building2,
  Camera,
  CheckCircle2,
  Clock,
  MapPin,
  Moon,
  Package,
  QrCode,
  ShieldCheck,
  ShoppingCart,
  Sun,
  Truck,
  Wallet,
  Wifi
} from 'lucide-react';
import { ContourWave } from '@/components/landing/contour-wave';
import { DashboardMockup } from '@/components/landing/dashboard-mockup';
import { LanguageSwitcher } from '@/components/language-switcher';
import { useTheme } from '@/components/ThemeProvider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/lib/i18n';
import type { AppRoute } from '@/lib/router';

interface LandingPageProps {
  isAuthenticated: boolean;
  onNavigate: (to: AppRoute) => void;
}

export function LandingPage({ isAuthenticated, onNavigate }: LandingPageProps) {
  const { theme, toggleTheme } = useTheme();
  const { t } = useI18n();

  // Interactive preview toggles inside the Bento Verification Stack card
  const [checks, setChecks] = useState({
    gps: true,
    qr: true,
    wifi: true,
    photo: false
  });

  const activeCount = Object.values(checks).filter(Boolean).length;

  function toggleCheck(key: keyof typeof checks) {
    setChecks((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  const steps = [
    { num: '01', title: t('landing.step1Title'), desc: t('landing.step1Desc'), icon: MapPin },
    { num: '02', title: t('landing.step2Title'), desc: t('landing.step2Desc'), icon: QrCode },
    { num: '03', title: t('landing.step3Title'), desc: t('landing.step3Desc'), icon: Camera },
    { num: '04', title: t('landing.step4Title'), desc: t('landing.step4Desc'), icon: ShieldCheck }
  ];

  const roadmapModules = [
    { icon: Clock, name: t('landing.mod1Name'), tag: t('landing.mod1Tag'), active: true },
    { icon: Wallet, name: t('landing.mod2Name'), tag: t('landing.mod2Tag'), active: false },
    { icon: ShoppingCart, name: t('landing.mod3Name'), tag: t('landing.mod3Tag'), active: false },
    { icon: Package, name: t('landing.mod4Name'), tag: t('landing.mod4Tag'), active: false },
    { icon: Truck, name: t('landing.mod5Name'), tag: t('landing.mod5Tag'), active: false }
  ];

  return (
    <div className="min-h-svh overflow-x-clip bg-[#fafafa] text-neutral-950 dark:bg-[#09090b] dark:text-white transition-colors">
      {/* Floating centered glass pill navbar (Superconscious rhythm) */}
      <div className="fixed inset-x-0 top-4 z-40 flex justify-center px-4">
        <header className="flex items-center gap-1.5 sm:gap-3 rounded-full border border-black/10 dark:border-white/12 bg-white/75 dark:bg-[#121216]/75 px-3 py-1.5 backdrop-blur-xl shadow-lg shadow-black/5 dark:shadow-black/40">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2 rounded-full pl-1 pr-2 py-1 text-xs font-semibold cursor-pointer"
          >
            <span className="flex size-6 items-center justify-center rounded-full bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 text-[11px] font-bold">
              Q
            </span>
            <span className="hidden sm:inline">Qubera</span>
          </button>

          <nav className="hidden md:flex items-center gap-4 px-2 text-xs text-neutral-600 dark:text-neutral-300">
            <a href="#features" className="hover:text-neutral-950 dark:hover:text-white transition-colors">
              {t('landing.navFeatures')}
            </a>
            <a href="#how-it-works" className="hover:text-neutral-950 dark:hover:text-white transition-colors">
              {t('landing.navHowItWorks')}
            </a>
            <a href="#modules" className="hover:text-neutral-950 dark:hover:text-white transition-colors">
              {t('landing.navModules')}
            </a>
            <a href="#pricing" className="hover:text-neutral-950 dark:hover:text-white transition-colors">
              {t('landing.navPricing')}
            </a>
          </nav>

          <div className="flex items-center gap-1.5">
            <LanguageSwitcher />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8 rounded-full"
              onClick={toggleTheme}
              aria-label={t('common.toggleTheme')}
            >
              {theme === 'dark' ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-8 rounded-full px-4 text-xs font-medium bg-neutral-950 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
              onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/login')}
            >
              {isAuthenticated ? t('landing.ctaDashboard') : t('landing.ctaPrimary')}
            </Button>
          </div>
        </header>
      </div>

      <main>
        {/* 1. HERO — Tilted / Floating Dashboard over Flowing Indigo Contours */}
        <section className="relative pt-28 pb-20 md:pt-36 md:pb-28 overflow-hidden">
          <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-[540px] w-[960px] rounded-full bg-indigo-500/20 dark:bg-indigo-600/28 blur-[130px]" />
          <ContourWave className="animate-qubera-wave absolute inset-0 h-full w-full opacity-75 dark:opacity-90" />

          <div className="relative mx-auto max-w-6xl px-6">
            <div className="mx-auto max-w-3xl text-center space-y-5">
              <Badge
                variant="outline"
                className="rounded-full border-indigo-500/30 bg-white/70 dark:bg-white/5 px-3.5 py-1 text-[11px] font-medium backdrop-blur-md"
              >
                {t('landing.heroPill')}
              </Badge>

              <h1 className="text-4xl sm:text-6xl md:text-7xl font-medium tracking-[-0.04em] leading-[1.03]">
                {t('landing.heroTitleLead')}{' '}
                <span className="font-serif-accent tracking-normal text-indigo-600 dark:text-indigo-300">
                  {t('landing.heroTitleAccent')}
                </span>
              </h1>

              <p className="mx-auto max-w-2xl text-sm sm:text-base text-neutral-600 dark:text-neutral-400 leading-relaxed">
                {t('landing.heroDesc')}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <Button
                  type="button"
                  size="lg"
                  className="rounded-full px-6 gap-2 bg-neutral-950 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
                  onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/login')}
                >
                  <span>{isAuthenticated ? t('landing.ctaDashboard') : t('landing.ctaPrimary')}</span>
                  <ArrowRight className="size-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="rounded-full px-6 bg-white/60 dark:bg-white/5 backdrop-blur-md"
                  asChild
                >
                  <a href="#how-it-works">{t('landing.ctaSecondary')}</a>
                </Button>
              </div>
            </div>

            {/* Hero Dashboard Mockup + Floating Pricing Pill (mirrors frame 00:00) */}
            <div className="relative mx-auto mt-14 max-w-5xl">
              <div className="animate-qubera-float [perspective:1600px]">
                <div className="md:[transform:rotateX(5deg)] transition-transform duration-500 hover:[transform:rotateX(0deg)]">
                  <DashboardMockup />
                </div>
              </div>

              <div className="mt-5 md:mt-0 md:absolute md:-right-4 md:bottom-8 flex items-center gap-4 rounded-2xl border border-black/10 dark:border-white/15 bg-white/85 dark:bg-[#141418]/88 p-3.5 pl-4 backdrop-blur-xl shadow-2xl">
                <div className="text-left">
                  <p className="text-[10px] text-neutral-500 dark:text-neutral-400">
                    {t('landing.heroCalloutEyebrow')}
                  </p>
                  <p className="text-xs font-medium">{t('landing.heroCalloutTitle')}</p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  className="shrink-0 rounded-full px-4 text-xs bg-neutral-950 text-white dark:bg-white dark:text-neutral-950"
                  onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/login')}
                >
                  {isAuthenticated ? t('landing.ctaDashboard') : t('landing.ctaPrimary')}
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* 2. EDITORIAL STATEMENT — Asymmetric text + capsule badge (mirrors frame 00:06) */}
        <section className="mx-auto max-w-6xl px-6 py-20 md:py-28">
          <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] items-center">
            <p className="text-xl sm:text-2xl md:text-[28px] font-normal tracking-[-0.02em] leading-[1.45] text-neutral-800 dark:text-neutral-200">
              {t('landing.statementBody')}
            </p>
            <div className="flex lg:justify-end items-center gap-4">
              <div className="flex h-14 w-28 items-center justify-center rounded-full border border-indigo-500/45 bg-indigo-500/10 shadow-[0_0_40px_-8px_rgba(99,102,241,0.55)]">
                <MapPin className="size-6 text-indigo-600 dark:text-indigo-300" />
              </div>
              <span className="text-4xl sm:text-5xl font-medium tracking-[-0.04em]">
                {t('landing.statementBadge')}
              </span>
            </div>
          </div>
        </section>

        {/* 3. KINETIC 4-STEP FLOW — Cards layered over giant display headline (mirrors frames 00:10-00:14) */}
        <section id="how-it-works" className="relative py-24 md:py-32 overflow-hidden">
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <h2 className="select-none text-center text-[12vw] md:text-[130px] font-medium tracking-[-0.05em] leading-[0.9] text-black/[0.04] dark:text-white/[0.06] px-4">
              {t('landing.kineticLead')}{' '}
              <span className="block font-serif-accent tracking-normal text-indigo-600/20 dark:text-indigo-300/20">
                {t('landing.kineticAccent')}
              </span>
            </h2>
          </div>

          <div className="relative z-10 mx-auto max-w-6xl px-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className={`rounded-2xl border border-black/10 dark:border-white/12 bg-white/80 dark:bg-[#111116]/85 p-5 backdrop-blur-xl transition-transform duration-300 hover:-translate-y-1.5 shadow-lg shadow-black/5 dark:shadow-black/30 ${
                    idx % 2 === 1 ? 'lg:mt-12' : ''
                  }`}
                >
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex size-9 items-center justify-center rounded-xl bg-indigo-500/12 text-indigo-600 dark:text-indigo-300">
                      <Icon className="size-4" />
                    </div>
                    <span className="font-mono text-xs text-neutral-400">{step.num}</span>
                  </div>
                  <h3 className="text-sm font-semibold tracking-tight">{step.title}</h3>
                  <p className="mt-2 text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. ASYMMETRIC BENTO GRID (mirrors frame 00:16) */}
        <section id="features" className="mx-auto max-w-6xl px-6 py-20">
          <div className="grid gap-4 lg:grid-cols-3">
            {/* Left tall card — GPS Radius & Selfie Proof */}
            <div className="flex flex-col justify-between rounded-3xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#0f0f13] p-6">
              <div className="relative mx-auto my-6 flex size-44 items-center justify-center">
                <div className="absolute inset-0 rounded-full border border-indigo-500/20" />
                <div className="absolute inset-5 rounded-full border border-indigo-500/35 bg-indigo-500/5" />
                <div className="absolute inset-11 rounded-full border border-indigo-500/60 bg-indigo-500/12" />
                <div className="relative z-10 flex size-11 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg shadow-indigo-500/40">
                  <MapPin className="size-5" />
                </div>
                <span className="absolute -bottom-1 rounded-full border border-black/10 dark:border-white/15 bg-white dark:bg-[#17171d] px-2.5 py-0.5 text-[10px] font-mono">
                  50m · Verified
                </span>
              </div>
              <div className="space-y-1.5 text-center">
                <h3 className="text-base font-semibold tracking-tight">{t('landing.bento1Title')}</h3>
                <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  {t('landing.bento1Desc')}
                </p>
              </div>
            </div>

            {/* Center tall card — Interactive Verification Stack */}
            <div className="flex flex-col justify-between rounded-3xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#0f0f13] p-6">
              <div className="space-y-2 text-center">
                <h3 className="text-base font-semibold tracking-tight">{t('landing.bento2Title')}</h3>
                <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  {t('landing.bento2Desc')}
                </p>
              </div>

              <div className="my-6 space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { key: 'gps' as const, icon: MapPin, label: 'GPS Radius' },
                    { key: 'qr' as const, icon: QrCode, label: 'Dynamic QR' },
                    { key: 'wifi' as const, icon: Wifi, label: 'WiFi IP' },
                    { key: 'photo' as const, icon: Camera, label: 'Selfie Proof' }
                  ].map((opt) => {
                    const Icon = opt.icon;
                    const on = checks[opt.key];
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => toggleCheck(opt.key)}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition-all cursor-pointer ${
                          on
                            ? 'border-indigo-500/60 bg-indigo-500/12 text-indigo-700 dark:text-indigo-200'
                            : 'border-black/10 dark:border-white/10 bg-transparent text-neutral-500'
                        }`}
                      >
                        <Icon className="size-3.5 shrink-0" />
                        <span className="truncate">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-center gap-2 rounded-full border border-indigo-500/40 bg-indigo-500/10 py-2.5 text-xs font-medium text-indigo-700 dark:text-indigo-200">
                  <CheckCircle2 className="size-3.5" />
                  <span>
                    {t('landing.bento2Result')} ({activeCount}/4)
                  </span>
                </div>
              </div>
            </div>

            {/* Right stacked column */}
            <div className="grid gap-4">
              <div className="rounded-3xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#0f0f13] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-indigo-500/12 px-2.5 py-0.5 text-[10px] font-mono text-indigo-600 dark:text-indigo-300">
                    +96.4%
                  </span>
                  <svg viewBox="0 0 120 40" className="h-9 w-28" aria-hidden="true">
                    <path
                      d="M4 34 C 24 30, 32 18, 52 20 S 84 8, 116 6"
                      fill="none"
                      stroke="#6366f1"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                    <circle cx="116" cy="6" r="3" fill="#818cf8" />
                  </svg>
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold tracking-tight">{t('landing.bento3Title')}</h3>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    {t('landing.bento3Desc')}
                  </p>
                </div>
              </div>

              <div className="rounded-3xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#0f0f13] p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-black/5 dark:bg-white/8 text-neutral-700 dark:text-neutral-200 font-mono text-sm font-semibold">
                    PWA
                  </div>
                  <div className="text-xs leading-tight">
                    <p className="font-medium">Read-Only Offline</p>
                    <p className="text-[11px] text-neutral-500">Cache wiped on sign out</p>
                  </div>
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold tracking-tight">{t('landing.bento4Title')}</h3>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    {t('landing.bento4Desc')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. SPLIT GRADIENT CARD — Current Focus: Smart Attendance (mirrors frame 00:18) */}
        <section className="mx-auto max-w-6xl px-6 py-8">
          <div className="relative overflow-hidden rounded-3xl border border-indigo-500/25 bg-gradient-to-br from-indigo-600 via-indigo-700 to-[#1e1b4b] p-8 md:p-12 text-white">
            <div className="pointer-events-none absolute -right-20 -top-20 size-96 rounded-full bg-violet-400/25 blur-[90px]" />
            <div className="relative grid gap-10 lg:grid-cols-[0.85fr_1.15fr] items-center">
              <div className="space-y-5">
                <p className="text-xs font-medium text-indigo-200">{t('landing.split1Eyebrow')}</p>
                <h2 className="text-3xl sm:text-4xl font-medium tracking-[-0.03em] leading-[1.12]">
                  {t('landing.split1Title')}
                </h2>
                <p className="text-sm text-indigo-100/85 leading-relaxed">
                  {t('landing.split1Desc')}
                </p>
                <Button
                  type="button"
                  size="lg"
                  className="rounded-full px-6 bg-white text-neutral-950 hover:bg-neutral-100"
                  onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/login')}
                >
                  {isAuthenticated ? t('landing.ctaDashboard') : t('landing.split1Cta')}
                </Button>
              </div>
              <div className="dark">
                <DashboardMockup compact />
              </div>
            </div>
          </div>
        </section>

        {/* 6. SPLIT DARK CARD — Modular ERP Roadmap (mirrors frame 00:20) */}
        <section id="modules" className="mx-auto max-w-6xl px-6 py-8">
          <div className="relative overflow-hidden rounded-3xl border border-black/10 dark:border-white/12 bg-neutral-950 p-8 md:p-12 text-white">
            <div className="pointer-events-none absolute -left-24 bottom-0 size-80 rounded-full bg-indigo-600/30 blur-[100px]" />
            <div className="relative grid gap-10 lg:grid-cols-[0.9fr_1.1fr] items-center">
              <div className="space-y-5">
                <p className="text-xs font-medium text-indigo-300">{t('landing.split2Eyebrow')}</p>
                <h2 className="text-3xl sm:text-4xl font-medium tracking-[-0.03em] leading-[1.12]">
                  {t('landing.split2Title')}
                </h2>
                <p className="text-sm text-neutral-300 leading-relaxed">{t('landing.split2Desc')}</p>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {roadmapModules.map((mod) => {
                  const Icon = mod.icon;
                  return (
                    <div
                      key={mod.name}
                      className={`flex items-center justify-between gap-3 rounded-2xl border p-4 ${
                        mod.active
                          ? 'sm:col-span-2 border-indigo-400/50 bg-indigo-500/15'
                          : 'border-white/10 bg-white/[0.04]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${
                            mod.active ? 'bg-indigo-500 text-white' : 'bg-white/8 text-neutral-300'
                          }`}
                        >
                          <Icon className="size-4" />
                        </div>
                        <span className="text-sm font-medium truncate">{mod.name}</span>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-mono ${
                          mod.active
                            ? 'bg-white text-neutral-950 font-semibold'
                            : 'bg-white/10 text-neutral-300'
                        }`}
                      >
                        {mod.tag}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 7. GIANT WORDMARK REVEAL (mirrors frame 00:22) */}
        <section className="relative flex flex-col items-center justify-center py-28 md:py-36 overflow-hidden">
          <ContourWave flip className="absolute inset-0 h-full w-full opacity-70" />
          <div className="pointer-events-none absolute h-64 w-[520px] rounded-full bg-indigo-600/20 blur-[110px]" />
          <div className="relative z-10 text-center space-y-2 px-4">
            <p className="text-xs font-medium tracking-wide text-neutral-600 dark:text-neutral-300">
              {t('landing.wordmarkEyebrow')}
            </p>
            <p className="text-[19vw] sm:text-[15vw] md:text-[148px] font-semibold tracking-[-0.06em] leading-none">
              qubera
            </p>
          </div>
        </section>

        {/* 8. FINAL CTA & PRICING CARD (mirrors frame 00:24) */}
        <section id="pricing" className="mx-auto max-w-6xl px-6 pb-20">
          <div className="relative overflow-hidden rounded-3xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#0e0e13] p-8 md:p-12">
            <div className="pointer-events-none absolute -right-24 -bottom-24 size-96 rounded-full bg-indigo-500/20 blur-[110px]" />
            <div className="relative grid gap-10 lg:grid-cols-[0.85fr_1.15fr] items-center">
              <div className="space-y-4">
                <Badge variant="outline" className="rounded-full text-[11px]">
                  {t('landing.pricingEyebrow')}
                </Badge>
                <h2 className="text-3xl sm:text-4xl font-medium tracking-[-0.03em] leading-[1.1]">
                  {t('landing.pricingTitle')}
                </h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  {t('landing.pricingDesc')}
                </p>
                <div className="pt-2">
                  <Button
                    type="button"
                    size="lg"
                    className="rounded-full px-7 gap-2 bg-neutral-950 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
                    onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/login')}
                  >
                    <span>
                      {isAuthenticated ? t('landing.ctaDashboard') : t('landing.ctaPrimary')}
                    </span>
                    <ArrowRight className="size-4" />
                  </Button>
                </div>
              </div>
              <div className="md:translate-x-4 md:translate-y-4">
                <DashboardMockup compact />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 9. MONUMENTAL FOOTER (mirrors frame 00:28) */}
      <footer className="relative overflow-hidden border-t border-black/10 dark:border-white/10 pt-14">
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-indigo-600/25 via-indigo-500/8 to-transparent" />

        <div className="relative mx-auto max-w-6xl px-6">
          <div className="flex flex-wrap items-start justify-between gap-8 pb-12">
            <div className="space-y-3">
              <p className="text-xs text-neutral-500">{t('landing.footerEyebrow')}</p>
              <p className="text-2xl sm:text-3xl font-medium tracking-tight">
                {t('landing.footerContact')}
              </p>
              <div className="flex flex-wrap gap-5 pt-2 text-xs text-neutral-500 dark:text-neutral-400">
                <a href="#features" className="hover:text-foreground">
                  {t('landing.navFeatures')}
                </a>
                <a href="#how-it-works" className="hover:text-foreground">
                  {t('landing.navHowItWorks')}
                </a>
                <a href="#modules" className="hover:text-foreground">
                  {t('landing.navModules')}
                </a>
                <a href="#pricing" className="hover:text-foreground">
                  {t('landing.navPricing')}
                </a>
              </div>
            </div>

            <div className="space-y-2.5 max-w-xs">
              <p className="text-sm font-medium">{t('landing.footerCtaTitle')}</p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                {t('landing.footerCtaDesc')}
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="rounded-full px-4 text-xs"
                onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/login')}
              >
                {isAuthenticated ? t('landing.ctaDashboard') : t('landing.ctaPrimary')}
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-black/8 dark:border-white/10 py-4 text-xs text-neutral-500">
            <div className="flex items-center gap-2">
              <Building2 className="size-3.5" />
              <span>{t('landing.footerRights')}</span>
            </div>
            <div className="flex gap-4">
              <span>{t('landing.footerPrivacy')}</span>
              <span>{t('landing.footerTerms')}</span>
            </div>
          </div>
        </div>

        {/* Full-bleed monumental QUBERA wordmark */}
        <p
          aria-hidden="true"
          className="relative select-none text-center text-[21vw] font-semibold tracking-[-0.06em] leading-[0.82] pb-2 bg-gradient-to-b from-neutral-950 via-neutral-900 to-indigo-700/70 dark:from-white dark:via-white dark:to-indigo-300/60 bg-clip-text text-transparent"
        >
          QUBERA
        </p>
      </footer>
    </div>
  );
}
