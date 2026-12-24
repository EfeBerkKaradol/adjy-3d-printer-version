"use client";

import { useMemo } from "react";
import type { CartItemState } from "@/store/cartStore";
import { kampanyaDisiMi, kampanyaHesapla, type KampanyaSonucu } from "@/lib/kampanya";

/**
 * Sepetteki 1 alana 1 bedava indirimini hesaplar (yalnızca gösterim;
 * siparişte sunucu yeniden hesaplar).
 */
export function useKampanya(items: CartItemState[]): KampanyaSonucu {
  return useMemo(
    () =>
      kampanyaHesapla(
        items.map((i) => ({
          birimFiyat: i.calculatedPrice ?? i.product.basePrice,
          adet: i.quantity,
          haric: kampanyaDisiMi(i.customization?.parameters),
        }))
      ),
    [items]
  );
}
