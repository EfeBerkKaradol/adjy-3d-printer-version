import { Clock } from "lucide-react";
import { formatPrintTime } from "@/lib/slicer";
import { cn } from "@/lib/utils";

/** Ürünün baskı süresi satırı. Süresi olmayan (döküm) üründe çizilmez. */
export function BaskiSuresi({ dk, className }: { dk?: number | null; className?: string }) {
  if (!dk) return null;
  return (
    <span
      className={cn(
        "flex items-center gap-1 font-mono text-[11px] tabular-nums text-muted-foreground",
        className
      )}
    >
      <Clock className="h-3 w-3 shrink-0" aria-hidden />
      {formatPrintTime(dk)} baskı
    </span>
  );
}
