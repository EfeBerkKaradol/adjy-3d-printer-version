"use client";

import Link from "next/link";
import { ProductCard, type ProductCardProduct } from "./ProductCard";
import { PRODUCT_GRID_CLASS, ProductGridSkeleton } from "@/components/ui/skeletons";
import { Button } from "@/components/ui/button";
import { SearchX } from "lucide-react";

// ==========================================
// ÜRÜN GRİDİ
// Masaüstü 4, tablet 3, küçük tablet 2, telefon 2 sütun.
// Mağaza sayfası (kenar çubuğu yok) geniş ekranda 5 sütun.
// Kartlar piksel çerçeveli (ProductCard); aralık çerçevenin
// sert gölgesine yer bırakacak kadar.
// ==========================================

interface ProductGridProps {
  products: ProductCardProduct[];
  isLoading?: boolean;
  /** Ana sayfadaki vitrin gibi daha seyrek yerleşimler için */
  columns?: 3 | 4 | 5;
}

export function ProductGrid({ products, isLoading, columns = 4 }: ProductGridProps) {
  const gridClass = PRODUCT_GRID_CLASS[columns];

  if (isLoading) {
    return <ProductGridSkeleton columns={columns} />;
  }

  if (products.length === 0) {
    return (
      <div className="adjy-pixel-box flex flex-col items-center justify-center px-6 py-20 text-center">
        <SearchX className="mb-4 h-7 w-7 text-muted-foreground" aria-hidden />
        <h3 className="text-base font-medium">Ürün bulunamadı</h3>
        <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
          Aramanıza uygun ürün yok. Filtreleri sıfırlayabilir ya da kendi
          modelinizi yükleyip üretim teklifi alabilirsiniz.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild variant="outline">
            <Link href="/products">Filtreleri temizle</Link>
          </Button>
          <Button asChild>
            <Link href="/uret/model-yukle">Kendi modelini üret</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={gridClass}>
      {products.map((product, i) => (
        <ProductCard key={product.id} product={product} index={i} priority={i < columns} />
      ))}
    </div>
  );
}
