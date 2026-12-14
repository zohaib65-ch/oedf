import { cn } from "cn";
import { CheckIcon } from "lucide-react";
import Link from "next/link";

interface FilterOption {
  label: string;
  href: string;
  isActive: boolean;
}

interface FilterChipsProps {
  /** Names the group, shown above the chips and to screen readers, for example "Category". */
  label: string;
  options: readonly FilterOption[];
}

/**
 * A group of filter links. Filters are plain links, so every result page has its own shareable
 * URL. On small screens the chips scroll sideways instead of stacking into many rows.
 */
export function FilterChips({ label, options }: FilterChipsProps) {
  return (
    <nav aria-label={label} className="min-w-0 space-y-2.5">
      <p className="text-xs font-bold tracking-widest text-gold-text uppercase">{label}</p>
      <div className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible">
        {options.map((option) => (
          <Link
            key={option.href}
            href={option.href}
            aria-current={option.isActive ? "true" : undefined}
            scroll={false}
            className={cn(
              "inline-flex shrink-0 snap-start items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-all",
              option.isActive
                ? "border-navy bg-navy text-white shadow-sm"
                : "border-border bg-white text-muted-foreground hover:border-gold hover:bg-gold/10 hover:text-foreground",
            )}
          >
            {option.isActive ? (
              <CheckIcon className="size-3.5 text-gold" aria-hidden="true" />
            ) : null}
            {option.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
