/* Fotoğraf duvar panosu — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_FP; }

  window.ADJY_ARAC = {
    id: "foto-duvar-panosu",
    // Dilimleme sınıfları (bkz. ../_adjy/renkli.js): fotoğraf yüzü tablada basılır
    baski: [{ ad: "^Panel", sinif: "arkaLevha" }],
    ad: "Fotoğraf Duvar Panosu",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir panoyla başlayın", ipucu: "Biçimi seçin, fotoğrafı sonra yükleyin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Fotoğraf", baslik: "Fotoğrafınız", ipucu: "Yükleyin, yakınlaştırıp kaydırın.", yer: "sol", sec: ["#grup-foto .param-row"], odak: [0.5, 0.5, 1] },
      { ad: "Ölçü", baslik: "Ölçü ve duruş", ipucu: "Geniş pano 2–3 panele bölünür.", yer: "sag", sec: ["#grup-olcu .param-row"], odak: [0.99, 0.5, 0.5] },
      { ad: "Renk", baslik: "Renkler", ipucu: "Fotoğraf seçtiğiniz renklere ayrılır.", yer: "sag", sec: ["#grup-renk .param-row"], odak: [0.25, 0.3, 1] },
    ],

    hazirSecici: ".yb-hazirlar [data-hazir]",

    // Pano kalınlığı, renk katı ve kontur hassasiyeti atölyede (.yb-atolye) sabit
    gizle: [".yb-atolye"],
    gelismis: [
      ".param-row:has(#fp-kose)",
      ".param-row:has(#fp-renk-kenarlik)",
      ".param-row:has(#fp-parlak)",
      ".param-row:has(#fp-kontrast)",
      ".param-row:has(#fp-govde)",
    ],
    kutularHep: true,
    etiketler: { "fp-foto": "Fotoğraf" },

    // Müşterinin fotoğrafı: sipariş kaydına girer, atölyede geri yüklenir
    dosyaGirisi: "fp-foto",
    dosyaVarkenAtla: ["fp-ornek"],
    // Örnek seçimi bir sipariş bilgisi değil: müşteri kendi fotoğrafını yükler
    ozetHaric: ["fp-ornek"],

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Pano", deger: h.olcu }, { ad: "Filamentler", deger: h.renkler }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
