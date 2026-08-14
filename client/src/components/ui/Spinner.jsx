import React, { useState, useEffect } from 'react';

/**
 * Professional Multi-Variant Loading Spinner & Indicator Component.
 * Implements modern UX design principles (Conic Gradient Ring, 200ms Anti-Flicker Delay, ARIA Accessibility).
 *
 * @param {string} variant - 'gradient-ring' | 'border-ring' | 'dashed-circle' | 'dual-ring' | 'dots-pulse' | 'pulsing-circle' | 'radar-ripple' | 'radial-progress' | 'fill-circle' | 'skeleton'
 * @param {string} size - 'sm' | 'md' | 'lg' | 'xl' (default 'md')
 * @param {string} color - Accent color in Hex/RGB/Tailwind (default '#059669' emerald)
 * @param {string} bgColor - Background/track color in Hex/RGB/Tailwind (default '#a7f3d0')
 * @param {number} progress - Progress percentage (0-100) for progress/gauge variants
 * @param {number} delay - Delay in ms before rendering to prevent <200ms layout flickers (default 0)
 * @param {string} className - Additional CSS/Tailwind classes
 * @param {string} label - Screen reader accessible status label
 */
const Spinner = ({
  variant = 'gradient-ring',
  size = 'md',
  color = '#059669', // Emerald primary
  bgColor = 'rgba(5, 150, 105, 0.2)', // Soft track
  progress = 45,
  delay = 0,
  className = '',
  label = 'Loading, please wait...',
  inline = false,
  center = true,
}) => {
  const [isVisible, setIsVisible] = useState(delay === 0);

  // 200ms anti-flicker rule implementation
  useEffect(() => {
    if (delay <= 0) {
      setIsVisible(true);
      return;
    }
    const timer = setTimeout(() => setIsVisible(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  if (!isVisible) return null;

  // Dimension mapping
  const pxSizes = {
    sm: 16,
    md: 24,
    lg: 40,
    xl: 64,
  };
  const currentPx = pxSizes[size] || pxSizes.md;

  const renderContent = () => {
    // 1. Dynamic Conic Gradient Ring (Modern & Sleek)
    if (variant === 'gradient-ring' || variant === 'conic-gradient') {
      return (
        <div
          className="rounded-full animate-spin"
          style={{
            width: currentPx,
            height: currentPx,
            background: `conic-gradient(from 0deg, transparent 0%, ${color} 100%)`,
            mask: `radial-gradient(farthest-side, transparent calc(100% - ${Math.max(2, Math.floor(currentPx / 8))}px), #000 0)`,
            WebkitMask: `radial-gradient(farthest-side, transparent calc(100% - ${Math.max(2, Math.floor(currentPx / 8))}px), #000 0)`,
          }}
        />
      );
    }

    // 2. Border Ring (Classic Arc)
    if (variant === 'border-ring' || variant === 'spinner') {
      const sizeClasses = {
        sm: 'w-4 h-4 border-2',
        md: 'w-6 h-6 border-2',
        lg: 'w-10 h-10 border-[3px]',
        xl: 'w-16 h-16 border-4',
      };
      return (
        <div
          className={`${sizeClasses[size] || sizeClasses.md} rounded-full border-solid animate-spin`}
          style={{
            borderColor: bgColor.startsWith('#') || bgColor.startsWith('rgb') ? bgColor : undefined,
            borderTopColor: color.startsWith('#') || color.startsWith('rgb') ? color : undefined,
          }}
        />
      );
    }

    // 3. Dashed / Segmented Circle
    if (variant === 'dashed-circle') {
      return (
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
      );
    }

    // 4. Dual Ring (Concentric, reverse spin)
    if (variant === 'dual-ring') {
      return (
        <div className="relative inline-flex items-center justify-center">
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
        </div>
      );
    }

    // 5. Three-Dot Pulse / Bouncing Balls (Button micro-loaders / Chat typing)
    if (variant === 'dots-pulse' || variant === 'bouncing-dots') {
      const dotSize = Math.max(4, Math.floor(currentPx / 3));
      return (
        <div className="inline-flex items-center gap-1.5">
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
        </div>
      );
    }

    // 6. Pulsing Circle
    if (variant === 'pulsing-circle') {
      return (
        <div className="relative inline-flex items-center justify-center">
          <span
            className="absolute rounded-full animate-ping opacity-75"
            style={{ width: currentPx, height: currentPx, backgroundColor: color }}
          />
          <span
            className="relative rounded-full"
            style={{ width: currentPx * 0.6, height: currentPx * 0.6, backgroundColor: color }}
          />
        </div>
      );
    }

    // 7. Radar Wave Ripple
    if (variant === 'radar-ripple') {
      return (
        <div
          className="relative inline-flex items-center justify-center"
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
        </div>
      );
    }

    // 8. Radial Progress Bar
    if (variant === 'radial-progress') {
      const radius = 18;
      const circumference = 2 * Math.PI * radius;
      const strokeDashoffset = circumference - (progress / 100) * circumference;

      return (
        <div className="relative inline-flex items-center justify-center">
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
        </div>
      );
    }

    // 9. Fill Circle (Pie progress)
    if (variant === 'fill-circle') {
      return (
        <div
          className="relative inline-flex items-center justify-center overflow-hidden rounded-full border"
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
        </div>
      );
    }

    // 10. Skeleton / Shimmer State
    if (variant === 'skeleton' || variant === 'shimmer') {
      return (
        <div
          className="relative overflow-hidden rounded-md bg-slate-200 dark:bg-slate-700"
          style={{
            width: currentPx * 3,
            height: currentPx,
          }}
        >
          <div className="absolute inset-0 -translate-x-full animate-[shimmer_1.5s_infinite] bg-gradient-to-r from-transparent via-white/40 dark:via-white/10 to-transparent" />
        </div>
      );
    }

    return null;
  };

  const isInline = inline || className.includes('inline');
  const containerClasses = isInline
    ? `inline-flex items-center justify-center ${className}`
    : center
    ? `flex flex-col items-center justify-center w-full h-full min-h-[160px] p-6 text-center ${className}`
    : `inline-flex items-center justify-center ${className}`;

  return (
    <div
      role="status"
      aria-label={label}
      className={containerClasses}
    >
      {renderContent()}
      <span className="sr-only">{label}</span>
    </div>
  );
};

export { Spinner };
export default Spinner;