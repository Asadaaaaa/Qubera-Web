import { useId, useMemo } from 'react';

interface ContourWaveProps {
  className?: string;
  lines?: number;
  flip?: boolean;
}

export function ContourWave({ className = '', lines = 16, flip = false }: ContourWaveProps) {
  const gradId = `qubera-contour-${useId().replace(/:/g, '')}`;
  const paths = useMemo(() => {
    return Array.from({ length: lines }, (_, i) => {
      const t = i / (lines - 1);
      const yOffset = t * 180;
      const amp = 48 + t * 52;
      const phase = t * 120;
      const d = `M -80 ${220 + yOffset} C ${140 + phase} ${60 + yOffset - amp}, ${360 - phase * 0.4} ${360 + yOffset - amp * 0.7}, ${580 + phase * 0.3} ${170 + yOffset} S ${920 - phase * 0.5} ${320 + yOffset}, 1160 ${140 + yOffset}`;
      return {
        id: i,
        d,
        opacity: 0.14 + Math.sin(t * Math.PI) * 0.48
      };
    });
  }, [lines]);

  return (
    <svg
      viewBox="0 0 1080 560"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={`pointer-events-none select-none ${flip ? 'scale-x-[-1]' : ''} ${className}`}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6366f1" />
          <stop offset="50%" stopColor="#818cf8" />
          <stop offset="100%" stopColor="#4338ca" />
        </linearGradient>
      </defs>
      {paths.map((p) => (
        <path
          key={p.id}
          d={p.d}
          stroke={`url(#${gradId})`}
          strokeWidth="1.25"
          strokeOpacity={p.opacity}
        />
      ))}
    </svg>
  );
}
