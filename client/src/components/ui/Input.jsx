import { forwardRef } from "react";
import { clsx } from "clsx";

export const Input = forwardRef(
  ({ label, error, className, ...props }, ref) => (
    <div className="w-full">
      {label && (
        <label className="mb-2 block text-sm font-medium text-text">
          {label}
        </label>
      )}

      <input
        ref={ref}
        className={clsx(
          "w-full rounded-xl border border-border bg-surface/70 px-4 py-3",
          "text-text placeholder:text-muted",
          "transition-all duration-200",
          "focus:border-primary",
          "focus:ring-4 focus:ring-primary/20",
          "focus:outline-none",
          error && "border-red-500 focus:ring-red-500/20",
          className
        )}
        {...props}
      />

      {error && (
        <p className="mt-2 text-sm text-red-400">
          {error}
        </p>
      )}
    </div>
  )
);

Input.displayName = "Input";