import { Skeleton } from "@/components/ui/skeleton";
import {
  FormCardSkeleton,
  ListSkeleton,
  LoadingCaption,
  LoadingStatus,
  PageHeaderSkeleton,
  ProductGridSkeleton,
  ProfileTabsSkeleton,
} from "@/components/ui/skeletons";

// ==========================================
// SAYFA İSKELETLERİ
// loading.tsx dosyaları ve tarayıcıda veri bekleyen sayfalar
// bunları gösterir. Her biri gerçek sayfanın yerleşimini taklit
// eder: içerik gelince yerine oturur, sayfa zıplamaz.
// ==========================================

/** Genel mağaza sayfası: başlık + ürün ızgarası. Özel iskeleti olmayan sayfalar için. */
export function ShopPageSkeleton() {
  return (
    <div className="adjy-container py-10 md:py-14" aria-busy>
      <LoadingStatus />
      <PageHeaderSkeleton />
      <ProductGridSkeleton columns={4} className="mt-12" />
    </div>
  );
}

/** /products — başlık, kategori çipleri, filtre çubuğu, 5 sütunlu ızgara */
export function ProductsPageSkeleton() {
  return (
    <div className="adjy-container py-10 md:py-14" aria-busy>
      <LoadingStatus label="Ürünler yükleniyor" />
      <PageHeaderSkeleton />
      <div className="mt-10 flex gap-2 overflow-hidden md:mt-12">
        {[20, 28, 24, 32, 22, 26].map((w, i) => (
          <Skeleton key={i} className="h-9 shrink-0" style={{ width: `${w * 4}px` }} />
        ))}
      </div>
      <div className="mt-10 flex h-[54px] items-center justify-between border-b-2 border-dashed border-foreground/25">
        <Skeleton className="h-9 w-32" />
        <Skeleton className="h-4 w-20" />
      </div>
      <ProductGridSkeleton columns={5} className="mt-8" />
    </div>
  );
}

/** /products/[slug] — konum çubuğu, büyük görsel, sağda bilgi sütunu */
export function ProductDetailSkeleton() {
  return (
    <div className="adjy-container pb-20" aria-busy>
      <LoadingStatus label="Ürün yükleniyor" />
      <div className="flex gap-2 py-6">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-3 w-32" />
      </div>
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        <div>
          <Skeleton className="aspect-square w-full" />
          <div className="mt-3 flex gap-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-16" />
            ))}
          </div>
        </div>
        <div>
          <Skeleton className="h-3 w-24" />
          <Skeleton className="mt-4 h-10 w-4/5" />
          <Skeleton className="mt-3 h-10 w-1/2" />
          <Skeleton className="mt-5 h-4 w-full" />
          <Skeleton className="mt-2.5 h-4 w-2/3" />
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-16" />
            ))}
          </div>
          <Skeleton className="mt-8 h-8 w-36" />
          <Skeleton className="mt-5 h-12 w-full" />
          <LoadingCaption className="mt-6" />
        </div>
      </div>
    </div>
  );
}

/** /cart — ürün satırları + sağda özet kutusu */
export function CartSkeleton() {
  return (
    <div className="container mx-auto max-w-5xl px-4 py-8" aria-busy>
      <LoadingStatus label="Sepet yükleniyor" />
      <Skeleton className="mb-6 h-9 w-32" />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ListSkeleton rows={3} />
        </div>
        <SummaryBoxSkeleton />
      </div>
    </div>
  );
}

function SummaryBoxSkeleton() {
  return (
    <div className="adjy-pixel-card h-fit p-5">
      <Skeleton className="h-5 w-32" />
      <div className="mt-5 flex flex-col gap-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex justify-between">
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-3.5 w-16" />
          </div>
        ))}
      </div>
      <div className="mt-5 border-t-2 border-dashed border-foreground/25 pt-4">
        <div className="flex justify-between">
          <Skeleton className="h-5 w-16" />
          <Skeleton className="h-5 w-24" />
        </div>
        <Skeleton className="mt-5 h-11 w-full" />
      </div>
    </div>
  );
}

/** /checkout — adım çubuğu, form, sağda sipariş özeti */
export function CheckoutSkeleton() {
  return (
    <div className="container mx-auto max-w-7xl px-4 py-8" aria-busy>
      <LoadingStatus label="Ödeme sayfası yükleniyor" />
      <Skeleton className="mb-6 h-9 w-28" />
      <div className="mb-8 flex max-w-lg gap-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-10 flex-1" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <FormCardSkeleton fields={4} />
        </div>
        <SummaryBoxSkeleton />
      </div>
    </div>
  );
}

/** Profil sayfaları: sekmeler, başlık ve sayfaya göre içerik */
export function ProfileSkeleton({ content = "form" }: { content?: "form" | "list" | "grid" }) {
  return (
    <div className="container mx-auto max-w-3xl px-4 py-12" aria-busy>
      <LoadingStatus />
      <ProfileTabsSkeleton />
      <Skeleton className="h-8 w-40" />
      <Skeleton className="mt-2.5 h-4 w-64" />
      <div className="mt-8">
        {content === "list" ? (
          <ListSkeleton rows={3} />
        ) : content === "grid" ? (
          <ProductGridSkeleton columns={3} count={3} />
        ) : (
          <FormCardSkeleton fields={3} />
        )}
      </div>
    </div>
  );
}

/** /orders/[orderId] — başlık, takip adımları, ürünler ve özet */
export function OrderDetailSkeleton() {
  return (
    <div className="container mx-auto max-w-4xl px-4 py-8" aria-busy>
      <LoadingStatus label="Sipariş yükleniyor" />
      <Skeleton className="h-4 w-32" />
      <div className="mt-4 flex items-center justify-between gap-4">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-7 w-24" />
      </div>
      <div className="adjy-pixel-card mt-8 p-6">
        <div className="flex justify-between gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-2">
              <Skeleton className="h-9 w-9" />
              <Skeleton className="h-3 w-14" />
            </div>
          ))}
        </div>
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ListSkeleton rows={2} />
        </div>
        <SummaryBoxSkeleton />
      </div>
    </div>
  );
}

/** Ürün sayfasındaki değerlendirmeler bölümü */
export function ReviewsSkeleton() {
  return (
    <div className="mt-12" aria-busy>
      <LoadingStatus label="Değerlendirmeler yükleniyor" />
      <Skeleton className="mb-6 h-8 w-52" />
      <div className="adjy-pixel-card mb-8 grid grid-cols-1 gap-6 p-6 md:grid-cols-[200px_1fr]">
        <div className="flex flex-col items-center gap-2">
          <Skeleton className="h-12 w-16" />
          <Skeleton className="h-4 w-24" />
        </div>
        <div className="flex flex-col gap-2.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-3" style={{ width: `${90 - i * 15}%` }} />
          ))}
        </div>
      </div>
      <div className="adjy-skeleton-wave flex flex-col gap-4">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="adjy-pixel-card p-5" style={{ ["--i" as string]: i }}>
            <Skeleton className="h-4 w-28" />
            <Skeleton className="mt-3 h-3.5 w-full" />
            <Skeleton className="mt-2 h-3.5 w-3/4" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Yönetim paneli: başlık, istatistik kutuları, tablo satırları */
export function AdminSkeleton() {
  return (
    <div className="p-6" aria-busy>
      <LoadingStatus />
      <Skeleton className="h-8 w-48" />
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <div className="mt-8 flex flex-col gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    </div>
  );
}
