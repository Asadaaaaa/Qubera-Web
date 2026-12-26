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
 * Pure monochrome topographic contour field (Vercel aesthetic).
 * Uses domain-warped trigonometric waves rendered as razor-sharp anti-aliased
 * silver contour ribbons that ripple softly with cursor & scroll position.
 */
const FRAGMENT_SHADER = `
  precision highp float;

  uniform float uTime;
  uniform float uScroll;
  uniform float uIsDark;
  uniform vec2 uResolution;
  uniform vec2 uMouse;

  varying vec2 vUv;

  float field(vec2 p, float t) {
    float wave = 0.0;
    wave += sin(p.x * 1.45 + t * 0.45 + cos(p.y * 1.15 - t * 0.28) * 1.4);
    wave += cos(p.y * 1.85 - t * 0.34 + sin(p.x * 0.9 + t * 0.22) * 1.15) * 0.65;
    wave += sin((p.x + p.y) * 1.1 + t * 0.2) * 0.35;
    return wave;
  }

  void main() {
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    vec2 p = (vUv - 0.5) * aspect * 3.1;

    // Gentle scroll depth drift
    p.y -= uScroll * 0.85;

    // Soft organic ripple following cursor
    vec2 m = (uMouse - 0.5) * aspect * 3.1;
    float dMouse = length(p - vec2(m.x, m.y - uScroll * 0.85));
    float ripple = exp(-dMouse * 1.35) * 0.42 * sin(dMouse * 5.0 - uTime * 2.2);
    p += normalize(p - m + 0.001) * ripple * 0.25;

    float v = field(p, uTime);
    float density = 4.6;
    float contour = abs(fract(v * density) - 0.5);
    float line = 1.0 - smoothstep(0.012, 0.055, contour);

    // Subtle radial edge vignette so lines dissolve cleanly into canvas
    float radial = smoothstep(1.38, 0.22, length((vUv - vec2(0.5, 0.48)) * vec2(1.15, 1.35)));
    float alpha = line * radial * mix(0.14, 0.22, uIsDark);

    // Atmospheric monochrome core sheen
    float sheen = smoothstep(1.05, 0.0, length((vUv - vec2(0.5, 0.12)) * vec2(1.1, 1.8)));
    alpha += sheen * mix(0.025, 0.055, uIsDark);

    vec3 ink = mix(vec3(0.05, 0.05, 0.06), vec3(0.96, 0.96, 0.98), uIsDark);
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

    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const uniforms = {
      uTime: { value: variant === 'wordmark' ? 12.0 : 0.0 },
      uScroll: { value: 0.0 },
      uIsDark: { value: theme === 'dark' ? 1.0 : 0.0 },
      uResolution: { value: new THREE.Vector2(container.clientWidth || 1280, container.clientHeight || 720) },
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
      uniforms.uTime.value = (variant === 'wordmark' ? 12.0 : 0.0) + elapsed * 0.72;
      uniforms.uScroll.value = window.scrollY / Math.max(window.innerHeight, 1);
      uniforms.uMouse.value.x += (targetMouse.x - uniforms.uMouse.value.x) * 0.05;
      uniforms.uMouse.value.y += (targetMouse.y - uniforms.uMouse.value.y) * 0.05;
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

  // Smoothly update dark/light polarity without recreating WebGL context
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
