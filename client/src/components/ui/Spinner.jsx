import React from 'react';

/**
 * Enhanced multi-variant Spinner & Loader Component.
 * Supports Circular Rings, Dots/Pulse, Progress/Gauge, and Skeleton Shimmers.
 *
 * @param {string} variant - 'border-ring' | 'dashed-circle' | 'dual-ring' | 'dots-pulse' | 'pulsing-circle' | 'radar-ripple' | 'radial-progress' | 'fill-circle' | 'skeleton'
 * @param {string} size - 'sm' | 'md' | 'lg' | 'xl' (default 'md')
 * @param {string} color - CSS/Tailwind hex or color class for main accent (default '#059669' / emerald)
 * @param {string} bgColor - CSS/Tailwind background/track color (default '#a7f3d0')
 * @param {number} progress - Progress percentage (0-100) for progress/gauge variants
 * @param {string} className - Extra container styling
 * @param {string} label - Screen reader accessible label
 */
const Spinner = ({
  variant = 'border-ring',
  size = 'md',
  color = '#059669', // Emerald-600 default
  bgColor = '#a7f3d0', // Emerald-200 default
  progress = 45,
  className = '',
  label = 'Loading...',
}) => {
  // Dimension maps
  const pxSizes = {
    sm: 16,
    md: 24,
    lg: 40,
    xl: 64,
  };

  const currentPx = pxSizes[size] || pxSizes.md;

  // 1. Circular / Ring: Border Ring (Default)
  if (variant === 'border-ring' || variant === 'spinner') {
    const sizeClasses = {
      sm: 'w-4 h-4 border-2',
      md: 'w-6 h-6 border-2',
      lg: 'w-10 h-10 border-[3px]',
      xl: 'w-16 h-16 border-4',
    };
    return (
      <div role="status" aria-label={label} className={`inline-flex items-center justify-center ${className}`}>
        <div
          className={`${sizeClasses[size] || sizeClasses.md} rounded-full border-solid animate-spin`}
          style={{
            borderColor: bgColor.startsWith('#') || bgColor.startsWith('rgb') ? bgColor : undefined,
            borderTopColor: color.startsWith('#') || color.startsWith('rgb') ? color : undefined,
          }}
        />
        <span className="sr-only">{label}</span>
      </div>
    );
  }

  // 2. Circular / Ring: Dashed / Segmented Circle
  if (variant === 'dashed-circle') {
    return (
      <div role="status" aria-label={label} className={`inline-flex items-center justify-center ${className}`}>
        <svg
          width={currentPx}
          height={currentPx}
          viewBox="0 0 50 50"
          className="animate-spin"
        >
          <circle
            cx="25"
            cy="25"
            r="20"
            fill="none"
            stroke={bgColor}
            strokeWidth="4"
            strokeDasharray="4 4"
          />
          <circle
            cx="25"
            cy="25"
            r="20"
            fill="none"
            stroke={color}
            strokeWidth="4"
            strokeDasharray="10 15"
            strokeLinecap="round"
          />
        </svg>
        <span className="sr-only">{label}</span>
      </div>
    );
  }

  // 3. Circular / Ring: Dual Ring (Concentric, opposite rotations)
  if (variant === 'dual-ring') {
    return (
      <div role="status" aria-label={label} className={`relative inline-flex items-center justify-center ${className}`}>
        <svg
          width={currentPx}
          height={currentPx}
          viewBox="0 0 50 50"
          className="animate-spin"
        >
          <circle
            cx="25"
            cy="25"
            r="20"
            fill="none"
            stroke={color}
            strokeWidth="3"
            strokeDasharray="30 15"
          />
        </svg>
        <svg
          width={currentPx * 0.6}
          height={currentPx * 0.6}
          viewBox="0 0 50 50"
          className="absolute animate-spin [animation-direction:reverse]"
        >
          <circle
            cx="25"
            cy="25"
            r="18"
            fill="none"
            stroke={bgColor}
            strokeWidth="4"
            strokeDasharray="25 25"
          />
        </svg>
        <span className="sr-only">{label}</span>
      </div>
    );
  }

  // 4. Dots & Pulse: Three-Dot Pulse / Bouncing Balls
  if (variant === 'dots-pulse' || variant === 'bouncing-dots') {
    const dotSize = Math.max(4, Math.floor(currentPx / 3));
    return (
      <div role="status" aria-label={label} className={`inline-flex items-center gap-1.5 ${className}`}>
        <span
          className="rounded-full animate-bounce [animation-delay:-0.3s]"
          style={{ width: dotSize, height: dotSize, backgroundColor: color }}
        />
        <span
          className="rounded-full animate-bounce [animation-delay:-0.15s]"
          style={{ width: dotSize, height: dotSize, backgroundColor: color }}
        />
        <span
          className="rounded-full animate-bounce"
          style={{ width: dotSize, height: dotSize, backgroundColor: color }}
        />
        <span className="sr-only">{label}</span>
      </div>
    );
  }

  // 5. Dots & Pulse: Pulsing Circle
  if (variant === 'pulsing-circle') {
    return (
      <div role="status" aria-label={label} className={`relative inline-flex items-center justify-center ${className}`}>
        <span
          className="absolute rounded-full animate-ping opacity-75"
          style={{ width: currentPx, height: currentPx, backgroundColor: color }}
        />
        <span
          className="relative rounded-full"
          style={{ width: currentPx * 0.6, height: currentPx * 0.6, backgroundColor: color }}
        />
        <span className="sr-only">{label}</span>
      </div>
    );
  }

  // 6. Dots & Pulse: Radar / Wave Ripple
  if (variant === 'radar-ripple') {
    return (
      <div
        role="status"
        aria-label={label}
        className={`relative inline-flex items-center justify-center ${className}`}
        style={{ width: currentPx, height: currentPx }}
      >
        <span
          className="absolute inset-0 rounded-full border-2 animate-ping"
          style={{ borderColor: color }}
        />
        <span
          className="absolute inset-2 rounded-full border-2 animate-ping [animation-delay:0.4s]"
          style={{ borderColor: color }}
        />
        <span
          className="w-2 h-2 rounded-full"
          style={{ backgroundColor: color }}
        />
        <span className="sr-only">{label}</span>
      </div>
    );
  }

  // 7. Progress & Gauge: Determinate Radial Bar
  if (variant === 'radial-progress') {
    const radius = 18;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (progress / 100) * circumference;

    return (
      <div role="status" aria-label={label} className={`relative inline-flex items-center justify-center ${className}`}>
        <svg width={currentPx} height={currentPx} viewBox="0 0 50 50" className="-rotate-90">
          <circle
            cx="25"
            cy="25"
            r={radius}
            fill="none"
            stroke={bgColor}
            strokeWidth="4"
          />
          <circle
            cx="25"
            cy="25"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="4"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-300 ease-out"
          />
        </svg>
        <span className="absolute text-[10px] font-semibold text-slate-700 dark:text-slate-200">
          {Math.round(progress)}%
        </span>
        <span className="sr-only">{label}</span>
      </div>
    );
  }

  // 8. Progress & Gauge: Pie Chart / Fill Circle
  if (variant === 'fill-circle') {
    return (
      <div
        role="status"
        aria-label={label}
        className={`relative inline-flex items-center justify-center overflow-hidden rounded-full border ${className}`}
        style={{
          width: currentPx,
          height: currentPx,
          borderColor: color,
          backgroundColor: bgColor,
        }}
      >
        <div
          className="absolute bottom-0 w-full transition-all duration-300"
          style={{
            height: `${Math.min(100, Math.max(0, progress))}%`,
            backgroundColor: color,
          }}
        />
        <span className="sr-only">{label}</span>
      </div>
    );
  }

  // 9. Skeleton & Shimmer Wireframe
  if (variant === 'skeleton' || variant === 'shimmer') {
    return (
      <div
        role="status"
        aria-label={label}
        className={`relative overflow-hidden rounded-md bg-slate-200 dark:bg-slate-700 ${className}`}
        style={{
          width: currentPx * 3,
          height: currentPx,
        }}
      >
        <div className="absolute inset-0 -translate-x-full animate-[shimmer_1.5s_infinite] bg-gradient-to-r from-transparent via-white/40 dark:via-white/10 to-transparent" />
        <span className="sr-only">{label}</span>
      </div>
    );
  }

  return null;
};

export default Spinner;