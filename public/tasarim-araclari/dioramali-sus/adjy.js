/* Sahneli Yılbaşı Topu — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_DS; }

  window.ADJY_ARAC = {
    id: "dioramali-sus",
    // 7 temel rengin yanında bu ürüne özel kalanlar
    renkEk: ["Koyu yeşil", "Altın (ipek)"],
    ad: "Sahneli Yılbaşı Topu",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir sahneyle başlayın", ipucu: "Beğendiğinizi seçin, sonra değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Sahne", baslik: "Topun içine ne koyalım?", ipucu: "Önce yeri, sonra öğeyi seçin.", yer: "sag", sec: ["#grup-sahne .param-row"], odak: [0.5, 0.4, 0.45], ag: "^(ev|cam|kardanadam|hediye|fener|kopru)-" },
      { ad: "Fon", baslik: "Arka plan ve gökyüzü", ipucu: "Sahnenin arkasında duran fon ve kabartma gök.", yer: "sag", sec: ["#grup-fon .param-row"], odak: [0.4, 0.8, 0.6], ag: "^(fon|gok|isiklar)" },
      { ad: "İsim", baslik: "İsim ve yıl", ipucu: "Topun önünde kabartma yazılır; boş bırakabilirsiniz.", yer: "sol", sec: ["#grup-isim .param-row"], odak: [0.5, 0.05, 0.2], yazilar: ["ds-isim", "ds-yil"], ag: "^(panel|yazi)" },
      { ad: "Top", baslik: "Yüzey, çap ve duruş", ipucu: "Dala asın ya da ayağıyla masaya koyun.", yer: "sol", sec: ["#grup-top .param-row"], odak: [0.95, 0.4, 0.5], ag: "^(cerceve|arka|ayak)" },
      { ad: "Renk", baslik: "Renkleri seçin", ipucu: "Her parça kendi renginde basılır, elde birleştirilir.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.5, 0.1, 0.9], ag: "^baslik" },
    ],
    hazirSecici: "[data-hazir]",

    // Atölye paneli (geçme payı, STL) müşteriye kapalı
    gizle: [".yb-atolye"],
    devreDisiAtla: true,
    etiketler: { "ds-sol": "Sol", "ds-orta": "Orta", "ds-sag": "Sağ", "ds-fon": "Fon", "ds-gok": "Gökyüzü", "ds-isim": "İsim", "ds-yil": "Alt satır", "ds-tip": "Yazı tipi", "ds-doku": "Topun yüzeyi", "ds-cap": "Topun çapı", "ds-ayak": "Masa ayağı", "ds-renk-top": "Top rengi", "ds-renk-cerceve": "Çerçeve rengi", "ds-renk-yazi": "Yazı rengi", "ds-renk-gok": "Gök rengi", "ds-renk-fon": "Fon rengi", "ds-renk-vurgu": "Atkı ve hediye rengi", "ds-renk-altin": "Askı ve ışık rengi" },
    birimler: { "ds-cap": "mm" },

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
