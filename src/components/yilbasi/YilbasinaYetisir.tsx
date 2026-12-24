"use client";

import { useSyncExternalStore } from "react";
import { YILBASI, tahminiTeslim } from "@/lib/yilbasi";

// Yılbaşı ürünlerinin fiyat kutusunda: bugün sipariş verilirse hangi
// günler arasında ulaşır ve yılbaşına yetişir mi. Saat yalnızca
// tarayıcıda okunur; sayfa derlemede üretildiği için sunucu tarihi eskir.

const GUN = 86_400_000;
const bos = () => () => {};
const bugun = () => Math.floor(Date.now() / GUN) * GUN;
const YENI_YIL = new Date("2027-01-01T00:00:00+03:00");
const yaz = (d: Date) => d.toLocaleDateString("tr-TR", { day: "numeric", month: "long" });

export function YilbasinaYetisir({ teslim }: { teslim: string }) {
  const gun = useSyncExternalStore(bos, bugun, () => null);
  if (gun === null) return null;
  const an = new Date();
  if (an < YILBASI.baslangic || an >= YENI_YIL) return null;
  const t = tahminiTeslim(teslim, an);
  if (!t) return null;
  // Boya göre değişen üründe ("Masa boyu 3–5 iş günü, …") tahmin ilk boyundur
  const boy = /(\S+ boyu) \d/.exec(teslim)?.[1];
  const [baslik, renk] =
    t.son < YENI_YIL
      ? ["Yılbaşına yetişir", "bg-[var(--yilbasi)] text-[var(--yilbasi-on)]"]
      : t.ilk < YENI_YIL
        ? ["Yılbaşına yetişebilir, kesin değil", "bg-amber-200 text-amber-950"]
        : ["Yılbaşından sonra ulaşır", "bg-foreground text-background"];
  return (
    <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
      <span className={`adjy-yilbasi px-2 py-1 text-xs font-semibold ${renk}`}>{baslik}</span>
      <span className="text-muted-foreground">
        {boy ? `${boy} için, bugün` : "Bugün"} verirseniz {yaz(t.ilk)} – {yaz(t.son)}
      </span>
    </p>
  );
}
