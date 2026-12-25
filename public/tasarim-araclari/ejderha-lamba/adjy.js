/* Ejderha başlı lamba — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_YONTU; }

  window.ADJY_ARAC = {
    id: "ejderha-lamba",
    renkEk: ["Zümrüt", "Altın"],
    // 7 temel rengin yanında bu ürüne özel kalanlar
    ad: "Ejderha Başlı Lamba",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir ejderhayla başlayın", ipucu: "Beğendiğinizi seçin, sonra değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Ağız", baslik: "Ağız ve ışık", ipucu: "Işık ağızdan, gözlerden ve boyundan çıkar.", yer: "sol", sec: ["#grup-agiz .param-row"], odak: [0.5, 0.05, 0.6], ag: "^dis" },
      { ad: "Boynuz", baslik: "Boynuzlar", ipucu: "Dört aile, istediğiniz uzunlukta.", yer: "sag", sec: ["#grup-boynuz .param-row"], odak: [0.8, 0.75, 0.9], ag: "^boynuz" },
      { ad: "Deri", baslik: "Deri ve yele", ipucu: "Pulların biçimi ve sırt yelesi.", yer: "sag", sec: ["#grup-deri .param-row"], odak: [0.7, 0.75, 0.35], ag: "^yarim" },
      { ad: "Kaide", baslik: "Boy, kaide ve isim", ipucu: "Boş bırakırsanız levha konmaz.", yer: "sol", sec: ["#grup-kaide .param-row"], odak: [0.5, 0.3, 0.05], yazilar: ["el-yazi"], ag: "^(kaide|levha)" },
      { ad: "Renk", baslik: "Renkler", ipucu: "Dört parça, dört renk.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.5, 0.4, 0.4] },
    ],
    hazirSecici: "[data-hazir]",

    // Atölye paneli (geçme payı, STL) müşteriye kapalı
    gizle: [".yb-atolye"],
    devreDisiAtla: true,
    etiketler: {
      "el-agiz": "Ağız açıklığı", "el-yarik": "Boyunda ışık yarıkları", "el-boynuz": "Boynuz", "el-boynuz-boy": "Boynuz uzunluğu", "el-pul": "Deri", "el-yele": "Yele",
      "el-boy": "Lamba boyu", "el-kaide": "Kaide", "el-yazi": "İsim levhası", "el-tip": "Yazı biçimi",
      "el-renk-govde": "Ejderha rengi", "el-renk-boynuz": "Boynuz, diş ve yazı rengi", "el-renk-goz": "Göz rengi", "el-renk-kaide": "Kaide rengi",
    },
    birimler: { "el-boy": "mm", "el-agiz": "°", "el-boynuz-boy": "%" },

    // Kalın kabuk değil, ince: 2 çevre ve seyrek dolgu; ağırlık kaidede
    baski: [
      { ad: "yarim", ayar: { sparse_infill_density: "5%", wall_loops: "2" } },
      { ad: "kaide", ayar: { sparse_infill_density: "10%", wall_loops: "2" } },
    ],

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Lamba ölçüsü", deger: h.olcu }] : [];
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
