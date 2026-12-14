/* Fotoğraflı hediye kutusu — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_FK; }

  window.ADJY_ARAC = {
    id: "foto-kutu",
    // Dilimleme sınıfları (bkz. ../_adjy/renkli.js)
    baski: [{ ad: "^Kapak$", sinif: "arkaLevha" }],
    ad: "Fotoğraflı Hediye Kutusu",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir kutuyla başlayın", ipucu: "Ölçüyü seçin, fotoğrafı sonra yükleyin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Fotoğraf", baslik: "Fotoğrafınız", ipucu: "Fotoğraf kapağın üstüne basılır.", yer: "sol", sec: ["#grup-foto .param-row"], odak: [0.5, 0.5, 1] },
      { ad: "Kutu", baslik: "Ölçü ve bölme", ipucu: "İç ölçü modelin üstünde yazar.", yer: "sag", sec: ["#grup-olcu .param-row"], odak: [0.01, 0.5, 0.4] },
      { ad: "Renk", baslik: "Renkler", ipucu: "Kutu, fotoğrafın bir rengiyle basılır.", yer: "sag", sec: ["#grup-renk .param-row"], odak: [0.5, 0.01, 0.35] },
    ],

    hazirSecici: ".yb-hazirlar [data-hazir]",

    // Duvar, kapak boşluğu, levha, renk katı ve kontur hassasiyeti atölyede (.yb-atolye) sabit
    gizle: [".yb-atolye"],
    gelismis: [
      ".param-row:has(#fk-kose)",
      ".param-row:has(#fk-kenarlik)",
      ".param-row:has(#fk-parlak)",
      ".param-row:has(#fk-kontrast)",
    ],
    kutularHep: false,
    etiketler: { "fk-foto": "Fotoğraf" },

    dosyaGirisi: "fk-foto",
    dosyaVarkenAtla: ["fk-ornek"],
    // Önizleme düğmesi bir seçim değil
    ozetHaric: ["fk-acik", "fk-ornek"],

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Kutu", deger: h.olcu }, { ad: "Filamentler", deger: h.renkler }] : [];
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
