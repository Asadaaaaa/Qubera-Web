import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ContourWave } from '@/components/landing/contour-wave';

interface ThreeFieldProps {
  theme: 'light' | 'dark';
  variant?: 'hero' | 'wordmark';
  className?: string;
}

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

/**
 * Pure monochrome slow-flowing horizontal silk wave ribbons (Three.js GLSL).
 * Performance-tuned:
 * - 18 parallel anti-aliased ribbons (2 harmonics, zero pow()/dead uniforms)
 * - IntersectionObserver + visibilitychange auto-pause when off-screen or hidden
 * - DPR capped to 1.0 and antialias: false (shader smoothsteps edges natively)
 * - Calm, slow editorial flow matching lenis.dev / Vercel aesthetics
 */
const FRAGMENT_SHADER = `
  precision highp float;

  uniform float uTime;
  uniform float uScroll;
  uniform float uIsDark;
  uniform vec2 uMouse;
  uniform float uFlip;

  varying vec2 vUv;

  void main() {
    vec2 uv = vUv;
    float x = mix(uv.x, 1.0 - uv.x, uFlip);
    float y = uv.y;

    // Gentle cursor ripple (smoothly feathered to 0 at boundary, skipped when far away)
    float dx = uv.x - uMouse.x;
    float dy = uv.y - uMouse.y;
    float distSq = dx * dx + dy * dy;
    float cursorPull = 0.0;
    if (distSq < 0.25) {
      float falloff = 1.0 - smoothstep(0.02, 0.25, distSq);
      cursorPull = falloff * exp(-distSq * 6.0) * 0.052 * sin(uTime * 0.9 - sqrt(distSq) * 9.0);
    }

    float accum = 0.0;
    const int LINE_COUNT = 18;

    for (int i = 0; i < LINE_COUNT; i++) {
      float fi = float(i);
      float t = fi / float(LINE_COUNT - 1);
      float arch = sin(t * 3.14159);

      float yBase = mix(0.06, 0.92, t);

      // Slow, serene traveling horizontal waves (2 harmonics)
      float phase = t * 2.2 + uScroll * 1.4;
      float wave1 = sin(x * 4.0 - uTime * 0.48 + phase) * (0.068 + arch * 0.044);
      float wave2 = cos(x * 2.15 + uTime * 0.28 - phase * 0.65) * 0.032;

      float sweep = (x - 0.5) * mix(0.22, -0.15, t);
      float yLine = yBase + wave1 + wave2 + sweep + cursorPull * (0.45 + arch * 0.55);

      float d = abs(y - yLine);
      float thickness = 0.0018 + arch * 0.0008;
      float stroke = 1.0 - smoothstep(thickness, thickness + 0.0028, d);

      float bandWeight = 0.28 + arch * 0.72;

      // Slow gliding shimmer pulses (multiplication instead of pow())
      float s1 = fract(uTime * 0.08 - t * 0.045);
      float s2 = fract(uTime * 0.055 + t * 0.03 + 0.5);
      float d1 = (x - s1) * 4.8;
      float d2 = (x - s2) * 6.0;
      float shimmer = exp(-(d1 * d1)) * 0.75 + exp(-(d2 * d2)) * 0.4;

      accum += stroke * bandWeight * (0.60 + shimmer);
    }

    // Soft horizontal & vertical edge fade
    float edgeX = smoothstep(0.0, 0.10, uv.x) * smoothstep(1.0, 0.90, uv.x);
    float edgeY = smoothstep(0.0, 0.10, uv.y) * smoothstep(1.0, 0.88, uv.y);

    float alpha = clamp(accum, 0.0, 1.0) * edgeX * edgeY * mix(0.30, 0.48, uIsDark);

    vec3 ink = mix(vec3(0.08, 0.08, 0.10), vec3(0.96, 0.96, 0.99), uIsDark);
    gl_FragColor = vec4(ink, alpha);
  }
`;

export function ThreeField({ theme, variant = 'hero', className = '' }: ThreeFieldProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'default'
      });
    } catch {
      setFallback(true);
      return;
    }

    // Fullscreen smoothstepped shader needs no MSAA or 2x DPR (cuts pixel fill rate up to 4x)
    renderer.setPixelRatio(1);
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const initialTime = variant === 'wordmark' ? 6.0 : 0.0;
    const uniforms = {
      uTime: { value: initialTime },
      uScroll: { value: 0.0 },
      uIsDark: { value: theme === 'dark' ? 1.0 : 0.0 },
      uFlip: { value: variant === 'wordmark' ? 1.0 : 0.0 },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) }
    };

    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      transparent: true,
      depthWrite: false,
      depthTest: false
    });
    materialRef.current = material;

    const geometry = new THREE.PlaneGeometry(2, 2);
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    container.appendChild(renderer.domElement);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';

    const resize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      renderer.render(scene, camera);
    };

    let scrollRatio = window.scrollY / Math.max(window.innerHeight, 1);
    const handleScroll = () => {
      scrollRatio = window.scrollY / Math.max(window.innerHeight, 1);
    };

    const targetMouse = { x: 0.5, y: 0.5 };
    const handlePointerMove = (e: PointerEvent) => {
      targetMouse.x = e.clientX / Math.max(window.innerWidth, 1);
      targetMouse.y = 1.0 - e.clientY / Math.max(window.innerHeight, 1);
    };

    let inView = variant === 'hero';
    let docVisible = !document.hidden;
    let rafId = 0;
    let elapsed = initialTime;
    let lastTimestamp = performance.now();

    const renderFrame = (now: number) => {
      rafId = 0;
      if (!inView || !docVisible) return;

      const dt = Math.min((now - lastTimestamp) * 0.001, 0.05);
      lastTimestamp = now;
      elapsed += dt;

      uniforms.uTime.value = elapsed;
      uniforms.uScroll.value += (scrollRatio - uniforms.uScroll.value) * 0.1;
      uniforms.uMouse.value.x += (targetMouse.x - uniforms.uMouse.value.x) * 0.05;
      uniforms.uMouse.value.y += (targetMouse.y - uniforms.uMouse.value.y) * 0.05;
      renderer.render(scene, camera);

      rafId = requestAnimationFrame(renderFrame);
    };

    const syncLoop = () => {
      if (inView && docVisible && rafId === 0) {
        lastTimestamp = performance.now();
        rafId = requestAnimationFrame(renderFrame);
      } else if ((!inView || !docVisible) && rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        inView = entry.isIntersecting;
        syncLoop();
      },
      { rootMargin: '120px 0px' }
    );
    observer.observe(container);

    const handleVisibility = () => {
      docVisible = !document.hidden;
      syncLoop();
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    resize();
    syncLoop();

    return () => {
      observer.disconnect();
      if (rafId !== 0) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('visibilitychange', handleVisibility);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      materialRef.current = null;
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [variant]);

  useEffect(() => {
    if (materialRef.current?.uniforms.uIsDark) {
      materialRef.current.uniforms.uIsDark.value = theme === 'dark' ? 1.0 : 0.0;
    }
  }, [theme]);

  if (fallback) {
    return (
      <ContourWave
        flip={variant === 'wordmark'}
        className={`h-full w-full ${className}`}
      />
    );
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none select-none overflow-hidden ${className}`}
    />
  );
}
