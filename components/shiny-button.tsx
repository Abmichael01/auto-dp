'use client';

import { cn } from '@/lib/utils';
import { ButtonHTMLAttributes, forwardRef } from 'react';

interface ShinyButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  className?: string;
}

export const ShinyButton = forwardRef<HTMLButtonElement, ShinyButtonProps>(
  ({ children, className, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "relative rounded-lg px-6 py-2.5 font-medium text-white transition-all duration-300 ease-out group overflow-hidden bg-black border border-white/10 hover:border-white/20 hover:bg-white/5 hover:scale-[1.02] active:scale-95 shadow-[0_0_0_0_rgba(255,255,255,0)] hover:shadow-[0_0_15px_-5px_rgba(255,255,255,0.1)]",
          className
        )}
        {...props}
      >
        <span
          className="absolute inset-0 block rounded-lg overflow-hidden"
          style={{ zIndex: 0 }}
        >
             <span
                className="absolute inset-0 w-full h-full animate-sheen"
                 style={{
                    background: "linear-gradient(-75deg, transparent, rgba(255,255,255,0.1) 10%, transparent 50%)",
                 }}
             />
        </span>
        <span className="relative z-10 flex items-center justify-center gap-2">{children}</span>
      </button>
    );
  }
);

ShinyButton.displayName = 'ShinyButton';
