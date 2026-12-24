"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, FileBox, FolderDown, Loader2 } from "lucide-react";
import { boyutYaz } from "@/lib/baskiDosyalari";
import { blobIndir } from "@/lib/baskiDosyasiYukle";
import { zipOlustur } from "@/lib/tasarim/kaydet";
import { KALIP_ONIZLEME, dokumMiktari, kalipAdresi, kalipBul, type KalipDosyasi } from "@/lib/kaliplar";

// ==========================================
// SİLİKON KALIP DOSYALARI (alçı ürünler)
//
// Ürün düzenleme ve Alçı Kalıpları sayfasında. Kalıbı olmayan
// üründe hiçbir şey çizmez.
// ==========================================

const sayi = (v: number) => v.toLocaleString("tr-TR");

export function KalipKarti({ slug, ad, adimBagi = false }: { slug: string; ad?: string; adimBagi?: boolean }) {
  const [islem, setIslem] = useState<string | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const kalip = kalipBul(slug);
  if (!kalip) return null;
  const m = dokumMiktari(kalip);

  async function al(d: KalipDosyasi): Promise<Blob> {
    const r = await fetch(kalipAdresi(slug, d.dosya));
    if (!r.ok) throw new Error(`${d.ad} indirilemedi`);
    return r.blob();
  }

  async function calistir(yazi: string, is: () => Promise<void>) {
    setHata(null);
    setIslem(yazi);
    try {
      await is();
    } catch (e) {
      setHata(e instanceof Error ? e.message : "İndirilemedi");
    } finally {
      setIslem(null);
    }
  }

  const hepsi = () =>
    calistir("Hazırlanıyor", async () => {
      const dosyalar = await Promise.all(kalip.dosyalar.map(async (d) => ({ ad: d.dosya, blob: await al(d) })));
      blobIndir(await zipOlustur(dosyalar), `${slug}-kalip.zip`);
    });

  return (
    <section id={`kalip-${slug}`} data-kalip={slug} className="scroll-mt-24 rounded-lg adjy-pixel-frame p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-medium">{ad ?? "Silikon kalıp"}</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Parçaları basın, içine silikon dökün; çıkan kalıba alçı dökün.
            {adimBagi && (
              <>
                {" "}
                <Link href="/admin/kaliplar" className="text-foreground underline underline-offset-2">
                  Döküm adımları
                </Link>
              </>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={hepsi}
          disabled={!!islem}
          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-foreground px-3 text-xs font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {islem ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <FolderDown className="h-3.5 w-3.5" aria-hidden />}
          Tümünü indir (ZIP)
        </button>
      </div>

      {/* Yönetici oturumu gerektiren adres: next/image yükleyicisinden geçmez */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={kalipAdresi(slug, KALIP_ONIZLEME)}
        alt="Kalıp parçaları"
        loading="lazy"
        className="mt-3 max-h-80 w-full rounded-md bg-[#f4f2ee] object-contain"
      />

      <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
        {[
          ["Silikon", `${sayi(m.silikonGr)} g`],
          ["Alçı", `${sayi(m.alciGr)} g`],
          ["Su", `${sayi(m.suMl)} ml`],
        ].map(([k, v]) => (
          <div key={k} className="rounded-md bg-muted/50 px-2 py-1.5">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="font-medium tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>

      <ul className="mt-3 space-y-0.5">
        {kalip.dosyalar.map((d) => (
          <li key={d.dosya}>
            <button
              type="button"
              onClick={() => calistir(d.ad, async () => blobIndir(await al(d), `${slug}-${d.dosya}`))}
              disabled={!!islem}
              className="group flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-muted"
            >
              <FileBox className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
              <span className="min-w-0 flex-1 truncate">{d.ad}</span>
              <span className="hidden shrink-0 text-xs tabular-nums text-muted-foreground sm:inline">
                {d.olcu.join(" × ")} mm
              </span>
              <span className="w-14 shrink-0 text-right text-xs tabular-nums text-muted-foreground">{boyutYaz(d.boyut)}</span>
              <Download className="h-3.5 w-3.5 shrink-0 text-muted-foreground group-hover:text-foreground" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      {hata && <p className="mt-2 text-xs text-destructive">{hata}</p>}
    </section>
  );
}
