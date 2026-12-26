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
 * Pure monochrome animated horizontal silk wave ribbons (Three.js GLSL).
 * 24 anti-aliased parallel horizontal waves with clearly visible traveling flow,
 * gliding silver crest shimmer, cursor displacement, and scroll phase shift.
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

    // Responsive cursor wave ripple
    float dx = uv.x - uMouse.x;
    float dy = uv.y - uMouse.y;
    float distSq = dx * dx + dy * dy;
    float cursorPull = exp(-distSq * 6.5) * 0.068 * sin(uTime * 2.2 - sqrt(distSq) * 10.0);

    float accum = 0.0;
    const int LINE_COUNT = 24;

    for (int i = 0; i < LINE_COUNT; i++) {
      float fi = float(i);
      float t = fi / float(LINE_COUNT - 1);

      float yBase = mix(0.05, 0.92, t);

      // Clearly visible traveling horizontal wave motion
      float phase = t * 2.3 + uScroll * 1.9;
      float wave1 = sin(x * 4.2 - uTime * 1.35 + phase) * (0.072 + sin(t * 3.14159) * 0.048);
      float wave2 = cos(x * 2.3 + uTime * 0.78 - phase * 0.7) * 0.036;
      float wave3 = sin(x * 6.8 - uTime * 0.95 + fi * 0.22) * 0.011;

      float sweep = (x - 0.5) * mix(0.24, -0.16, t);
      float yLine = yBase + wave1 + wave2 + wave3 + sweep + cursorPull * (0.45 + sin(t * 3.14159) * 0.55);

      float d = abs(y - yLine);
      float thickness = 0.0017 + sin(t * 3.14159) * 0.0008;
      float feather = 0.0024;
      float stroke = 1.0 - smoothstep(thickness, thickness + feather, d);

      float bandWeight = 0.28 + sin(t * 3.14159) * 0.72;

      // Two gliding shimmer pulses traveling across each ribbon
      float s1 = fract(uTime * 0.22 - t * 0.045);
      float s2 = fract(uTime * 0.16 + t * 0.03 + 0.5);
      float shimmer =
        exp(-pow((x - s1) * 4.8, 2.0)) * 0.85 +
        exp(-pow((x - s2) * 6.0, 2.0)) * 0.45;

      accum += stroke * bandWeight * (0.58 + shimmer);
    }

    // Soft horizontal & vertical edge fade
    float edgeX = smoothstep(0.0, 0.10, uv.x) * smoothstep(1.0, 0.90, uv.x);
    float edgeY = smoothstep(0.0, 0.10, uv.y) * smoothstep(1.0, 0.88, uv.y);

    float alpha = clamp(accum, 0.0, 1.0) * edgeX * edgeY * mix(0.32, 0.54, uIsDark);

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
    const startTime = performance.now();
    const renderLoop = (now: number) => {
      const elapsed = (now - startTime) * 0.001;
      uniforms.uTime.value = (variant === 'wordmark' ? 6.0 : 0.0) + elapsed;
      uniforms.uScroll.value = window.scrollY / Math.max(window.innerHeight, 1);
      uniforms.uMouse.value.x += (targetMouse.x - uniforms.uMouse.value.x) * 0.08;
      uniforms.uMouse.value.y += (targetMouse.y - uniforms.uMouse.value.y) * 0.08;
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
