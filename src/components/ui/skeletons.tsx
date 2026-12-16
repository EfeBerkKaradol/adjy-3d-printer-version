import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// ==========================================
// HAZIR YÜKLEME İSKELETLERİ
//
// Sayfaların loading.tsx dosyaları ve veriyi tarayıcıda çeken
// sayfalar (profil, siparişler, yorumlar) aynı parçaları kullanır;
// iskelet, yerine gelecek içerikle aynı çerçeveyi ve ölçüyü taşır
// ki içerik geldiğinde sayfa zıplamasın.
// ==========================================

/** Ekran okuyuculara "yükleniyor" der; görsel olarak gizli. */
export function LoadingStatus({ label = "Yükleniyor" }: { label?: string }) {
  return (
    <span role="status" className="sr-only">
      {label}…
    </span>
  );
}

/** Mono "YÜKLENİYOR_" yazısı, sonunda yanıp sönen piksel imleç. */
export function LoadingCaption({ label = "Yükleniyor", className }: { label?: string; className?: string }) {
  return (
    <p
      aria-hidden
      className={cn(
        "font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground",
        className
      )}
    >
      {label}
      <span className="adjy-loading-caret" />
    </p>
  );
}

/** Sayfa başlığı: üst-başlık, büyük başlık, bir iki satır açıklama. */
export function PageHeaderSkeleton({ lines = 2, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn("max-w-2xl", className)}>
      <Skeleton className="h-3 w-20" />
      <Skeleton className="mt-4 h-10 w-56 md:h-12 md:w-72" />
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className={cn("mt-3 h-4", i === lines - 1 ? "w-2/3" : "w-full")} />
      ))}
    </div>
  );
}

/** Ürün kartının (ProductCard) iskeleti: kare görsel, kesik çizgili bilgi şeridi. */
export function ProductCardSkeleton({ index = 0 }: { index?: number }) {
  return (
    <div
      className="adjy-pixel-card flex h-full flex-col"
      style={{ ["--i" as string]: index % 8 }}
    >
      <Skeleton className="aspect-square w-full" />
      <div className="flex flex-1 flex-col border-t-2 border-dashed border-foreground/30 px-3.5 py-3">
        <Skeleton className="h-2.5 w-1/3" />
        <Skeleton className="mt-2.5 h-4 w-4/5" />
        <Skeleton className="mt-2.5 h-3.5 w-1/3" />
      </div>
    </div>
  );
}

export const PRODUCT_GRID_CLASS = {
  3: "grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-3",
  4: "grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 xl:grid-cols-4",
  5: "grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5",
} as const;

/** Ürün ızgarası iskeleti; kartlar soldan sağa dalga gibi yanıp söner. */
export function ProductGridSkeleton({
  columns = 4,
  count,
  className,
}: {
  columns?: 3 | 4 | 5;
  count?: number;
  className?: string;
}) {
  const adet = count ?? (columns === 3 ? 6 : columns === 5 ? 10 : 8);
  return (
    <div className={cn(PRODUCT_GRID_CLASS[columns], "adjy-skeleton-wave", className)}>
      {Array.from({ length: adet }).map((_, i) => (
        <ProductCardSkeleton key={i} index={i} />
      ))}
    </div>
  );
}

/** Liste satırı: küçük görsel + iki satır yazı + sağda kısa değer (sipariş, adres, sepet). */
export function ListRowSkeleton({ thumb = true, index = 0 }: { thumb?: boolean; index?: number }) {
  return (
    <div className="adjy-pixel-card flex items-center gap-4 p-4" style={{ ["--i" as string]: index }}>
      {thumb && <Skeleton className="h-16 w-16 shrink-0" />}
      <div className="min-w-0 flex-1">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="mt-2.5 h-3 w-1/3" />
      </div>
      <Skeleton className="h-5 w-16 shrink-0" />
    </div>
  );
}

export function ListSkeleton({ rows = 3, thumb = true }: { rows?: number; thumb?: boolean }) {
  return (
    <div className="adjy-skeleton-wave flex flex-col gap-4">
      {Array.from({ length: rows }).map((_, i) => (
        <ListRowSkeleton key={i} thumb={thumb} index={i} />
      ))}
    </div>
  );
}

/** Form / bilgi kutusu: başlık ve etiket + alan çiftleri. */
export function FormCardSkeleton({ fields = 3 }: { fields?: number }) {
  return (
    <div className="adjy-pixel-card p-6">
      <Skeleton className="h-5 w-40" />
      <div className="mt-6 flex flex-col gap-5">
        {Array.from({ length: fields }).map((_, i) => (
          <div key={i}>
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-2 h-10 w-full" />
          </div>
        ))}
      </div>
      <Skeleton className="mt-6 h-10 w-36" />
    </div>
  );
}

/** Profil sekmeleri (Hesabım / Siparişler / Adresler …) */
export function ProfileTabsSkeleton() {
  return (
    <div className="mb-8 flex gap-2 overflow-hidden">
      {Array.from({ length: 5 }).map((_, i) => (
        <Skeleton key={i} className="h-10 w-28 shrink-0" />
      ))}
    </div>
  );
}
