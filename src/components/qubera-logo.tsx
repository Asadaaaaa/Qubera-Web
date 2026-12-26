interface QuberaLogoProps {
  className?: string;
  alt?: string;
  /**
   * When true, swaps polarity so the mark stays visible on an inverted surface
   * (e.g., white logo on light-mode black badge, black logo on dark-mode white badge).
   */
  inverted?: boolean;
}

export function QuberaLogo({
  className = 'size-6',
  alt = 'Qubera',
  inverted = false
}: QuberaLogoProps) {
  if (inverted) {
    return (
      <>
        <img
          src="/logos/qubera-light.png"
          alt={alt}
          className={`object-contain block dark:hidden ${className}`}
        />
        <img
          src="/logos/qubera-dark.png"
          alt={alt}
          className={`object-contain hidden dark:block ${className}`}
        />
      </>
    );
  }

  return (
    <>
      <img
        src="/logos/qubera-dark.png"
        alt={alt}
        className={`object-contain block dark:hidden ${className}`}
      />
      <img
        src="/logos/qubera-light.png"
        alt={alt}
        className={`object-contain hidden dark:block ${className}`}
      />
    </>
  );
}
