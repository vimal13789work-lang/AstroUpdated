import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const cardVariants = cva(
  'rounded-2xl border bg-card text-card-foreground transition-all duration-150',
  {
    variants: {
      tone: {
        default: 'border-border/80 shadow-sm',
        saffron:
          'border-orange-200/90 dark:border-orange-500/30 bg-gradient-to-br from-amber-50/90 via-white to-orange-50/75 dark:from-amber-950/40 dark:via-[#141831] dark:to-orange-950/30 shadow-sm shadow-orange-500/5',
        emerald:
          'border-emerald-200/90 dark:border-emerald-500/30 bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/75 dark:from-emerald-950/40 dark:via-[#141831] dark:to-teal-950/30 shadow-sm shadow-emerald-500/5',
        indigo:
          'border-indigo-200/90 dark:border-indigo-500/30 bg-gradient-to-br from-indigo-50/90 via-white to-violet-50/75 dark:from-indigo-950/45 dark:via-[#141831] dark:to-violet-950/35 shadow-sm shadow-indigo-500/5',
        rose:
          'border-rose-200/90 dark:border-rose-500/30 bg-gradient-to-br from-rose-50/90 via-white to-pink-50/75 dark:from-rose-950/40 dark:via-[#141831] dark:to-pink-950/30 shadow-sm shadow-rose-500/5',
        sky:
          'border-sky-200/90 dark:border-sky-500/30 bg-gradient-to-br from-sky-50/90 via-white to-cyan-50/75 dark:from-sky-950/40 dark:via-[#141831] dark:to-cyan-950/30 shadow-sm shadow-sky-500/5',
        magenta:
          'border-fuchsia-200/90 dark:border-fuchsia-500/30 bg-gradient-to-br from-fuchsia-50/85 via-white to-amber-50/70 dark:from-fuchsia-950/40 dark:via-[#141831] dark:to-amber-950/30 shadow-sm shadow-fuchsia-500/5',
      },
      interactive: {
        true: 'hover:-translate-y-0.5 hover:shadow-md',
        false: '',
      },
    },
    defaultVariants: {
      tone: 'default',
      interactive: false,
    },
  }
);

export interface CardProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> {}

const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, tone, interactive, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(cardVariants({ tone, interactive, className }))}
      {...props}
    />
  )
);
Card.displayName = 'Card';

const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('flex flex-col space-y-1.5 p-4 sm:p-5', className)} {...props} />
  )
);
CardHeader.displayName = 'CardHeader';

const CardTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h3
      ref={ref}
      className={cn('font-headline text-base sm:text-lg font-bold leading-snug tracking-tight', className)}
      {...props}
    />
  )
);
CardTitle.displayName = 'CardTitle';

const CardDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className, ...props }, ref) => (
    <p ref={ref} className={cn('text-xs text-muted-foreground leading-relaxed', className)} {...props} />
  )
);
CardDescription.displayName = 'CardDescription';

const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('p-4 sm:p-5 pt-0', className)} {...props} />
  )
);
CardContent.displayName = 'CardContent';

const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('flex items-center p-4 sm:p-5 pt-0', className)} {...props} />
  )
);
CardFooter.displayName = 'CardFooter';

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent, cardVariants };
