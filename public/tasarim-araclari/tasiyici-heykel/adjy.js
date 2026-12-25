/* Taşıyıcı Heykel — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_TH; }

  window.ADJY_ARAC = {
    id: "tasiyici-heykel",
    ad: "Taşıyıcı Heykel",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir heykelle başlayın", ipucu: "Beğendiğinizi seçin, sonra değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Taşıdığı", baslik: "Ne taşısın?", ipucu: "Meyve kasesi, saksı ya da telefonunuz.", yer: "sag", sec: ["#grup-yuk .param-row", "#th-saksi-not"], odak: [0.5, 0.4, 0.85], ag: "^yuk" },
      { ad: "Figür", baslik: "Duruş ve yüzey", ipucu: "Yumuşak yüzey kumaşı, fasetli yüzey yontma taşı andırır.", yer: "sag", sec: ["#grup-figur .param-row"], odak: [0.5, 0.4, 0.5], ag: "^figur" },
      { ad: "Kaide", baslik: "Kaide ve yazısı", ipucu: "Yazıyı boş bırakırsanız kaide düz kalır.", yer: "sol", sec: ["#grup-kaide .param-row"], odak: [0.5, 0.05, 0.05], yazilar: ["th-y1", "th-y2"], ag: "^(kaide|plaket|yazi)" },
      { ad: "Renk", baslik: "Renkleri seçin", ipucu: "Her parça kendi renginde basılır, elde birleştirilir.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.5, 0.3, 0.6], ag: "^(figur|yuk)" },
    ],
    hazirSecici: "[data-hazir]",

    // Atölye paneli (geçme payı, STL) müşteriye kapalı
    gizle: [".yb-atolye"],
    devreDisiAtla: true,
    etiketler: { "th-yuk": "Taşıdığı", "th-desen": "Kap deseni", "th-cap": "Kap çapı", "th-poz": "Duruş", "th-kol": "Tutuş", "th-yuzey": "Yüzey", "th-boy": "Büyüklük", "th-kaide": "Kaide biçimi", "th-y1": "Kaide yazısı", "th-y2": "Alt satır", "th-tip": "Yazı tipi", "th-renk-figur": "Figür rengi", "th-renk-yuk": "Taşıdığının rengi", "th-renk-kaide": "Kaide rengi", "th-renk-yazi": "Yazı rengi" },
    birimler: { "th-cap": "mm", "th-boy": "%" },

    // Kabuk ve az dolgu yeter; ölçüm bu ayarlarla yapıldı
    baski: [{ ad: "figur|yuk", ayar: { wall_loops: "2", sparse_infill_density: "10%", top_shell_layers: "4", bottom_shell_layers: "3", brim_type: "outer_only", brim_width: "5" } }, { ad: ".", ayar: { wall_loops: "2", sparse_infill_density: "10%", top_shell_layers: "4", bottom_shell_layers: "3" } }],

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Ölçü", deger: h.olcu }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () { return !!(d() && d().hazir); },

    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
