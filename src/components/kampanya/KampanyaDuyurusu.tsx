import { BIRE_BIR, kampanyaAktif } from "@/lib/kampanya";

// ==========================================
// 1 ALANA 1 BEDAVA — DUYURU
//
// Kampanya sürerken ana sayfadaki yılbaşı vitrininde ve ürün
// sayfasının satın alma kutusunda görünür: müşteri kuralı sepete
// gelmeden öğrensin. Kampanya bitince kendiliğinden kaybolur.
// ==========================================

export function KampanyaDuyurusu({
  kucuk = false,
  className = "",
}: {
  /** Ürün sayfası için tek satırlık hâl */
  kucuk?: boolean;
  className?: string;
}) {
  if (!kampanyaAktif()) return null;

  if (kucuk) {
    return (
      <p
        className={`inline-flex flex-wrap items-baseline gap-x-2 bg-[var(--yilbasi)] px-3 py-1.5 text-xs text-[var(--yilbasi-on)] ${className}`}
      >
        <span className="font-semibold">Yılbaşı: {BIRE_BIR.ad}</span>
        <span>Bir ürün daha ekleyin, ucuz olanı bedava.</span>
      </p>
    );
  }

  return (
    <div
      className={`border-2 border-[var(--yilbasi-altin)] px-4 py-3 ${className}`}
    >
      <p className="text-lg font-semibold leading-tight">
        Yılbaşına kadar tüm ürünlerde {BIRE_BIR.ad}
      </p>
      <p className="mt-1 text-sm leading-relaxed">
        Sepetteki ürünlerin pahalı olan yarısını ödersiniz: 2 ürünün 1&apos;i,
        4 ürünün 2&apos;si, 6 ürünün 3&apos;ü bedava.
      </p>
    </div>
  );
}
