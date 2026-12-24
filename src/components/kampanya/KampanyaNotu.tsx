"use client";

import { BIRE_BIR, type KampanyaSonucu } from "@/lib/kampanya";

// ==========================================
// SEPET — 1 ALANA 1 BEDAVA NOTU
//
// Sepet, çekmece ve ödeme adımlarında kampanyanın sepete ne
// yaptığını tek satırda söyler: kaç ürün bedava, ya da bir sonraki
// bedava ürün için ne gerekiyor.
// ==========================================

export function KampanyaNotu({
  kampanya,
  className = "",
}: {
  kampanya: KampanyaSonucu;
  className?: string;
}) {
  if (!kampanya.aktif) return null;

  const mesaj =
    kampanya.bedavaAdet > 0
      ? `${kampanya.bedavaAdet} ürün bedava!`
      : kampanya.toplamAdet === 1
        ? "Sepete 1 ürün daha ekleyin, biri bedava."
        : kampanya.toplamAdet === 0
          ? "Sepetinizdeki ürün kampanyaya dâhil değil; başka 2 ürün ekleyin, biri bedava."
        : "Sepete 1 ürün daha ekleyin, bir ürün daha bedava.";

  return (
    <div
      className={`bg-[var(--yilbasi)] px-4 py-3 text-[var(--yilbasi-on)] ${className}`}
      role="status"
    >
      <p className="text-sm font-semibold">Yılbaşı: {BIRE_BIR.ad}</p>
      <p className="mt-0.5 text-xs leading-relaxed">
        {mesaj} Yılbaşına kadar tüm ürünlerde; {BIRE_BIR.istisna}.
      </p>
    </div>
  );
}
