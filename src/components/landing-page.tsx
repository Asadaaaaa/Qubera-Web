import { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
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
import { QuberaLogo } from '@/components/qubera-logo';
import { useTheme } from '@/components/ThemeProvider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/lib/i18n';
import type { AppRoute } from '@/lib/router';

interface LandingPageProps {
  isAuthenticated: boolean;
  onNavigate: (to: AppRoute) => void;
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

export function LandingPage({ isAuthenticated, onNavigate }: LandingPageProps) {
  const { theme, toggleTheme } = useTheme();
  const { t } = useI18n();

  const [checks, setChecks] = useState({
    gps: true,
    qr: true,
    wifi: true,
    photo: false
  });
  const activeCount = Object.values(checks).filter(Boolean).length;

  // Refs for 60fps Lenis scroll-linked transforms (zero React re-renders per frame)
  const lenisRef = useRef<Lenis | null>(null);
  const heroWaveRef = useRef<HTMLDivElement>(null);
  const heroMockupRef = useRef<HTMLDivElement>(null);
  const kineticSectionRef = useRef<HTMLElement>(null);
  const kineticTitleRef = useRef<HTMLDivElement>(null);
  const kineticCardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const wordmarkSectionRef = useRef<HTMLElement>(null);
  const wordmarkTextRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      rootRef.current?.querySelectorAll('.reveal-section').forEach((el) => {
        el.classList.add('is-visible');
      });
      return;
    }

    // IntersectionObserver for smooth reveal-up sections
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
          }
        }
      },
      { threshold: 0.14, rootMargin: '0px 0px -40px 0px' }
    );
    rootRef.current?.querySelectorAll('.reveal-section').forEach((el) => io.observe(el));

    // Lenis smooth inertia scroll + GPU-composited kinetic choreography
    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true
    });
    lenisRef.current = lenis;

    const updateScrollChoreography = () => {
      const y = window.scrollY;
      const vh = window.innerHeight || 800;

      // 1. Hero contour drift + 3D perspective flatten on Dashboard mockup
      const heroProgress = clamp(y / (vh * 0.9), 0, 1);
      if (heroWaveRef.current) {
        heroWaveRef.current.style.transform = `translate3d(0, ${y * 0.18}px, 0)`;
      }
      if (heroMockupRef.current) {
        const rotX = 11 * (1 - heroProgress);
        const scale = 0.95 + 0.05 * heroProgress;
        const shiftY = -18 * heroProgress;
        heroMockupRef.current.style.transform = `perspective(1600px) translate3d(0, ${shiftY}px, 0) rotateX(${rotX}deg) scale(${scale})`;
      }

      // 2. Sticky kinetic cards orbiting "Upgrade Your Workforce" (desktop lg+ only)
      if (kineticSectionRef.current) {
        const isDesktop = window.innerWidth >= 1024;
        if (!isDesktop) {
          if (kineticTitleRef.current) {
            kineticTitleRef.current.style.transform = '';
            kineticTitleRef.current.style.opacity = '';
          }
          kineticCardRefs.current.forEach((el) => {
            if (!el) return;
            el.style.transform = '';
            el.style.opacity = '';
          });
        } else {
          const rect = kineticSectionRef.current.getBoundingClientRect();
          const total = Math.max(1, rect.height - vh);
          const p = clamp(-rect.top / total, 0, 1);

          if (kineticTitleRef.current) {
            const titleScale = 0.94 + p * 0.08;
            kineticTitleRef.current.style.transform = `scale(${titleScale})`;
            kineticTitleRef.current.style.opacity = `${clamp(0.45 + Math.sin(p * Math.PI) * 0.55, 0.55, 1)}`;
          }

          // Smooth rise-in from bottom into corner frame (0 -> 0.45), gentle opposing parallax (0.45 -> 1)
          const enter = clamp(p / 0.48, 0, 1);
          const eased = 1 - Math.pow(1 - enter, 3);
          const drift = (p - 0.5) * 2; // -1 .. +1
          const cardConfigs = [
            { startY: 90, driftY: -22 },
            { startY: 130, driftY: 22 },
            { startY: 110, driftY: -18 },
            { startY: 150, driftY: 18 }
          ];

          kineticCardRefs.current.forEach((el, idx) => {
            if (!el) return;
            const cfg = cardConfigs[idx] ?? { startY: 100, driftY: 0 };
            const yOffset = (1 - eased) * cfg.startY + drift * cfg.driftY * eased;
            const scale = 0.94 + eased * 0.06;
            el.style.transform = `translate3d(0, ${yOffset}px, 0) scale(${scale})`;
            el.style.opacity = `${clamp(0.18 + eased * 0.82, 0.18, 1)}`;
          });
        }
      }

      // 3. Giant lowercase "qubera" scale reveal
      if (wordmarkSectionRef.current && wordmarkTextRef.current) {
        const rect = wordmarkSectionRef.current.getBoundingClientRect();
        const p = clamp((vh - rect.top) / (vh + rect.height), 0, 1);
        const scale = 0.86 + p * 0.18;
        wordmarkTextRef.current.style.transform = `scale(${scale})`;
      }
    };

    updateScrollChoreography();
    lenis.on('scroll', updateScrollChoreography);
    window.addEventListener('resize', updateScrollChoreography);

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateScrollChoreography);
      lenis.destroy();
      lenisRef.current = null;
      io.disconnect();
    };
  }, []);

  function scrollToSection(id: string) {
    const el = document.querySelector(id);
    if (!el) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el as HTMLElement, { offset: -24 });
    } else {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }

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
    <div
      ref={rootRef}
      className="min-h-svh overflow-x-clip bg-background text-foreground transition-colors"
    >
      {/* Floating centered glass pill navbar (Vercel monochrome) */}
      <div className="fixed inset-x-0 top-4 z-40 flex justify-center px-4">
        <header className="flex items-center gap-1.5 sm:gap-3 rounded-full border border-border bg-background/80 px-3 py-1.5 backdrop-blur-xl shadow-lg shadow-black/5 dark:shadow-black/50">
          <button
            type="button"
            onClick={() => {
              if (lenisRef.current) lenisRef.current.scrollTo(0);
              else window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2 rounded-full pl-1 pr-2 py-1 text-xs font-semibold cursor-pointer"
          >
            <QuberaLogo className="size-5" />
            <span className="hidden sm:inline">Qubera</span>
          </button>

          <nav className="hidden md:flex items-center gap-4 px-2 text-xs text-muted-foreground">
            {[
              { id: '#features', label: t('landing.navFeatures') },
              { id: '#how-it-works', label: t('landing.navHowItWorks') },
              { id: '#modules', label: t('landing.navModules') },
              { id: '#pricing', label: t('landing.navPricing') }
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="hover:text-foreground transition-colors cursor-pointer"
              >
                {item.label}
              </button>
            ))}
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
              className="h-8 rounded-full px-4 text-xs font-medium"
              onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/login')}
            >
              {isAuthenticated ? t('landing.ctaDashboard') : t('landing.ctaPrimary')}
            </Button>
          </div>
        </header>
      </div>

      <main>
        {/* 1. HERO — Next-Gen ERP + 1:1 Qubera Dashboard Mockup */}
        <section className="relative pt-28 pb-20 md:pt-36 md:pb-28 overflow-hidden">
          {/* Fast radial monochrome sheen (zero blur filter lag) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(60% 45% at 50% 8%, color-mix(in oklch, var(--foreground) 7%, transparent), transparent 75%)'
            }}
          />
          <div ref={heroWaveRef} className="pointer-events-none absolute inset-0 will-change-transform">
            <ContourWave className="animate-qubera-wave h-full w-full" />
          </div>

          <div className="relative mx-auto max-w-6xl px-6">
            <div className="mx-auto max-w-3xl text-center space-y-5">
              <h1 className="text-5xl sm:text-7xl md:text-[88px] font-medium tracking-[-0.045em] leading-[1.0]">
                {t('landing.heroTitleLead')}{' '}
                <span className="font-serif-accent tracking-normal text-foreground">
                  {t('landing.heroTitleAccent')}
                </span>
              </h1>

              <p className="mx-auto max-w-2xl text-sm sm:text-base text-muted-foreground leading-relaxed">
                {t('landing.heroDesc')}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Button
                  type="button"
                  size="lg"
                  className="rounded-full px-6 gap-2"
                  onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/login')}
                >
                  <span>{isAuthenticated ? t('landing.ctaDashboard') : t('landing.ctaPrimary')}</span>
                  <ArrowRight className="size-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="rounded-full px-6 bg-background/70 backdrop-blur-md"
                  onClick={() => scrollToSection('#how-it-works')}
                >
                  {t('landing.ctaSecondary')}
                </Button>
              </div>
            </div>

            {/* Scroll-flattened 1:1 Dashboard Mockup + Callout Pill */}
            <div className="relative mx-auto mt-14 max-w-5xl">
              <div ref={heroMockupRef} className="will-change-transform origin-top">
                <DashboardMockup />
              </div>

              <div className="mt-5 md:mt-0 md:absolute md:-right-4 md:bottom-8 flex items-center gap-4 rounded-2xl border border-border bg-card/90 p-3.5 pl-4 backdrop-blur-xl shadow-2xl">
                <div className="text-left">
                  <p className="text-[10px] text-muted-foreground">
                    {t('landing.heroCalloutEyebrow')}
                  </p>
                  <p className="text-xs font-medium">{t('landing.heroCalloutTitle')}</p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  className="shrink-0 rounded-full px-4 text-xs"
                  onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/login')}
                >
                  {isAuthenticated ? t('landing.ctaDashboard') : t('landing.ctaPrimary')}
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* 2. EDITORIAL STATEMENT — Smart Attendance Focus + Qubera Logo Capsule */}
        <section className="reveal-section mx-auto max-w-6xl px-6 py-20 md:py-28">
          <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] items-center">
            <p className="text-xl sm:text-2xl md:text-[28px] font-normal tracking-[-0.02em] leading-[1.45] text-foreground/90">
              {t('landing.statementBody')}
            </p>
            <div className="flex lg:justify-end items-center gap-4">
              <div className="flex h-14 w-28 items-center justify-center rounded-full border border-border bg-card shadow-sm">
                <QuberaLogo className="size-8" />
              </div>
              <span className="text-4xl sm:text-5xl font-medium tracking-[-0.04em]">
                {t('landing.statementBadge')}
              </span>
            </div>
          </div>
        </section>

        {/* 3. STICKY KINETIC 4-STEP FLOW — perimeter cards framing crisp heading */}
        <section
          id="how-it-works"
          ref={kineticSectionRef}
          className="relative lg:h-[175vh] py-20 lg:py-0"
        >
          <div className="lg:sticky lg:top-0 lg:h-screen flex flex-col justify-center lg:pt-20 lg:pb-10">
            <div className="relative mx-auto w-full max-w-6xl px-6 lg:min-h-[560px] flex flex-col justify-between gap-8 lg:gap-0">
              {/* Top row cards on desktop (01 left, 02 right) */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[270px_1fr_270px] items-start order-2 lg:order-1">
                {steps.slice(0, 2).map((step, i) => {
                  const Icon = step.icon;
                  return (
                    <div
                      key={step.num}
                      ref={(el) => {
                        kineticCardRefs.current[i] = el;
                      }}
                      className={`will-change-transform rounded-2xl border border-border bg-card/92 p-5 backdrop-blur-xl shadow-lg shadow-black/5 dark:shadow-black/40 ${
                        i === 1 ? 'lg:col-start-3' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex size-8 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                          <Icon className="size-4" />
                        </div>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {step.num}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold tracking-tight">{step.title}</h3>
                      <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">
                        {step.desc}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Centered high-contrast heading — never covered or clipped */}
              <div
                ref={kineticTitleRef}
                className="pointer-events-none select-none text-center will-change-transform px-2 order-1 lg:order-2 lg:absolute lg:inset-0 lg:flex lg:flex-col lg:items-center lg:justify-center"
              >
                <h2 className="text-4xl sm:text-6xl lg:text-[82px] font-medium tracking-[-0.045em] leading-[0.94] text-foreground">
                  {t('landing.kineticLead')}
                  <span className="block font-serif-accent tracking-normal text-muted-foreground">
                    {t('landing.kineticAccent')}
                  </span>
                </h2>
              </div>

              {/* Bottom row cards on desktop (03 left, 04 right) */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[270px_1fr_270px] items-end order-3">
                {steps.slice(2, 4).map((step, i) => {
                  const Icon = step.icon;
                  return (
                    <div
                      key={step.num}
                      ref={(el) => {
                        kineticCardRefs.current[i + 2] = el;
                      }}
                      className={`will-change-transform rounded-2xl border border-border bg-card/92 p-5 backdrop-blur-xl shadow-lg shadow-black/5 dark:shadow-black/40 ${
                        i === 1 ? 'lg:col-start-3' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex size-8 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                          <Icon className="size-4" />
                        </div>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {step.num}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold tracking-tight">{step.title}</h3>
                      <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">
                        {step.desc}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 4. ASYMMETRIC BENTO GRID (Vercel monochrome) */}
        <section id="features" className="reveal-section mx-auto max-w-6xl px-6 py-20">
          <div className="grid gap-4 lg:grid-cols-3">
            {/* Left tall card */}
            <div className="flex flex-col justify-between rounded-3xl border border-border bg-card p-6">
              <div className="relative mx-auto my-6 flex size-44 items-center justify-center">
                <div className="absolute inset-0 rounded-full border border-border" />
                <div className="absolute inset-5 rounded-full border border-foreground/15 bg-muted/40" />
                <div className="absolute inset-11 rounded-full border border-foreground/30 bg-muted/70" />
                <div className="relative z-10 flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg">
                  <MapPin className="size-5" />
                </div>
                <span className="absolute -bottom-1 rounded-full border border-border bg-background px-2.5 py-0.5 text-[10px] font-mono">
                  50m · Verified
                </span>
              </div>
              <div className="space-y-1.5 text-center">
                <h3 className="text-base font-semibold tracking-tight">{t('landing.bento1Title')}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {t('landing.bento1Desc')}
                </p>
              </div>
            </div>

            {/* Center tall card — Interactive Verification Stack */}
            <div className="flex flex-col justify-between rounded-3xl border border-border bg-card p-6">
              <div className="space-y-2 text-center">
                <h3 className="text-base font-semibold tracking-tight">{t('landing.bento2Title')}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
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
                            ? 'border-foreground bg-primary text-primary-foreground'
                            : 'border-border bg-background text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        <Icon className="size-3.5 shrink-0" />
                        <span className="truncate">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-center gap-2 rounded-full border border-border bg-muted py-2.5 text-xs font-medium text-foreground">
                  <CheckCircle2 className="size-3.5" />
                  <span>
                    {t('landing.bento2Result')} ({activeCount}/4)
                  </span>
                </div>
              </div>
            </div>

            {/* Right stacked column */}
            <div className="grid gap-4">
              <div className="rounded-3xl border border-border bg-card p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[10px] font-mono text-secondary-foreground">
                    +96.4%
                  </span>
                  <svg viewBox="0 0 120 40" className="h-9 w-28 text-foreground" aria-hidden="true">
                    <path
                      d="M4 34 C 24 30, 32 18, 52 20 S 84 8, 116 6"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <circle cx="116" cy="6" r="3" fill="currentColor" />
                  </svg>
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold tracking-tight">{t('landing.bento3Title')}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {t('landing.bento3Desc')}
                  </p>
                </div>
              </div>

              <div className="rounded-3xl border border-border bg-card p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-secondary text-secondary-foreground font-mono text-xs font-semibold">
                    PWA
                  </div>
                  <div className="text-xs leading-tight">
                    <p className="font-medium">Read-Only Offline</p>
                    <p className="text-[11px] text-muted-foreground">Cache wiped on sign out</p>
                  </div>
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold tracking-tight">{t('landing.bento4Title')}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {t('landing.bento4Desc')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. SPLIT CARD — Current Focus: Smart Attendance */}
        <section className="reveal-section mx-auto max-w-6xl px-6 py-8">
          <div className="relative overflow-hidden rounded-3xl border border-border bg-primary text-primary-foreground p-8 md:p-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(50% 60% at 85% 20%, color-mix(in oklch, var(--primary-foreground) 12%, transparent), transparent 70%)'
              }}
            />
            <div className="relative grid gap-10 lg:grid-cols-[0.82fr_1.18fr] items-center">
              <div className="space-y-5">
                <p className="text-xs font-medium opacity-70">{t('landing.split1Eyebrow')}</p>
                <h2 className="text-3xl sm:text-4xl font-medium tracking-[-0.03em] leading-[1.12]">
                  {t('landing.split1Title')}
                </h2>
                <p className="text-sm opacity-80 leading-relaxed">{t('landing.split1Desc')}</p>
                <Button
                  type="button"
                  size="lg"
                  variant="secondary"
                  className="rounded-full px-6"
                  onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/login')}
                >
                  {isAuthenticated ? t('landing.ctaDashboard') : t('landing.split1Cta')}
                </Button>
              </div>
              <div className="text-foreground">
                <DashboardMockup compact />
              </div>
            </div>
          </div>
        </section>

        {/* 6. SPLIT CARD — Modular ERP Roadmap */}
        <section id="modules" className="reveal-section mx-auto max-w-6xl px-6 py-8">
          <div className="relative overflow-hidden rounded-3xl border border-border bg-card p-8 md:p-12">
            <div className="relative grid gap-10 lg:grid-cols-[0.9fr_1.1fr] items-center">
              <div className="space-y-5">
                <p className="text-xs font-medium text-muted-foreground">
                  {t('landing.split2Eyebrow')}
                </p>
                <h2 className="text-3xl sm:text-4xl font-medium tracking-[-0.03em] leading-[1.12]">
                  {t('landing.split2Title')}
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t('landing.split2Desc')}
                </p>
              </div>

              <div className="flex flex-col gap-2.5">
                {roadmapModules.map((mod) => {
                  const Icon = mod.icon;
                  return (
                    <div
                      key={mod.name}
                      className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 ${
                        mod.active
                          ? 'border-foreground/30 bg-muted'
                          : 'border-border bg-background'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${
                            mod.active
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-secondary text-secondary-foreground'
                          }`}
                        >
                          <Icon className="size-4" />
                        </div>
                        <span className="text-sm font-medium">{mod.name}</span>
                      </div>
                      <Badge
                        variant={mod.active ? 'default' : 'outline'}
                        className="shrink-0 whitespace-nowrap font-mono text-[10px]"
                      >
                        {mod.tag}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 7. GIANT WORDMARK REVEAL */}
        <section
          ref={wordmarkSectionRef}
          className="relative flex flex-col items-center justify-center py-28 md:py-36 overflow-hidden"
        >
          <ContourWave flip className="absolute inset-0 h-full w-full" />
          <div ref={wordmarkTextRef} className="relative z-10 text-center space-y-2 px-4 will-change-transform">
            <p className="text-xs font-medium tracking-wide text-muted-foreground">
              {t('landing.wordmarkEyebrow')}
            </p>
            <p className="text-[19vw] sm:text-[15vw] md:text-[148px] font-semibold tracking-[-0.06em] leading-none">
              qubera
            </p>
          </div>
        </section>

        {/* 8. FINAL PRICING CTA CARD */}
        <section id="pricing" className="reveal-section mx-auto max-w-6xl px-6 pb-20">
          <div className="relative overflow-hidden rounded-3xl border border-border bg-card p-8 md:p-12">
            <div className="relative grid gap-10 lg:grid-cols-[0.82fr_1.18fr] items-center">
              <div className="space-y-4">
                <Badge variant="outline" className="rounded-full text-[11px]">
                  {t('landing.pricingEyebrow')}
                </Badge>
                <h2 className="text-3xl sm:text-4xl font-medium tracking-[-0.03em] leading-[1.1]">
                  {t('landing.pricingTitle')}
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t('landing.pricingDesc')}
                </p>
                <div className="pt-2">
                  <Button
                    type="button"
                    size="lg"
                    className="rounded-full px-7 gap-2"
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

      {/* 9. MONUMENTAL FOOTER */}
      <footer className="relative overflow-hidden border-t border-border pt-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-56"
          style={{
            background:
              'linear-gradient(to top, color-mix(in oklch, var(--foreground) 7%, transparent), transparent)'
          }}
        />

        <div className="relative mx-auto max-w-6xl px-6">
          <div className="flex flex-wrap items-start justify-between gap-8 pb-12">
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground">{t('landing.footerEyebrow')}</p>
              <p className="text-2xl sm:text-3xl font-medium tracking-tight">
                {t('landing.footerContact')}
              </p>
              <div className="flex flex-wrap gap-5 pt-2 text-xs text-muted-foreground">
                {[
                  { id: '#features', label: t('landing.navFeatures') },
                  { id: '#how-it-works', label: t('landing.navHowItWorks') },
                  { id: '#modules', label: t('landing.navModules') },
                  { id: '#pricing', label: t('landing.navPricing') }
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => scrollToSection(item.id)}
                    className="hover:text-foreground cursor-pointer"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 max-w-xs">
              <p className="text-sm font-medium">{t('landing.footerCtaTitle')}</p>
              <p className="text-xs text-muted-foreground leading-relaxed">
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

          <div className="flex items-center justify-between border-t border-border py-4 text-xs text-muted-foreground">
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

        <p
          aria-hidden="true"
          className="relative select-none text-center text-[20vw] font-semibold tracking-[-0.06em] leading-[0.95] pb-6 bg-gradient-to-b from-foreground via-foreground/85 to-foreground/30 bg-clip-text text-transparent"
        >
          QUBERA
        </p>
      </footer>
    </div>
  );
}
