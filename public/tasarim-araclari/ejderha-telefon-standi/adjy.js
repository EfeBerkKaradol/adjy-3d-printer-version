/* Ejderha telefon standı — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_YONTU; }

  window.ADJY_ARAC = {
    id: "ejderha-telefon-standi",
    // 7 temel rengin yanında bu ürüne özel kalanlar
    renkEk: ["Zümrüt", "Altın"],
    ad: "Ejderha Telefon Standı",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir ejderhayla başlayın", ipucu: "Beğendiğinizi seçin, sonra değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Duruş", baslik: "Duruş ve deri", ipucu: "Uyusun ya da nöbet tutsun.", yer: "sol", sec: ["#grup-durus .param-row"], odak: [0.3, 0.2, 0.25], ag: "^(ejder|bas)" },
      { ad: "Kanat", baslik: "Kanat ve boynuz", ipucu: "Telefon kanatlara yaslanır.", yer: "sag", sec: ["#grup-kanat .param-row"], odak: [0.85, 0.75, 0.8], ag: "^(kanat|boynuz)" },
      { ad: "Telefon", baslik: "Telefonunuz", ipucu: "Kalınlığı kılıfıyla ölçün.", yer: "sag", sec: ["#grup-telefon .param-row"], odak: [0.55, 0.45, 0.33] },
      { ad: "İsim", baslik: "İsim levhası", ipucu: "Boş bırakırsanız levha konmaz.", yer: "sag", sec: ["#grup-isim .param-row"], odak: [0.5, 0.02, 0.05], yazilar: ["et-yazi"], ag: "^(levha|yazi)" },
      { ad: "Renk", baslik: "Renkler", ipucu: "Her parçaya ayrı renk.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.7, 0.2, 0.05], ag: "^kaya" },
    ],
    hazirSecici: "[data-hazir]",

    // Atölye paneli (geçme payı, STL) müşteriye kapalı
    gizle: [".yb-atolye"],
    devreDisiAtla: true,
    etiketler: {
      "et-poz": "Duruş", "et-pul": "Deri", "et-sirt": "Sırt", "et-kanat": "Kanat", "et-boynuz": "Boynuz", "et-yon": "Telefonun duruşu", "et-kalin": "Kılıfıyla kalınlık",
      "et-yazi": "İsim levhası", "et-tip": "Yazı biçimi",
      "et-renk-ejder": "Ejderha rengi", "et-renk-kanat": "Kanat rengi", "et-renk-boynuz": "Boynuz ve yazı rengi", "et-renk-goz": "Göz rengi", "et-renk-kaya": "Kaya rengi",
    },
    birimler: { "et-kalin": "mm" },

    baski: [{ ad: "kaya|ejderha|bas|kanat", ayar: { sparse_infill_density: "8%", wall_loops: "2" } }],

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Stant ölçüsü", deger: h.olcu }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    // Ölçü çizgileri ve renkli baskı paketi: sahnedeki "model" grubu
    // (telefon ve kablo bu grubun dışında, basılmaz)
    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
