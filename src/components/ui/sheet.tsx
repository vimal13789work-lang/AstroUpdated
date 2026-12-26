import * as React from 'react';
import * as SheetPrimitive from '@radix-ui/react-dialog';
import { cva, type VariantProps } from 'class-variance-authority';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { pullToClose } from '../../hooks/useSwipe';

const Sheet = SheetPrimitive.Root;
const SheetTrigger = SheetPrimitive.Trigger;
const SheetClose = SheetPrimitive.Close;
const SheetPortal = SheetPrimitive.Portal;

const SheetOverlay = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof SheetPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <SheetPrimitive.Overlay
    className={cn('fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-sm print:hidden', className)}
    {...props}
    ref={ref}
  />
));
SheetOverlay.displayName = SheetPrimitive.Overlay.displayName;

const sheetVariants = cva(
  'fixed z-50 gap-4 bg-card text-card-foreground shadow-2xl border-border focus:outline-none flex flex-col print:hidden',
  {
    variants: {
      side: {
        top: 'inset-x-0 top-0 border-b rounded-b-3xl p-5 max-h-[85dvh]',
        bottom:
          'inset-x-0 bottom-0 border-t rounded-t-2xl px-4 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] max-h-[88dvh] animate-sheet-up',
        left: 'inset-y-0 left-0 h-full w-[86vw] max-w-xs border-r p-5 animate-sheet-left',
        right: 'inset-y-0 right-0 h-full w-[92vw] max-w-sm border-l p-5 animate-sheet-right',
      },
    },
    defaultVariants: {
      side: 'right',
    },
  }
);

interface SheetContentProps
  extends React.ComponentPropsWithoutRef<typeof SheetPrimitive.Content>,
    VariantProps<typeof sheetVariants> {
  showHandle?: boolean;
}

const SheetContent = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Content>,
  SheetContentProps
>(({ side = 'right', className, children, showHandle, ...props }, ref) => {
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const stop = React.useRef<(() => void) | null>(null);
  // नीचे वाली हर पर्ची को नीचे खींचकर बंद कर सकते हैं
  const setNode = React.useCallback(
    (node: HTMLDivElement | null) => {
      stop.current?.();
      stop.current = node && side === 'bottom' ? pullToClose(node, () => closeRef.current?.click()) : null;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref, side],
  );
  return (
  <SheetPortal>
    <SheetOverlay />
    <SheetPrimitive.Content
      ref={setNode}
      className={cn(sheetVariants({ side }), className)}
      {...props}
    >
      {(showHandle ?? side === 'bottom') && (
        <div className="mx-auto mb-1 h-1.5 w-12 rounded-full bg-dim/50 shrink-0" aria-hidden="true" />
      )}
      {children}
      <SheetPrimitive.Close
        ref={closeRef}
        className="absolute right-3 top-3 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border/70 bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        aria-label="Close panel"
      >
        <X className="h-4 w-4" />
      </SheetPrimitive.Close>
    </SheetPrimitive.Content>
  </SheetPortal>
  );
});
SheetContent.displayName = SheetPrimitive.Content.displayName;

const SheetHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('flex flex-col space-y-1 pr-10 text-left shrink-0', className)} {...props} />
);
SheetHeader.displayName = 'SheetHeader';

const SheetTitle = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof SheetPrimitive.Title>
>(({ className, ...props }, ref) => (
  <SheetPrimitive.Title
    ref={ref}
    className={cn('font-headline text-lg font-bold text-foreground', className)}
    {...props}
  />
));
SheetTitle.displayName = SheetPrimitive.Title.displayName;

const SheetDescription = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof SheetPrimitive.Description>
>(({ className, ...props }, ref) => (
  <SheetPrimitive.Description
    ref={ref}
    className={cn('text-xs text-muted-foreground', className)}
    {...props}
  />
));
SheetDescription.displayName = SheetPrimitive.Description.displayName;

export {
  Sheet,
  SheetPortal,
  SheetOverlay,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
};
