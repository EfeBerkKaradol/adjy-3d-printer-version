/* Dalga duvar heykeli — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_SH; }

  window.ADJY_ARAC = {
    id: "serit-duvar-heykeli",
    renkEk: ["Ceviz", "Altın"],
    // 7 temel rengin yanında bu ürüne özel kalanlar
    ad: "Dalga Duvar Heykeli",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir heykelle başlayın", ipucu: "Beğendiğinizi seçin, sonra değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Biçim", baslik: "Şerit, kıvrım ve burgu", ipucu: "Şerit duvardan öne döner, gölgesi günle değişir.", yer: "sol", sec: ["#grup-bicim .param-row"], odak: [0.3, 0, 0.6], ag: "^serit" },
      { ad: "Ölçü", baslik: "Boy, genişlik ve yön", ipucu: "Uzun şeritler gizli pimle birleşir.", yer: "sag", sec: ["#grup-olcu .param-row"], odak: [0.7, 0, 0.94] },
      { ad: "Renk", baslik: "Şerit başına renk", ipucu: "Duvarınızla zıt bir ton gölgeyi güçlendirir.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.6, 0, 0.2], ag: "^serit" },
    ],
    hazirSecici: "[data-hazir]",

    // Atölye paneli (kalınlık, duvar arası, STL, şablon) müşteriye kapalı
    gizle: [".yb-atolye"],
    devreDisiAtla: true,
    etiketler: {
      "sh-adet": "Şerit sayısı", "sh-kivrim": "Kıvrım", "sh-burgu": "Burgu", "sh-boy": "Boy", "sh-gen": "Şerit genişliği", "sh-yon": "Yön",
      "sh-renk-1": "1. şerit rengi", "sh-renk-2": "2. şerit rengi", "sh-renk-3": "3. şerit rengi",
    },
    birimler: { "sh-kivrim": "%", "sh-boy": "mm", "sh-gen": "mm" },

    // Şerit parçaları dik basılır: geniş kenarlık, üç çevre. Pim ve ayak yük taşır
    baski: [
      { ad: "serit", ayar: { wall_loops: "3", sparse_infill_density: "8%", top_shell_layers: "4", brim_type: "outer_only", brim_width: "8" } },
      { ad: "ayak|pim", sinif: "saglam" },
    ],

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Heykel ölçüsü", deger: h.olcu }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    // Duvar ve konsol "model" grubunun dışında: ölçülmez, basılmaz
    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
