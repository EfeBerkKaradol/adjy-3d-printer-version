-- Kendin Tasarla araçlarının bağladığı etiket ilk açılışta slug adıyla
-- oluşmuştu; filtre çubuğunda "koleksiyon-kisiye-ozel" yazıyordu.
UPDATE "tags" SET "name" = 'Kişiye Özel'
WHERE "slug" = 'koleksiyon-kisiye-ozel'
  AND "name" = 'koleksiyon-kisiye-ozel'
  AND NOT EXISTS (SELECT 1 FROM "tags" WHERE "name" = 'Kişiye Özel');
