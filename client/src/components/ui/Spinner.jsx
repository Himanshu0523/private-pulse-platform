import React from 'react';

/**
 * A flexible loading spinner with size and color options.
 *
 * @param {string} size - 'sm' | 'md' | 'lg' | 'xl' (default 'md')
 * @param {string} color - Tailwind color class for the active arc (default 'emerald-600')
 * @param {string} bgColor - Tailwind color class for the faded track (default 'emerald-200')
 * @param {string} className - Additional classes for the container
 * @param {string} label - Accessible label (default 'Loading')
 */
const Spinner = ({
  size = 'md',
  color = 'emerald-600',
  bgColor = 'emerald-200',
  className = '',
  label = 'Loading',
}) => {
  // Size mapping
  const sizeClasses = {
    sm: 'w-4 h-4 border-2',
    md: 'w-6 h-6 border-2',
    lg: 'w-10 h-10 border-3',
    xl: 'w-16 h-16 border-4',
  };

  const sizeClass = sizeClasses[size] || sizeClasses.md;

  return (
    <div
      role="status"
      aria-label={label}
      className={`inline-block ${className}`}
    >
      <div
        className={`
          ${sizeClass}
          rounded-full
          border-solid
          border-${bgColor}
          border-t-${color}
          animate-spin
        `}
      />
      {/* Visually hidden label for screen readers */}
      <span className="sr-only">{label}</span>
    </div>
  );
};

export default Spinner;