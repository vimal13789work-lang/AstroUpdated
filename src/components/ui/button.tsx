import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] shrink-0 select-none',
  {
    variants: {
      variant: {
        default:
          'bg-gradient-to-r from-rose-600 via-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/25 hover:brightness-105',
        vibrant:
          'bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 text-white shadow-md shadow-indigo-500/25 hover:brightness-105',
        emerald:
          'bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-md shadow-emerald-500/25 hover:brightness-105',
        amber:
          'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/25 hover:brightness-105',
        secondary:
          'bg-secondary text-secondary-foreground hover:bg-secondary/80 border border-border/70',
        outline:
          'border border-border bg-card/90 text-foreground hover:bg-muted/80 hover:border-orange-400/70 dark:hover:border-amber-400/60',
        ghost:
          'text-foreground/85 hover:bg-muted/80 hover:text-foreground',
        destructive:
          'bg-gradient-to-r from-rose-600 to-red-600 text-white shadow-sm hover:brightness-105',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4 py-2 text-xs sm:text-sm',
        sm: 'h-9 px-3 text-xs rounded-lg',
        xs: 'h-8 px-2.5 text-[11px] rounded-lg',
        lg: 'h-11 px-5 text-sm rounded-xl',
        icon: 'h-10 w-10 rounded-xl',
        'icon-sm': 'h-9 w-9 rounded-lg',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
