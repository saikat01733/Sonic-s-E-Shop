'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { RefreshCw } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'glass' | 'pill' | 'danger' | 'success' | 'ghost' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading, icon, children, disabled, ...props }, ref) => {
    const baseStyles =
      'inline-flex items-center justify-center font-extrabold transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] select-none active:scale-95 disabled:opacity-50 disabled:pointer-events-none disabled:active:scale-100 cursor-pointer';

    const sizeStyles = {
      sm: 'text-[11px] px-3.5 py-1.5 rounded-xl gap-1.5',
      md: 'text-xs px-5 py-2.5 rounded-2xl gap-2',
      lg: 'text-sm px-7 py-3 rounded-2xl gap-2.5',
    };

    const variantStyles = {
      primary:
        'bg-[#E11D48] hover:bg-[#FF2D55] text-white shadow-md shadow-[#E11D48]/25 border border-[#E11D48]',
      glass:
        'bg-white/80 hover:bg-white text-[#0F172A] border border-[#E2E8F0] backdrop-blur-md shadow-sm hover:border-[#0F172A]/20',
      pill:
        'bg-white/80 hover:bg-white text-[#0F172A] border border-[#E2E8F0] backdrop-blur-md shadow-sm rounded-full hover:border-[#E11D48]/40',
      danger:
        'bg-red-50 hover:bg-red-600 text-red-600 hover:text-white border border-red-200 shadow-sm',
      success:
        'bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 shadow-sm',
      ghost:
        'bg-transparent hover:bg-slate-100 text-[#1E293B] hover:text-[#0F172A]',
      outline:
        'border border-[#E11D48]/40 hover:border-[#E11D48] text-[#E11D48] hover:bg-[#E11D48]/5',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(baseStyles, sizeStyles[size], variantStyles[variant], className)}
        {...props}
      >
        {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : icon}
        <span>{children}</span>
      </button>
    );
  }
);
Button.displayName = 'Button';
