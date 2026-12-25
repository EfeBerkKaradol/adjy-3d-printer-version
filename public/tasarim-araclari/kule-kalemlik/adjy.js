/* Taş Kule Kalemlik — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_KK; }

  window.ADJY_ARAC = {
    id: "kule-kalemlik",
    // 7 temel rengin yanında bu ürüne özel kalanlar
    renkEk: ["Ceviz", "Yosun yeşili"],
    ad: "Taş Kule Kalemlik",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir kuleyle başlayın", ipucu: "Beğendiğinizi seçin, sonra değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Kule", baslik: "Kulenin biçimi ve taşı", ipucu: "Biçim, taş dokusu ve tepe.", yer: "sag", sec: ["#grup-kule .param-row"], odak: [0.5, 0.5, 0.8], ag: "^kule" },
      { ad: "Ölçü", baslik: "Çap, boy ve bölme", ipucu: "Standart kalemler her boyda rahat sığar.", yer: "sag", sec: ["#grup-olcu .param-row"], odak: [0.5, 0.5, 0.98] },
      { ad: "Eşyalar", baslik: "Çevresine ne koyalım?", ipucu: "Önce yeri, sonra eşyayı seçin; istemediğinizi boş bırakın.", yer: "sol", sec: ["#grup-esya .param-row"], odak: [0.85, 0.2, 0.2], ag: "^(kitap|iksir|fener|fici|merdiven|sarmasik|mantar|kedi)" },
      { ad: "Tabela", baslik: "Kapının üstündeki yazı", ipucu: "Boş bırakırsanız tabela konmaz.", yer: "sol", sec: ["#grup-isim .param-row"], odak: [0.45, 0.05, 0.42], yazilar: ["kk-yazi"], ag: "^(levha|harf)" },
      { ad: "Renk", baslik: "Renkleri seçin", ipucu: "Her parça kendi renginde basılır, elde birleştirilir.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.5, 0.1, 0.1], ag: "^arazi" },
    ],
    hazirSecici: "[data-hazir]",

    // Atölye paneli (geçme payı, STL) müşteriye kapalı
    gizle: [".yb-atolye"],
    devreDisiAtla: true,
    etiketler: { "kk-bicim": "Kule biçimi", "kk-tas": "Taş dokusu", "kk-tac": "Kulenin tepesi", "kk-cap": "Kule çapı", "kk-boy": "Kule boyu", "kk-bolme": "İç bölme", "kk-esya1": "Sağ ön", "kk-esya2": "Sol ön", "kk-esya3": "Sağ yan", "kk-esya4": "Sol yan", "kk-esya5": "Arka", "kk-yazi": "Tabela yazısı", "kk-tip": "Yazı tipi", "kk-renk-tas": "Taş rengi", "kk-renk-zemin": "Zemin rengi", "kk-renk-ahsap": "Ahşap rengi", "kk-renk-vurgu": "Eşya rengi 1", "kk-renk-vurgu2": "Eşya rengi 2" },
    birimler: { "kk-cap": "mm", "kk-boy": "mm" },

    // Kabuk ve az dolgu yeter; ölçüm bu ayarlarla yapıldı
    baski: [{ ad: ".", ayar: { wall_loops: "2", sparse_infill_density: "10%", top_shell_layers: "4", bottom_shell_layers: "3" } }],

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
