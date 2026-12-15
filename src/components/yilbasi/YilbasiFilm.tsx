"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

// ==========================================
// YILBAŞI FİLMİ — DEĞİŞTİRİLEBİLİR NOKTALAR
//
// 15 sn'lik atölye filmi dört bölüme ayrılır. Film oynarken o anki
// bölüm işaretlenir; bölüme tıklayınca film oraya atlar. Her bölüm
// kendi aracına bağlanır: izleyen kişi gördüğünü hemen kurabilir.
// Hareketi azaltılmış cihazlarda film kendiliğinden oynamaz.
// ==========================================

export interface FilmBolumu {
  bas: number;
  son: number;
  baslik: string;
  metin: string;
  ozellik: [string, string][];
  adres: string;
}

export function YilbasiFilm({ bolumler, kaynak, kapak }: { bolumler: FilmBolumu[]; kaynak: string; kapak: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [etkin, setEtkin] = useState(0);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) v.play().catch(() => {});
    const izle = () => {
      const i = bolumler.findIndex((b) => v.currentTime >= b.bas && v.currentTime < b.son);
      if (i >= 0) setEtkin(i);
    };
    v.addEventListener("timeupdate", izle);
    return () => v.removeEventListener("timeupdate", izle);
  }, [bolumler]);

  function atla(i: number) {
    const v = video.current;
    setEtkin(i);
    if (!v) return;
    v.currentTime = bolumler[i].bas + 0.15;
    v.play().catch(() => {});
  }

  const b = bolumler[etkin];
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:items-start">
      <video
        ref={video}
        src={kaynak}
        poster={kapak}
        muted
        loop
        playsInline
        preload="metadata"
        controls
        aria-label="Bir yılbaşı tasarımının isim, biçim, ışık ve hediye kutusuyla değişimi"
        className="aspect-[16/10] w-full bg-black object-cover"
      />
      <div>
        <ol className="grid gap-2" aria-label="Film bölümleri">
          {bolumler.map((x, i) => (
            <li key={x.baslik}>
              <button
                type="button"
                onClick={() => atla(i)}
                aria-current={i === etkin}
                className={`flex w-full items-baseline gap-3 px-4 py-3 text-left text-sm transition-colors ${
                  i === etkin
                    ? "bg-[var(--yilbasi-on)] text-[var(--yilbasi)]"
                    : "bg-white/10 hover:bg-white/20"
                }`}
              >
                <span className="font-mono text-xs tabular-nums opacity-70">0{i + 1}</span>
                <span className="font-semibold">{x.baslik}</span>
                <span className="ml-auto font-mono text-xs tabular-nums opacity-70">
                  {x.bas.toFixed(1)}–{x.son.toFixed(1)} sn
                </span>
              </button>
            </li>
          ))}
        </ol>
        <div className="mt-5" aria-live="polite">
          <p className="text-[15px] leading-relaxed">{b.metin}</p>
          <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
            {b.ozellik.map(([k, v]) => (
              <div key={k} className="border border-white/20 px-3 py-2">
                <dt className="text-xs opacity-70">{k}</dt>
                <dd className="font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          <Link
            href={b.adres}
            className="mt-5 inline-flex bg-[var(--yilbasi-on)] px-5 py-3 text-sm font-semibold text-[var(--yilbasi)] transition-transform duration-150 hover:-translate-y-0.5"
          >
            Bunu kendin tasarla
          </Link>
        </div>
      </div>
    </div>
  );
}
