/* Labirentli hediye kutusu — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_LK; }

  window.ADJY_ARAC = {
    id: "labirent-kutu",
    ad: "Labirentli Hediye Kutusu",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Başla", baslik: "Bir kutu seçin", ipucu: "Kapak gizli labirentle açılır.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"], odak: [0.25, 0.08, 0.06] },
      { ad: "Labirent", baslik: "Ne kadar zor?", ipucu: "Labirent kapağın altında saklı kalır.", yer: "sol", sec: ["#grup-labirent .param-row"], odak: [0.22, 0.02, 0.5] },
      { ad: "Ölçü", baslik: "İçine ne girecek?", ipucu: "Kutu hediyenin etrafına kurulur.", yer: "sol", sec: ["#grup-olcu .yb-hazirlar", "#grup-olcu .param-row"], odak: [0.25, 0.5, 0.86] },
      { ad: "Yazı", baslik: "Kapak yazısı", ipucu: "Kapağın üstüne kabarık basılır.", yer: "sag", sec: ["#grup-yazi .param-row"], odak: [0.75, 0.45, 1], yazilar: ["lk-isim", "lk-not"] },
      { ad: "Renk", baslik: "Doku ve renkler", ipucu: "Kapak dokusu ve üç renk.", yer: "alt", sec: ["#grup-doku .param-row", "#grup-renk .param-row"], odak: [0.78, 0.04, 0.45] },
    ],

    // Aracın kendi hazır kutuları (ölçü düğmeleri data-hazir taşımaz)
    hazirSecici: "[data-hazir]",
    gizle: [".yb-atolye", "#lk-yer-satir"],
    // Labirent numarası ince ayar ("Yeni labirent" düğmesi açık kalır)
    gelismis: ['label[for="lk-tohum"]', "#lk-tohum", ".adjy-adim .yb-not:not([id])"],
    // 2B yerleşim: kapak yazısını (isim + not) kapakta sürükleyip büyütme
    yerlesim2b: {
      adim: "Yazı",
      baslik: "Yerleşim: sürükleyin, köşeden büyütün",
      yuz: function () {
        var y = d() && d().yerlesim && d().yerlesim();
        return y ? { w: y.w, h: y.h, kontur: y.kontur } : null;
      },
      ogeler: [
        {
          id: "yazi", ad: "Kapak yazısı", x: "lk-yazi-x", y: "lk-yazi-y", s: "lk-yazi-s", yazi: "lk-isim",
          kutu: function () {
            var y = d() && d().yerlesim && d().yerlesim();
            return y && y.ogeler.yazi ? y.ogeler.yazi.kutu : null;
          },
          metin: function () {
            var e = document.getElementById("lk-isim"), n = document.getElementById("lk-not");
            return (e && e.value) || (n && n.value) || "";
          },
        },
      ],
    },
    kutularHep: true,
    etiketler: {
      "lk-zorluk": "Zorluk",
      "lk-katman": "Kat",
      "lk-tohum": "Labirent numarası",
      "lk-cap": "İç çap",
      "lk-yuk": "İç yükseklik",
      "lk-isim": "İsim",
      "lk-not": "Küçük not",
      "lk-yazi-tipi": "Yazı tipi",
      "lk-doku": "Kapak dokusu",
      "lk-renk-govde": "Gövde rengi",
      "lk-renk-kapak": "Kapak rengi",
      "lk-renk-yazi": "Yazı rengi",
      "lk-gorunum": "Önizleme",
      "lk-yazi-x": "Yazı yatay konum (mm)",
      "lk-yazi-y": "Yazı dikey konum (mm)",
      "lk-yazi-s": "Yazı boyutu (%)",
    },

    ozetEk: function () {
      var h = d();
      if (!h) return [];
      var s = [];
      if (h.olcu) s.push({ ad: "Kutu ölçüsü", deger: h.olcu });
      if (h.labirent) s.push({ ad: "Labirent", deger: h.labirent });
      return s;
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    // Ölçü çizgileri ve renkli baskı paketi: sahnedeki "model" grubu
    // (çözüm yolu çizgisi "baglam-" adıyla bu grubun dışında)
    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
