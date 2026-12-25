/* Kendinden sulamalı saksı — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_SL; }

  // Kesit ve parça görünümü yalnız ekran için: renkli paket montajlı saksıdan alınsın
  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest("#adjy-renkli-paket, #adjy-renkli-3mf") && d()) d().gorunum("saksi");
  }, true);

  window.ADJY_ARAC = {
    id: "sulamali-saksi",
    // 7 temel rengin yanında bu ürüne özel kalanlar
    renkEk: ["Ahşap"],
    ad: "Kendinden Sulamalı Saksı",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir saksıyla başlayın", ipucu: "Beğendiğinizi seçin, sonra değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Desen", baslik: "Dış yüzey", ipucu: "Kabartma, dış saksının bütün çevresini sarar.", yer: "sol", sec: ["#grup-desen .param-row"], odak: [0.62, 0.05, 0.5], ag: "^dis" },
      { ad: "Boyut", baslik: "Çap ve yükseklik", ipucu: "Alttaki su haznesi boyuta göre büyür.", yer: "sag", sec: ["#grup-boyut .param-row"], odak: [0.95, 0.4, 0.85] },
      { ad: "Ayak", baslik: "Üç ayaklı stand", ipucu: "Ayaksız, alçak ya da yüksek.", yer: "alt", sec: ["#grup-ayak .param-row"], odak: [0.3, 0.1, 0.04], ag: "^ayak" },
      { ad: "Renk", baslik: "Renkler", ipucu: "Dış saksı, iç saksı ve ayak ayrı renkte olabilir.", yer: "sag", sec: ["#grup-renk .param-row"], odak: [0.5, 0.1, 0.97], ag: "^(ic|toprak-kabi)" },
    ],
    hazirSecici: "[data-hazir]",

    // Atölye paneli (duvar, taban, pay, su derinliği, STL) müşteriye kapalı
    gizle: [".yb-atolye"],
    devreDisiAtla: true,
    etiketler: {
      "sl-desen": "Dış yüzey", "sl-cap": "Çap", "sl-boy": "Yükseklik", "sl-ayak": "Ayak",
      "sl-renk-dis": "Dış saksı rengi", "sl-renk-ic": "İç saksı rengi", "sl-renk-ayak": "Ayak rengi",
    },
    birimler: { "sl-cap": "mm", "sl-boy": "mm" },

    // Dış saksı su tutar: 4 çevre, kalın taban, 0,28 mm katman (kalın katman daha sızdırmaz, süre ~%30 kısa). İç saksı ve toprak kabı ince duvarlı kap.
    baski: [
      { ad: "hazne", ayar: { kaba: "0.28", wall_loops: "4", bottom_shell_layers: "6", top_shell_layers: "5", sparse_infill_density: "20%" } },
      { ad: "ayak", ayar: { kaba: "0.28", wall_loops: "3", sparse_infill_density: "12%", brim_type: "outer_only", brim_width: "4" } },
      { ad: "saks[ıi]|toprak", sinif: "kap", ayar: { kaba: "0.24" } },
    ],

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Saksı ölçüsü", deger: h.olcu }, { ad: "Su haznesi", deger: h.hazne }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () { return !!(d() && d().hazir); },

    // Ölçü çizgileri ve renkli paket: sahnedeki "model" grubu (bitki, toprak, su ve kesit bunun dışında)
    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
