/* Tank maketi — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_TM; }

  window.ADJY_ARAC = {
    id: "tank-maketi",
    // 7 temel rengin yanında bu ürüne özel kalanlar
    renkEk: ["Zeytin yeşili", "Kum"],
    ad: "Tank Maketi",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir maketle başlayın", ipucu: "Beğendiğinizi seçin, sonra değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Tank", baslik: "Ölçek ve donanım", ipucu: "Kule numarası gövdenin sağ yanına kabartma basılır.", yer: "sag", sec: ["#grup-tank .param-row"], odak: [0.5, 0.5, 0.7], yazilar: ["tm-no"] },
      { ad: "Kaide", baslik: "Kaide ve yazı", ipucu: "Arazide palet izleri tankın arkasında kalır.", yer: "sol", sec: ["#grup-kaide .param-row"], odak: [0.5, 0, 0.1], yazilar: ["tm-yazi", "tm-yazi2"], ag: "^(kaide|harf)" },
      { ad: "Renk", baslik: "Renkleri seçin", ipucu: "Boyasız: her parça kendi renginde basılır.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.5, 0.5, 0.4] },
    ],
    hazirSecici: "[data-hazir]",
    gizle: [".yb-atolye"],
    devreDisiAtla: true,
    etiketler: {
      "tm-olcek": "Ölçek", "tm-mg": "Kule makineli tüfeği", "tm-no": "Kule numarası", "tm-kaide": "Kaide", "tm-yazi": "Kaide yazısı", "tm-yazi2": "Alt satır", "tm-tip": "Yazı tipi",
      "tm-renk-govde": "Gövde rengi", "tm-renk-palet": "Palet rengi", "tm-renk-kaide": "Kaide rengi", "tm-renk-yazi": "Yazı rengi",
    },

    baski: [
      { ad: "tufek|mg", ayar: { layer_height: "0.12", wall_loops: "2", enable_support: "1", support_type: "tree(auto)" } },
      { ad: "namlu|pim", ayar: { layer_height: "0.16", wall_loops: "3", sparse_infill_density: "20%", brim_type: "outer_only", brim_width: "5" } },
      { ad: "kaide|harf", ayar: { wall_loops: "2", sparse_infill_density: "8%", top_shell_layers: "4", bottom_shell_layers: "3" } },
      { ad: "govde|karin|palet", ayar: { layer_height: "0.16", wall_loops: "2", sparse_infill_density: "8%" } },
    ],

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Toplam ölçü", deger: h.olcu }] : [];
    },
    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },
    hazirMi: function () { return !!(d() && d().hazir); },
    olcuCizgisi: { kok: function (sahne) { return sahne.getObjectByName("model") || null; } },
  };
})();
