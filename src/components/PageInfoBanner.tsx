import { useState } from 'react';
import { Info, ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  title?: string;
  children: React.ReactNode;
  className?: string;
}

export default function PageInfoBanner({ title = 'Cómo funciona esta sección', children, className }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <div className={cn('mb-6 rounded-lg border bg-muted/50', className)}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
      >
        <Info className="h-4 w-4 shrink-0 text-primary" />
        <span className="flex-1">{title}</span>
        {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      </button>
      {open && (
        <div className="border-t px-4 py-3 text-sm text-muted-foreground leading-relaxed space-y-2">
          {children}
        </div>
      )}
    </div>
  );
}
