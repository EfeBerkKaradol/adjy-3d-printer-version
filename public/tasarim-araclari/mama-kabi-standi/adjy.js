/* İsimli yükseltilmiş mama kabı standı — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_MK; }

  window.ADJY_ARAC = {
    id: "mama-kabi-standi",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Kaplar", baslik: "Kabınızı ölçün", ipucu: "Kap sayısı ve kabın ölçüleri.", yer: "sol", sec: ["#grup-kap .param-row"], odak: [0.5, 0.5, 1] },
      { ad: "Yükseklik", baslik: "Yükseklik", ipucu: "Kabın ağzı göğüs hizasında olsun.", yer: "sag", sec: ["#grup-yukseklik .yb-hazirlar", "#grup-yukseklik .param-row"], odak: [0, 0, 0.5] },
      { ad: "İsim", baslik: "İsim", ipucu: "Ön levhaya yazılır.", yer: "sag", sec: ["#grup-isim .param-row"], odak: [0.5, 0, 0.55], yazilar: ["mk-isim"] },
      { ad: "Renk", baslik: "Renkler", ipucu: "Stand ve yazı ayrı renk.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0, 0.55, 0.35] },
    ],

    // Tek tıkla tam ürün: kap, boy, isim ve renk birlikte
    hazirlar: [
      { ad: "Kedi kabı", alt: "Tek kap, pembe", alanlar: { "mk-kap-sayi": "1", "mk-govde": 120, "mk-dudak": 140, "mk-derinlik": 45, "mk-yukseklik": 70, "mk-isim": "Minnoş", "mk-yazi-tipi": "elyazisi", "mk-yazi-turu": "kabartma", "mk-simge": "balik", "mk-renk-govde": "pembe", "mk-renk-yazi": "beyaz", "mk-isim-x": 0, "mk-isim-y": 0, "mk-isim-s": 100 } },
      { ad: "Köpek kabı", alt: "Orta boy, krem", alanlar: { "mk-kap-sayi": "1", "mk-govde": 145, "mk-dudak": 165, "mk-derinlik": 55, "mk-yukseklik": 120, "mk-isim": "Pamuk", "mk-yazi-tipi": "yuvarlak", "mk-yazi-turu": "kabartma", "mk-simge": "pati", "mk-renk-govde": "krem", "mk-renk-yazi": "kiremit", "mk-isim-x": 0, "mk-isim-y": 0, "mk-isim-s": 100 } },
      { ad: "Büyük köpek", alt: "Yüksek, antrasit", alanlar: { "mk-kap-sayi": "1", "mk-govde": 170, "mk-dudak": 195, "mk-derinlik": 75, "mk-yukseklik": 170, "mk-isim": "Zeytin", "mk-yazi-tipi": "modern", "mk-yazi-turu": "kabartma", "mk-simge": "kemik", "mk-renk-govde": "antrasit", "mk-renk-yazi": "hardal", "mk-isim-x": 0, "mk-isim-y": 0, "mk-isim-s": 100 } },
      { ad: "İkili kedi", alt: "Mama ve su", alanlar: { "mk-kap-sayi": "2", "mk-govde": 95, "mk-dudak": 108, "mk-derinlik": 40, "mk-yukseklik": 70, "mk-isim": "Tarçın", "mk-yazi-tipi": "elyazisi", "mk-yazi-turu": "kabartma", "mk-simge": "balik", "mk-renk-govde": "mavi", "mk-renk-yazi": "beyaz", "mk-isim-x": 0, "mk-isim-y": 0, "mk-isim-s": 100 } },
      { ad: "İkili köpek", alt: "Adaçayı yeşili", alanlar: { "mk-kap-sayi": "2", "mk-govde": 100, "mk-dudak": 109, "mk-derinlik": 50, "mk-yukseklik": 120, "mk-isim": "Karamel", "mk-yazi-tipi": "yuvarlak", "mk-yazi-turu": "kabartma", "mk-simge": "pati", "mk-renk-govde": "adacayi", "mk-renk-yazi": "beyaz", "mk-isim-x": 0, "mk-isim-y": 0, "mk-isim-s": 100 } },
    ],

    // Kabartma ya da oyma: çoğu kişi değiştirmez
    gelismis: [".param-row:has(#mk-yazi-turu)"],

    gizle: [".yb-atolye", "#mk-yer-satir"],

    // 2B yerleşim: ismi levhanın yüzünde sürükleyerek yerleştirme
    yerlesim2b: {
      adim: "İsim",
      baslik: "Yerleşim: sürükleyin, köşeden büyütün",
      yuz: function () {
        var y = d() && d().yerlesim && d().yerlesim();
        return y ? { w: y.w, h: y.h, guvenli: y.guvenli } : null;
      },
      ogeler: [
        {
          id: "isim", ad: "İsim", x: "mk-isim-x", y: "mk-isim-y", s: "mk-isim-s", yazi: "mk-isim",
          kutu: function () {
            var y = d() && d().yerlesim && d().yerlesim();
            return y && y.ogeler.isim ? y.ogeler.isim.kutu : null;
          },
          metin: function () { var e = document.getElementById("mk-isim"); return e ? e.value : ""; },
        },
      ],
    },
    devreDisiAtla: true,
    kutularHep: true,
    etiketler: {
      "mk-kap-sayi": "Kap sayısı",
      "mk-govde": "Kabın gövde çapı",
      "mk-dudak": "Kabın kenar çapı",
      "mk-derinlik": "Kabın derinliği",
      "mk-yukseklik": "Stand yüksekliği",
      "mk-isim": "İsim",
      "mk-yazi-tipi": "Yazı tipi",
      "mk-yazi-turu": "Yazı",
      "mk-simge": "Simge",
      "mk-renk-govde": "Stand rengi",
      "mk-renk-yazi": "Yazı rengi",
      "mk-isim-x": "İsim yatay konum (mm)",
      "mk-isim-y": "İsim dikey konum (mm)",
      "mk-isim-s": "İsim boyutu (%)",
    },

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Stand ölçüsü", deger: h.olcu }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    // Ölçü çizgileri ve renkli baskı paketi: sahnedeki "model" grubu
    // (yarı saydam kaplar bu grubun dışında; baskıya girmez)
    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
