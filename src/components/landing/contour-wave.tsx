import { useMemo } from 'react';

interface ContourWaveProps {
  className?: string;
  lines?: number;
  flip?: boolean;
}

export function ContourWave({ className = '', lines = 18, flip = false }: ContourWaveProps) {
  const paths = useMemo(() => {
    return Array.from({ length: lines }, (_, i) => {
      const t = i / (lines - 1);
      const yOffset = t * 190;
      const amp = 46 + t * 54;
      const phase = t * 115;
      const d = `M -80 ${220 + yOffset} C ${140 + phase} ${60 + yOffset - amp}, ${360 - phase * 0.4} ${360 + yOffset - amp * 0.7}, ${580 + phase * 0.3} ${170 + yOffset} S ${920 - phase * 0.5} ${320 + yOffset}, 1160 ${140 + yOffset}`;
      return {
        id: i,
        d,
        opacity: 0.05 + Math.sin(t * Math.PI) * 0.16
      };
    });
  }, [lines]);

  return (
    <svg
      viewBox="0 0 1080 560"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={`pointer-events-none select-none text-foreground ${flip ? 'scale-x-[-1]' : ''} ${className}`}
    >
      {paths.map((p) => (
        <path
          key={p.id}
          d={p.d}
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity={p.opacity}
        />
      ))}
    </svg>
  );
}
