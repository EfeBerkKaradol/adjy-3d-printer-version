/* Desenli sarkıt abajur — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_DA; }

  window.ADJY_ARAC = {
    id: "desenli-sarkit-abajur",
    renkDar: true,
    ad: "Desenli Sarkıt Abajur",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir abajurla başlayın", ipucu: "Beğendiğinizi seçin, sonra değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Form", baslik: "Form ve boyut", ipucu: "Masanın üstü için geniş, köşe için dar seçin.", yer: "sag", sec: ["#grup-bicim .param-row"], odak: [0.5, 0.5, 0.96] },
      { ad: "Desen", baslik: "Desen", ipucu: "Sıklığı, derinliği ve burgusu sizden. Işığı açıp bakın.", yer: "sag", sec: ["#grup-desen .param-row"], odak: [0.4, 0.5, 0.45] },
      { ad: "Renk", baslik: "Abajur ve kablo rengi", ipucu: "Açık renkler ışığı geçirir, koyu renkler aşağı yönlendirir.", yer: "sol", sec: ["#grup-renk .param-row"] },
    ],
    hazirSecici: "[data-hazir]",

    // Atölye paneli (et kalınlığı, duy payı, eğim sınırı, STL) müşteriye kapalı
    gizle: [".yb-atolye"],
    etiketler: {
      "da-form": "Form", "da-cap": "Çap", "da-boy": "Yükseklik", "da-desen": "Desen", "da-sik": "Desen sıklığı",
      "da-derin": "Desen derinliği", "da-burgu": "Burgu", "da-renk": "Abajur rengi", "da-kablo": "Kablo rengi",
    },
    birimler: { "da-cap": "mm", "da-boy": "mm", "da-sik": "%", "da-derin": "%", "da-burgu": "°" },

    // İnce duvar: 3 çevre, dolgusuz
    baski: [{ ad: "abajur", sinif: "kap", ayar: { wall_loops: "3" } }],

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Abajur ölçüsü", deger: h.olcu }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    // Ölçü çizgileri ve renkli baskı paketi: sahnedeki "model" grubu
    // (duy, ampul, kablo ve gece odası bu grubun dışında, basılmaz)
    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
