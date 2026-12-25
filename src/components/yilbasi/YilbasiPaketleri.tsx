import Link from "next/link";
import Image from "next/image";
import { yilbasiPaketleri } from "@/lib/tasarim/yilbasiPaketleri";
import { formatPrintTime, formatTRY } from "@/lib/slicer";

// Hazır yılbaşı paketleri: tek tıkla araç o paket seçili açılır,
// müşteri yalnız ismi değiştirip sepete ekler.
export function YilbasiPaketleri({ className = "" }: { className?: string }) {
  const paketler = yilbasiPaketleri();
  if (!paketler.length) return null;
  return (
    <section aria-labelledby="yilbasi-paketleri" className={className}>
      <h3 id="yilbasi-paketleri" className="adjy-eyebrow !text-current">
        Hazır yılbaşı paketleri · ismi yazın, sepete ekleyin
      </h3>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {paketler.map((p) => (
          <li key={p.adres}>
            <Link
              href={p.adres}
              className="group block h-full bg-[#f4efe6] text-[#1d1b18] transition-transform duration-150 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <Image
                src={p.gorsel}
                alt={p.ad}
                width={480}
                height={360}
                className="aspect-[4/3] w-full object-cover"
              />
              <span className="block px-3 pb-3 pt-2">
                <span className="block text-sm font-semibold leading-tight">{p.ad}</span>
                <span className="mt-0.5 block text-xs text-[#1d1b18]/65">{p.alt}</span>
                <span className="mt-1.5 block text-sm font-semibold tabular-nums">{formatTRY(p.fiyat)}</span>
                <span className="mt-0.5 block font-mono text-[11px] tabular-nums text-[#1d1b18]/65">{formatPrintTime(p.baskiDk)} baskı</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
