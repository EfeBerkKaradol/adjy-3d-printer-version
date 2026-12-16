"use client";

import { CartItemState } from "@/store/cartStore";
import type { KampanyaSonucu } from "@/lib/kampanya";

// ==========================================
// SİPARİŞ ÖZETİ PANELİ (Sağ kenar)
// Tüm adımlarda görünür.
// ==========================================

interface OrderSummaryPanelProps {
  items: CartItemState[];
  totalPrice: number;
  shippingCost: number;
  shippingMethod: string | null;
  discountAmount?: number;
  couponCode?: string | null;
  /** Yılbaşı 1 alana 1 bedava sonucu */
  kampanya?: KampanyaSonucu;
}

export function OrderSummaryPanel({
  items,
  totalPrice,
  shippingCost,
  shippingMethod,
  discountAmount = 0,
  couponCode,
  kampanya,
}: OrderSummaryPanelProps) {
  const kampanyaIndirimi = kampanya?.indirim ?? 0;
  const grandTotal =
    totalPrice + Math.max(0, shippingCost) - discountAmount - kampanyaIndirimi;

  return (
    <div className="p-5 adjy-pixel-frame rounded-xl bg-card sticky top-24">
      <h3 className="font-semibold text-base mb-4">Siparis Ozeti</h3>

      {/* Ürünler */}
      <div className="space-y-2 mb-4">
        {items.map((item) => (
          <div key={item.id} className="flex justify-between text-sm">
            <span className="text-muted-foreground truncate mr-2">
              {item.product.name}
              {item.quantity > 1 && ` (x${item.quantity})`}
            </span>
            <span className="shrink-0 font-medium">
              {(item.calculatedPrice * item.quantity).toFixed(2)} TL
            </span>
          </div>
        ))}
      </div>

      <hr className="border-border/40 my-3" />

      {/* Ara toplam */}
      <div className="flex justify-between text-sm mb-2">
        <span className="text-muted-foreground">Ara Toplam</span>
        <span>{totalPrice.toFixed(2)} TL</span>
      </div>

      {/* Yılbaşı: 1 alana 1 bedava */}
      {kampanyaIndirimi > 0 && (
        <div className="flex justify-between text-sm mb-2">
          <span className="text-green-600">
            1 alana 1 bedava ({kampanya?.bedavaAdet} ürün)
          </span>
          <span className="text-green-600">-{kampanyaIndirimi.toFixed(2)} TL</span>
        </div>
      )}

      {/* Indirim */}
      {discountAmount > 0 && (
        <div className="flex justify-between text-sm mb-2">
          <span className="text-green-600">
            Indirim{couponCode ? ` (${couponCode})` : ""}
          </span>
          <span className="text-green-600">-{discountAmount.toFixed(2)} TL</span>
        </div>
      )}

      {/* Kargo */}
      <div className="flex justify-between text-sm mb-2">
        <span className="text-muted-foreground">
          Kargo{shippingMethod ? ` (${shippingMethod})` : ""}
        </span>
        <span>
          {shippingCost === 0 ? (
            <span className="text-green-600">Ucretsiz</span>
          ) : shippingCost > 0 ? (
            `${shippingCost.toFixed(2)} TL`
          ) : (
            <span className="text-muted-foreground">Hesaplanacak</span>
          )}
        </span>
      </div>

      <hr className="border-border/40 my-3" />

      {/* Toplam */}
      <div className="flex justify-between font-bold text-lg">
        <span>Toplam</span>
        <span className="text-primary">{grandTotal.toFixed(2)} TL</span>
      </div>
    </div>
  );
}
