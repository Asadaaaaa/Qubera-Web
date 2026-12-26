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
 * Pure monochrome flowing horizontal wave ribbons (Three.js GLSL).
 * Renders 20 razor-sharp anti-aliased parallel horizontal sine waves with:
 * - continuous traveling wave motion
 * - subtle traveling light sheen along crests
 * - smooth cursor displacement
 * - scroll-linked phase & parallax drift
 * Zero cellular/topographic blobs — strictly clean parallel horizontal waves.
 */
const FRAGMENT_SHADER = `
  precision highp float;

  uniform float uTime;
  uniform float uScroll;
  uniform float uIsDark;
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform float uFlip;

  varying vec2 vUv;

  void main() {
    vec2 uv = vUv;
    float x = mix(uv.x, 1.0 - uv.x, uFlip);
    float y = uv.y;

    // Gentle cursor influence (vertical lift near pointer)
    float dx = uv.x - uMouse.x;
    float dy = uv.y - uMouse.y;
    float distSq = dx * dx + dy * dy;
    float cursorPull = exp(-distSq * 7.5) * 0.045 * sin(uTime * 1.4 - sqrt(distSq) * 8.0);

    float accum = 0.0;
    const int LINE_COUNT = 20;

    for (int i = 0; i < LINE_COUNT; i++) {
      float fi = float(i);
      float t = fi / float(LINE_COUNT - 1);

      // Base vertical band spanning cleanly across the section
      float yBase = mix(0.06, 0.90, t);

      // Smooth parallel horizontal traveling wave with subtle fan/ribbon spread
      float phase = t * 1.9 + uScroll * 1.35;
      float wave1 = sin(x * 4.4 - uTime * 0.55 + phase) * (0.065 + sin(t * 3.14159) * 0.045);
      float wave2 = cos(x * 2.15 + uTime * 0.34 - phase * 0.65) * 0.032;
      float wave3 = sin(x * 7.2 - uTime * 0.25 + fi * 0.18) * 0.008;

      // Diagonal ribbon sweep matching the classic flowing horizontal curve silhouette
      float sweep = (x - 0.5) * mix(0.22, -0.14, t);
      float yLine = yBase + wave1 + wave2 + wave3 + sweep + cursorPull * (0.4 + sin(t * 3.14159) * 0.6);

      // Pixel-sharp anti-aliased horizontal stroke
      float d = abs(y - yLine);
      float thickness = 0.0018 + sin(t * 3.14159) * 0.0007;
      float feather = 0.0022;
      float stroke = 1.0 - smoothstep(thickness, thickness + feather, d);

      // Stronger opacity in middle ribbons, tapering softly at top & bottom
      float bandWeight = 0.24 + sin(t * 3.14159) * 0.76;

      // Subtle traveling shimmer gliding horizontally along the wave ribbon
      float shimmerPos = fract(uTime * 0.10 - t * 0.045);
      float shimmer = exp(-pow((x - shimmerPos) * 5.2, 2.0)) * 0.45;

      accum += stroke * bandWeight * (0.72 + shimmer);
    }

    // Soft horizontal & vertical edge fades so ribbons dissolve into the background
    float edgeX = smoothstep(0.0, 0.14, uv.x) * smoothstep(1.0, 0.86, uv.x);
    float edgeY = smoothstep(0.0, 0.14, uv.y) * smoothstep(1.0, 0.84, uv.y);

    float alpha = clamp(accum, 0.0, 1.0) * edgeX * edgeY * mix(0.24, 0.34, uIsDark);

    // Pure Vercel monochrome ink (silver/white on obsidian, soft slate on light)
    vec3 ink = mix(vec3(0.08, 0.08, 0.10), vec3(0.95, 0.95, 0.98), uIsDark);
    gl_FragColor = vec4(ink, alpha);
  }
`;

export function ThreeField({ theme, variant = 'hero', className = '' }: ThreeFieldProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setFallback(true);
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance'
      });
    } catch {
      setFallback(true);
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const uniforms = {
      uTime: { value: variant === 'wordmark' ? 6.0 : 0.0 },
      uScroll: { value: 0.0 },
      uIsDark: { value: theme === 'dark' ? 1.0 : 0.0 },
      uFlip: { value: variant === 'wordmark' ? 1.0 : 0.0 },
      uResolution: {
        value: new THREE.Vector2(container.clientWidth || 1280, container.clientHeight || 720)
      },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) }
    };

    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      transparent: true,
      depthWrite: false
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
      uniforms.uResolution.value.set(w, h);
    };
    resize();

    const targetMouse = { x: 0.5, y: 0.5 };
    const handlePointerMove = (e: PointerEvent) => {
      targetMouse.x = e.clientX / Math.max(window.innerWidth, 1);
      targetMouse.y = 1.0 - e.clientY / Math.max(window.innerHeight, 1);
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    let rafId = 0;
    const clock = new THREE.Clock();
    const renderLoop = () => {
      const elapsed = clock.getElapsedTime();
      uniforms.uTime.value = (variant === 'wordmark' ? 6.0 : 0.0) + elapsed;
      uniforms.uScroll.value = window.scrollY / Math.max(window.innerHeight, 1);
      uniforms.uMouse.value.x += (targetMouse.x - uniforms.uMouse.value.x) * 0.06;
      uniforms.uMouse.value.y += (targetMouse.y - uniforms.uMouse.value.y) * 0.06;
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(renderLoop);
    };
    rafId = requestAnimationFrame(renderLoop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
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
