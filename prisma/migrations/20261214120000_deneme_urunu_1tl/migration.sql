-- Ödeme denemesi için 1 TL'lik basit ürün (geçici). Kaldırmak için yeni bir
-- göçte isActive=false yapılır; bu dosya değiştirilmez.
INSERT INTO "products" (
  "id", "name", "slug", "sku", "description", "basePrice", "categoryId",
  "thumbnailUrl", "materialType", "materialWeight", "printTimeEst",
  "stockQty", "isActive", "featured", "updatedAt"
)
SELECT
  'deneme-urunu-1tl',
  'Deneme Ürünü — Mini Anahtarlık',
  'deneme-urunu-1-tl',
  'DENEME-1TL',
  'Ödeme denemesi için 1 TL''lik mini anahtarlık. Geçici olarak satışta.',
  1.00,
  COALESCE(
    (SELECT "id" FROM "categories" WHERE "slug" = 'kisiye-ozel-tasarim' LIMIT 1),
    (SELECT "id" FROM "categories" WHERE "isActive" = true ORDER BY "sortOrder" LIMIT 1)
  ),
  '/tasarim-araclari/_gorsel/isimli-anahtarlik.jpg',
  'PLA',
  4,
  17,
  999,
  true,
  false,
  NOW()
ON CONFLICT DO NOTHING;
