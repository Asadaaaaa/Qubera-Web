import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import {
  ArrowRight,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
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
import { DashboardMockup } from '@/components/landing/dashboard-mockup';
import { ThreeField } from '@/components/landing/three-field';
import { LanguageSwitcher } from '@/components/language-switcher';
import { QuberaLogo } from '@/components/qubera-logo';
import { useTheme } from '@/components/ThemeProvider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/lib/i18n';
import type { AppRoute } from '@/lib/router';

gsap.registerPlugin(ScrollTrigger);

// B2B mode: pricing & per-seat estimator are hidden while keeping code intact.
const SHOW_PRICING = false;

interface LandingPageProps {
  isAuthenticated: boolean;
  onNavigate: (to: AppRoute, replace?: boolean, nextSearch?: string) => void;
}

const MARQUEE_ITEMS = [
  'SMART ATTENDANCE',
  'GPS RADIUS',
  'DYNAMIC QR',
  'WIFI IP WHITELIST',
  'SELFIE PROOF',
  'OUT-OF-RADIUS APPROVAL',
  'GRANULAR RBAC',
  'AUDIT LOGS',
  'PAYROLL & PPH 21',
  'POINT OF SALE',
  'WAREHOUSE',
  'DELIVERY'
];

export function LandingPage({ isAuthenticated, onNavigate }: LandingPageProps) {
  const { theme, toggleTheme } = useTheme();
  const { locale, t } = useI18n();

  const [checks, setChecks] = useState({
    gps: true,
    qr: true,
    wifi: true,
    photo: false
  });
  const activeCount = Object.values(checks).filter(Boolean).length;

  const [seats, setSeats] = useState(5);
  const pricePerSeat = 15000;
  const estimatedMonthly = seats * pricePerSeat;
  const formattedPricePerSeat =
    locale === 'id' ? 'Rp 15.000' : 'Rp 15,000';
  const formattedMonthly = `Rp ${estimatedMonthly.toLocaleString(locale === 'id' ? 'id-ID' : 'en-US')}`;
  const trialMessage = encodeURIComponent(
    locale === 'id'
      ? `Halo Qubera, saya ingin mengajukan trial 14 hari untuk sekitar ${seats} pegawai.`
      : `Hello Qubera, I'd like to request a 14-day trial for around ${seats} employees.`
  );
  const trialWhatsappUrl = `https://wa.me/6285891851126?text=${trialMessage}`;

  const rootRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const marqueeTrackRef = useRef<HTMLDivElement>(null);
  const kineticSectionRef = useRef<HTMLElement>(null);
  const kineticPinRef = useRef<HTMLDivElement>(null);

  const statementWords = useMemo(() => t('landing.statementBody').split(/\s+/), [t]);

  useEffect(() => {
    if (!rootRef.current) return;

    const lenis = new Lenis({
      lerp: 0.08,
      smoothWheel: true
    });
    lenisRef.current = lenis;

    // Velocity-reactive marquee skew (callmelord / lenis.dev signature feel)
    const setMarqueeSkew = marqueeTrackRef.current
      ? gsap.quickTo(marqueeTrackRef.current, 'skewX', { duration: 0.35, ease: 'power3.out' })
      : null;

    const onLenisScroll = (e: Lenis) => {
      ScrollTrigger.update();
      if (setMarqueeSkew) {
        const clamped = Math.max(-5, Math.min(5, e.velocity * 0.14));
        setMarqueeSkew(clamped);
      }
    };
    lenis.on('scroll', onLenisScroll);

    const tickerCb = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerCb);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      // 1. Hairline top scroll progress bar
      if (progressBarRef.current) {
        gsap.fromTo(
          progressBarRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: rootRef.current,
              start: 'top top',
              end: 'bottom bottom',
              scrub: 0.2
            }
          }
        );
      }

      // 2. Hero entrance timeline (immediate on load — dhnn / motostack editorial reveal)
      const heroTl = gsap.timeline({ defaults: { ease: 'power4.out' } });
      heroTl
        .from('.hero-nav-pill', { y: -24, opacity: 0, duration: 0.7 })
        .from('.hero-title-word', { yPercent: 112, duration: 0.9, stagger: 0.09 }, '-=0.45')
        .from('.hero-fade', { y: 20, opacity: 0, duration: 0.65, stagger: 0.08 }, '-=0.55')
        .from('.hero-mockup-enter', { y: 42, opacity: 0, duration: 0.9 }, '-=0.45');

      // 3. Hero mockup 3D perspective flatten + floating callout counter-parallax
      gsap.fromTo(
        '.hero-mockup-tilt',
        { rotateX: 11, scale: 0.94, y: 0, transformPerspective: 1600, transformOrigin: '50% 0%' },
        {
          rotateX: 0,
          scale: 1,
          y: -16,
          ease: 'none',
          scrollTrigger: {
            trigger: '.hero-section',
            start: 'top top',
            end: 'bottom top',
            scrub: 0.8
          }
        }
      );

      gsap.fromTo(
        '.hero-callout-pill',
        { y: 24 },
        {
          y: -22,
          ease: 'none',
          scrollTrigger: {
            trigger: '.hero-section',
            start: 'top top',
            end: 'bottom top',
            scrub: 0.9
          }
        }
      );

      // 4. Editorial Statement word-by-word illumination scrub (lenis.dev signature)
      gsap.fromTo(
        '.statement-word',
        { opacity: 0.18 },
        {
          opacity: 1,
          stagger: 0.06,
          ease: 'none',
          scrollTrigger: {
            trigger: '.statement-section',
            start: 'top 78%',
            end: 'bottom 58%',
            scrub: 0.5
          }
        }
      );

      gsap.fromTo(
        '.statement-emblem',
        { scale: 0.82, rotate: -8, opacity: 0 },
        {
          scale: 1,
          rotate: 0,
          opacity: 1,
          ease: 'power3.out',
          duration: 0.9,
          scrollTrigger: {
            trigger: '.statement-section',
            start: 'top 75%'
          }
        }
      );

      // 5. Kinetic 4-Step Flow via gsap.matchMedia (zero narrow-screen bugs!)
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        if (!kineticSectionRef.current || !kineticPinRef.current) return;

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: kineticSectionRef.current,
            start: 'top top',
            end: '+=115%',
            pin: kineticPinRef.current,
            scrub: 0.8,
            anticipatePin: 1,
            invalidateOnRefresh: true
          }
        });

        tl.fromTo(
          '.kinetic-heading',
          { scale: 0.9, opacity: 0.5 },
          { scale: 1, opacity: 1, duration: 0.45, ease: 'power2.out' },
          0
        )
          .fromTo(
            '.kinetic-card-0',
            { x: -64, y: 44, scale: 0.9, opacity: 0 },
            { x: 0, y: 0, scale: 1, opacity: 1, duration: 0.5, ease: 'power3.out' },
            0.05
          )
          .fromTo(
            '.kinetic-card-1',
            { x: 64, y: 44, scale: 0.9, opacity: 0 },
            { x: 0, y: 0, scale: 1, opacity: 1, duration: 0.5, ease: 'power3.out' },
            0.14
          )
          .fromTo(
            '.kinetic-card-2',
            { x: -64, y: 56, scale: 0.9, opacity: 0 },
            { x: 0, y: 0, scale: 1, opacity: 1, duration: 0.5, ease: 'power3.out' },
            0.22
          )
          .fromTo(
            '.kinetic-card-3',
            { x: 64, y: 56, scale: 0.9, opacity: 0 },
            { x: 0, y: 0, scale: 1, opacity: 1, duration: 0.5, ease: 'power3.out' },
            0.3
          )
          .to('.kinetic-card-0', { y: -14, duration: 0.35, ease: 'none' }, 0.65)
          .to('.kinetic-card-1', { y: 14, duration: 0.35, ease: 'none' }, 0.65)
          .to('.kinetic-card-2', { y: -10, duration: 0.35, ease: 'none' }, 0.65)
          .to('.kinetic-card-3', { y: 10, duration: 0.35, ease: 'none' }, 0.65);
      });

      mm.add('(max-width: 1023px)', () => {
        gsap.from('.kinetic-card-mobile', {
          y: 28,
          opacity: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '#how-it-works',
            start: 'top 80%'
          }
        });
      });

      // 6. Bento cards stagger reveal
      gsap.from('.bento-card', {
        y: 44,
        opacity: 0,
        duration: 0.75,
        stagger: 0.1,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '#features',
          start: 'top 78%'
        }
      });

      // 7. Split Showcase Cards + internal mockup parallax
      gsap.utils.toArray<HTMLElement>('.split-reveal').forEach((card) => {
        gsap.from(card, {
          y: 52,
          opacity: 0,
          scale: 0.975,
          duration: 0.85,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: card,
            start: 'top 82%'
          }
        });
      });

      gsap.utils.toArray<HTMLElement>('.split-mockup-parallax').forEach((mock) => {
        gsap.fromTo(
          mock,
          { y: 26 },
          {
            y: -20,
            ease: 'none',
            scrollTrigger: {
              trigger: mock,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.7
            }
          }
        );
      });

      // 8. Modular ERP roadmap list stagger
      gsap.from('.erp-module-row', {
        x: 28,
        opacity: 0,
        duration: 0.6,
        stagger: 0.08,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '#modules',
          start: 'top 74%'
        }
      });

      // 9. Giant lowercase "qubera" wordmark scrub scale
      gsap.fromTo(
        '.wordmark-scrub',
        { scale: 0.82, opacity: 0.35 },
        {
          scale: 1.03,
          opacity: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: '.wordmark-section',
            start: 'top 85%',
            end: 'bottom 35%',
            scrub: 0.8
          }
        }
      );

      // 10. Monumental Footer wordmark sweep up
      gsap.fromTo(
        '.footer-wordmark',
        { yPercent: 28, opacity: 0.2 },
        {
          yPercent: 0,
          opacity: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: '.site-footer',
            start: 'top 85%',
            end: 'bottom bottom',
            scrub: 0.8
          }
        }
      );
    }, rootRef);

    // Refresh ScrollTrigger measurements once fonts load
    document.fonts?.ready.then(() => ScrollTrigger.refresh());

    return () => {
      ctx.revert();
      gsap.ticker.remove(tickerCb);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [statementWords]);

  function scrollToSection(id: string) {
    const el = document.querySelector(id);
    if (!el) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el as HTMLElement, { offset: -20, duration: 1.15 });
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
      {/* 1px Scroll Progress Hairline */}
      <div
        ref={progressBarRef}
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-50 h-[2px] origin-left scale-x-0 bg-foreground/75"
      />

      {/* Floating centered glass pill navbar */}
      <div className="fixed inset-x-0 top-4 z-40 flex justify-center px-4">
        <header className="hero-nav-pill flex items-center gap-1.5 sm:gap-3 rounded-full border border-border bg-background/88 px-3 py-1.5 backdrop-blur-md shadow-lg shadow-black/5 dark:shadow-black/50">
          <button
            type="button"
            onClick={() => {
              if (lenisRef.current) lenisRef.current.scrollTo(0, { duration: 1.1 });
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
              ...(SHOW_PRICING ? [{ id: '#pricing', label: t('landing.navPricing') }] : []),
              ...(!SHOW_PRICING ? [{ id: '#contact-sales', label: t('landing.navContact') }] : [])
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
        {/* 1. HERO — Live Three.js Monochrome Shader + GSAP Reveal + 1:1 Dashboard Mockup */}
        <section className="hero-section relative pt-28 pb-20 md:pt-36 md:pb-28 overflow-hidden">
          <ThreeField theme={theme} variant="hero" className="absolute inset-0 h-full w-full" />

          <div className="relative z-10 mx-auto max-w-6xl px-6">
            <div className="mx-auto max-w-4xl text-center space-y-4">
              <h1 className="text-5xl sm:text-7xl md:text-[84px] font-medium tracking-[-0.045em] leading-[1.03]">
                <span className="block">
                  <span className="inline-block overflow-hidden align-bottom pb-1">
                    <span className="hero-title-word inline-block">
                      {t('landing.heroTitleLead')}
                    </span>
                  </span>{' '}
                  <span className="inline-block overflow-hidden align-bottom pb-1">
                    <span className="hero-title-word inline-block font-serif-accent tracking-normal text-foreground">
                      {t('landing.heroTitleAccent')}
                    </span>
                  </span>
                </span>
                <span className="block overflow-hidden pb-1.5 mt-1 text-3xl sm:text-5xl md:text-[54px] font-normal tracking-[-0.035em] leading-[1.12] text-muted-foreground">
                  <span className="hero-title-word inline-block">
                    {t('landing.heroTitleSub')}
                  </span>
                </span>
              </h1>

              <p className="hero-fade mx-auto max-w-2xl text-sm sm:text-base text-muted-foreground leading-relaxed">
                {t('landing.heroDesc')}
              </p>

              <div className="hero-fade flex flex-wrap items-center justify-center gap-3 pt-2">
                <Button
                  type="button"
                  size="lg"
                  className="rounded-full px-6 gap-2"
                  onClick={() =>
                    isAuthenticated
                      ? onNavigate('/dashboard')
                      : onNavigate('/login', false, '?demo=1')
                  }
                >
                  <span>{isAuthenticated ? t('landing.ctaDashboard') : t('landing.pricingTryDemo')}</span>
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

            <div className="hero-mockup-enter relative mx-auto mt-14 max-w-5xl">
              <div className="hero-mockup-tilt will-change-transform">
                <DashboardMockup />
              </div>

              <div className="hero-callout-pill mt-5 md:mt-0 md:absolute md:-right-4 md:bottom-8 flex items-center gap-4 rounded-2xl border border-border bg-card/95 p-3.5 pl-4 backdrop-blur-md shadow-xl">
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

        {/* 2. VELOCITY-REACTIVE MARQUEE STRIP */}
        <section
          aria-hidden="true"
          className="border-y border-border bg-muted/25 py-4 overflow-hidden select-none"
        >
          <div ref={marqueeTrackRef} className="will-change-transform">
            <div className="animate-qubera-marquee flex w-max items-center gap-8 text-[11px] font-mono tracking-[0.18em] text-muted-foreground">
              {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((label, i) => (
                <span key={`${label}-${i}`} className="flex items-center gap-8 whitespace-nowrap">
                  <span>{label}</span>
                  <span className="size-1 rounded-full bg-foreground/30" />
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* 3. EDITORIAL STATEMENT — Word-by-Word Scroll Illumination */}
        <section className="statement-section mx-auto max-w-6xl px-6 py-24 md:py-32">
          <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] items-center">
            <p className="text-xl sm:text-2xl md:text-[28px] font-normal tracking-[-0.02em] leading-[1.48] text-foreground">
              {statementWords.map((word, idx) => (
                <span key={`${word}-${idx}`} className="statement-word inline-block mr-[0.28em]">
                  {word}
                </span>
              ))}
            </p>
            <div className="statement-emblem flex lg:justify-end items-center gap-4">
              <div className="flex h-14 w-28 items-center justify-center rounded-full border border-border bg-card shadow-sm">
                <QuberaLogo className="size-8" />
              </div>
              <span className="text-4xl sm:text-5xl font-medium tracking-[-0.04em]">
                {t('landing.statementBadge')}
              </span>
            </div>
          </div>
        </section>

        {/* 4. PINNED KINETIC 4-STEP FLOW (GSAP ScrollTrigger pin on lg+, clean grid on <lg) */}
        <section id="how-it-works" ref={kineticSectionRef} className="relative">
          <div
            ref={kineticPinRef}
            className="flex flex-col justify-center py-20 lg:py-0 lg:h-screen lg:pt-20 lg:pb-10"
          >
            <div className="relative mx-auto w-full max-w-6xl px-6 lg:min-h-[540px] flex flex-col justify-between gap-8 lg:gap-0">
              {/* Top pair (01 left, 02 right) */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[275px_1fr_275px] items-start order-2 lg:order-1">
                {steps.slice(0, 2).map((step, i) => {
                  const Icon = step.icon;
                  return (
                    <div
                      key={step.num}
                      className={`kinetic-card-${i} kinetic-card-mobile will-change-transform rounded-2xl border border-border bg-card p-5 shadow-md shadow-black/5 dark:shadow-black/40 ${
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

              {/* Centered Heading */}
              <div className="kinetic-heading pointer-events-none select-none text-center will-change-transform px-2 order-1 lg:order-2 lg:absolute lg:inset-0 lg:flex lg:flex-col lg:items-center lg:justify-center">
                <h2 className="text-4xl sm:text-6xl lg:text-[82px] font-medium tracking-[-0.045em] leading-[0.94] text-foreground">
                  {t('landing.kineticLead')}
                  <span className="block font-serif-accent tracking-normal text-muted-foreground">
                    {t('landing.kineticAccent')}
                  </span>
                </h2>
              </div>

              {/* Bottom pair (03 left, 04 right) */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[275px_1fr_275px] items-end order-3">
                {steps.slice(2, 4).map((step, i) => {
                  const Icon = step.icon;
                  return (
                    <div
                      key={step.num}
                      className={`kinetic-card-${i + 2} kinetic-card-mobile will-change-transform rounded-2xl border border-border bg-card p-5 shadow-md shadow-black/5 dark:shadow-black/40 ${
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

        {/* 5. ASYMMETRIC BENTO GRID */}
        <section id="features" className="mx-auto max-w-6xl px-6 py-20">
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="bento-card flex flex-col justify-between rounded-3xl border border-border bg-card p-6">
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

            <div className="bento-card flex flex-col justify-between rounded-3xl border border-border bg-card p-6">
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

            <div className="grid gap-4">
              <div className="bento-card rounded-3xl border border-border bg-card p-6 space-y-4">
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

              <div className="bento-card rounded-3xl border border-border bg-card p-6 space-y-4">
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

        {/* 6. SPLIT CARD — Current Focus: Smart Attendance */}
        <section className="mx-auto max-w-6xl px-6 py-8">
          <div className="split-reveal relative overflow-hidden rounded-3xl border border-border bg-primary text-primary-foreground p-8 md:p-12">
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
              <div className="split-mockup-parallax text-foreground will-change-transform">
                <DashboardMockup compact />
              </div>
            </div>
          </div>
        </section>

        {/* 7. SPLIT CARD — Modular ERP Roadmap */}
        <section id="modules" className="mx-auto max-w-6xl px-6 py-8">
          <div className="split-reveal relative overflow-hidden rounded-3xl border border-border bg-card p-8 md:p-12">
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
                      className={`erp-module-row flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 ${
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

        {/* 8. GIANT WORDMARK REVEAL over Three.js GLSL Field */}
        <section className="wordmark-section relative flex flex-col items-center justify-center py-28 md:py-40 overflow-hidden">
          <ThreeField theme={theme} variant="wordmark" className="absolute inset-0 h-full w-full" />
          <div className="wordmark-scrub relative z-10 text-center space-y-2 px-4 will-change-transform">
            <p className="text-xs font-medium tracking-wide text-muted-foreground">
              {t('landing.wordmarkEyebrow')}
            </p>
            <p className="text-[19vw] sm:text-[15vw] md:text-[152px] font-semibold tracking-[-0.06em] leading-none">
              qubera
            </p>
          </div>
        </section>

        {/* 9. PRICING SECTION — Hidden in B2B mode (code preserved behind SHOW_PRICING flag) */}
        {SHOW_PRICING && (
        <section id="pricing" className="mx-auto max-w-6xl px-6 pb-20">
          <div className="split-reveal relative overflow-hidden rounded-3xl border border-border bg-card p-8 md:p-12">
            <div className="relative grid gap-10 lg:grid-cols-[0.88fr_1.12fr] items-center">
              <div className="space-y-5">
                <Badge variant="outline" className="rounded-full text-[11px]">
                  {t('landing.pricingEyebrow')}
                </Badge>
                <h2 className="text-3xl sm:text-4xl font-medium tracking-[-0.03em] leading-[1.1]">
                  {t('landing.pricingTitle')}
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t('landing.pricingDesc')}
                </p>

                <ul className="grid gap-2.5 pt-1 sm:grid-cols-2 lg:grid-cols-1">
                  {[
                    t('landing.pricingFeature1'),
                    t('landing.pricingFeature2'),
                    t('landing.pricingFeature3'),
                    t('landing.pricingFeature4'),
                    t('landing.pricingFeature5')
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-xs text-foreground/90">
                      <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                        <Check className="size-2.5" />
                      </span>
                      <span className="leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Button
                    type="button"
                    size="lg"
                    className="rounded-full px-7 gap-2"
                    onClick={() =>
                      isAuthenticated
                        ? onNavigate('/dashboard')
                        : onNavigate('/login', false, '?demo=1')
                    }
                  >
                    <span>{t('landing.pricingTryDemo')}</span>
                    <ArrowRight className="size-4" />
                  </Button>
                  <Button
                    asChild
                    size="lg"
                    variant="outline"
                    className="rounded-full px-7 gap-2"
                  >
                    <a
                      href={trialWhatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="wa.me/6285891851126"
                    >
                      <MessageCircle className="size-4" />
                      <span>{t('landing.pricingAskTrial')}</span>
                    </a>
                  </Button>
                </div>
              </div>

              {/* Per-Seat Pricing Card + Live Estimator */}
              <div className="rounded-2xl border border-border bg-background p-6 md:p-8 space-y-6 shadow-sm">
                <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-border pb-6">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="text-4xl sm:text-5xl font-semibold tracking-[-0.04em] tabular-nums">
                      {formattedPricePerSeat}
                    </span>
                    <span className="text-xs sm:text-sm text-muted-foreground">
                      {t('landing.pricingPerSeat')}
                    </span>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <label
                      htmlFor="qubera-seat-slider"
                      className="text-xs font-medium text-muted-foreground"
                    >
                      {t('landing.pricingEstimatorLabel')}
                    </label>
                    <span className="rounded-full border border-border bg-muted px-3 py-1 font-mono text-xs font-medium tabular-nums">
                      {seats} {t('landing.pricingSeatsUnit')}
                    </span>
                  </div>

                  <input
                    id="qubera-seat-slider"
                    type="range"
                    min={5}
                    max={100}
                    step={1}
                    value={seats}
                    onChange={(e) => setSeats(Number(e.target.value))}
                    className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-secondary [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-background [&::-webkit-slider-thumb]:shadow-sm [&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-primary [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-background"
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    {[5, 15, 30, 50, 100].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setSeats(preset)}
                        className={`rounded-full border px-3 py-1 font-mono text-[11px] tabular-nums transition-colors cursor-pointer ${
                          seats === preset
                            ? 'border-foreground bg-primary text-primary-foreground'
                            : 'border-border bg-card text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-card p-5 space-y-1.5">
                  <p className="text-xs text-muted-foreground">
                    {t('landing.pricingMonthlyLabel')}
                  </p>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-3xl font-semibold tracking-[-0.03em] tabular-nums">
                      {formattedMonthly}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {seats} × {formattedPricePerSeat} {t('landing.pricingPerMonthSuffix')}
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-muted-foreground">
                  {t('landing.pricingNote')}
                </p>
              </div>
            </div>
          </div>
        </section>
        )}

        {/* B2B CONTACT SALES SECTION — Shown while pricing is hidden */}
        {!SHOW_PRICING && (
          <section id="contact-sales" className="mx-auto max-w-6xl px-6 pb-20">
            <div className="split-reveal relative overflow-hidden rounded-3xl border border-border bg-card p-8 md:p-12">
              <div className="mx-auto max-w-2xl text-center space-y-5">
                <Badge variant="outline" className="rounded-full text-[11px]">
                  {t('landing.b2bEyebrow')}
                </Badge>
                <h2 className="text-3xl sm:text-4xl font-medium tracking-[-0.03em] leading-[1.1]">
                  {t('landing.b2bTitle')}
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t('landing.b2bDesc')}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <Button asChild size="lg" className="rounded-full px-7 gap-2">
                    <a
                      href={trialWhatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="wa.me/6285891851126"
                    >
                      <MessageCircle className="size-4" />
                      <span>{t('landing.b2bWhatsappCta')}</span>
                    </a>
                  </Button>
                  <Button
                    type="button"
                    size="lg"
                    variant="outline"
                    className="rounded-full px-7 gap-2"
                    onClick={() =>
                      isAuthenticated
                        ? onNavigate('/dashboard')
                        : onNavigate('/login', false, '?demo=1')
                    }
                  >
                    <span>{t('landing.pricingTryDemo')}</span>
                    <ArrowRight className="size-4" />
                  </Button>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* 10. MONUMENTAL FOOTER */}
      <footer className="site-footer relative overflow-hidden border-t border-border pt-14">
        <div className="relative mx-auto max-w-6xl px-6">
          <div className="flex flex-wrap items-start justify-between gap-8 pb-12">
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground">{t('landing.footerEyebrow')}</p>
              <p className="text-2xl sm:text-3xl font-medium tracking-tight">
                {t('landing.footerContact')}
              </p>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <Button asChild size="sm" className="rounded-full px-4 text-xs">
                  <a
                    href="https://wa.me/6285891851126"
                    target="_blank"
                    rel="noopener noreferrer"
                    title="wa.me/6285891851126"
                  >
                    <MessageCircle className="size-3.5" />
                    <span>{t('landing.footerWhatsapp')}</span>
                  </a>
                </Button>
                <Button asChild size="sm" variant="outline" className="rounded-full px-4 text-xs">
                  <a
                    href="mailto:mikailasada@gmail.com"
                    title="mikailasada@gmail.com"
                  >
                    <Mail className="size-3.5" />
                    <span>{t('landing.footerEmail')}</span>
                  </a>
                </Button>
              </div>
              <div className="flex flex-wrap gap-5 pt-2 text-xs text-muted-foreground">
                {[
                  { id: '#features', label: t('landing.navFeatures') },
                  { id: '#how-it-works', label: t('landing.navHowItWorks') },
                  { id: '#modules', label: t('landing.navModules') },
                  ...(SHOW_PRICING ? [{ id: '#pricing', label: t('landing.navPricing') }] : []),
                  ...(!SHOW_PRICING ? [{ id: '#contact-sales', label: t('landing.navContact') }] : [])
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
          className="footer-wordmark will-change-transform relative select-none text-center text-[20vw] font-semibold tracking-[-0.06em] leading-[0.95] pb-6 bg-gradient-to-b from-foreground via-foreground/85 to-foreground/30 bg-clip-text text-transparent"
        >
          QUBERA
        </p>
      </footer>
    </div>
  );
}
