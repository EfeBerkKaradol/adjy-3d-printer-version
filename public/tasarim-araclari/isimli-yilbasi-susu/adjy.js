/* İsimli yılbaşı süsü — mağaza köprüsü ayarı */
(function () {
  function yb() { return window.__ADJY_YB; }

  window.ADJY_ARAC = {
    id: "isimli-yilbasi-susu",
    renkDar: true,
    // 7 temel rengin yanında bu ürüne özel kalanlar
    renkEk: ["Çam yeşili", "Altın"],

    // Geniş ekranda model ortada, ayarlar iki yanda (bkz. kopru.css)
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    // odak: modelin kutusunda [x, y, z] kesirleri; süs yatık, y süsün boyu, z kalınlık
    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir süsle başlayın", ipucu: "Beğendiğinizi seçin, sonra değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Şekil", baslik: "Süsün şekli", ipucu: "Madalyon, yıldız, çan, pati…", yer: "sol", sec: ["#grup-sekil .param-row"], odak: [0.06, 0.45, 0.5], ag: "^govde$" },
      { ad: "Yazı", baslik: "İsmi yazın", ipucu: "Türkçe harfler olduğu gibi basılır.", yer: "sol", sec: ["#grup-yazi .param-row"], odak: [[0.5, 0.42, 1], [0.5, 0.25, 1]], yazilar: ["yb-isim", "yb-yil"] },
      { ad: "Motif", baslik: "Motif ya da logo", ipucu: "Motif yazının üstünde kabarır.", yer: "sag", sec: ["#grup-motif .param-row"], odak: [0.5, 0.7, 1] },
      { ad: "Yerleşim", baslik: "Yazı ve motifin yeri", ipucu: "Sürükleyin, köşesinden büyütün.", yer: "sag", sec: ["#grup-yerlesim .param-row"], odak: [0.5, 0.5, 1] },
      { ad: "Ölçü", baslik: "Ölçü ve askı", ipucu: "Ağaç için 70–90 mm iyi.", yer: "sag", sec: ["#grup-olcu .param-row", "#grup-ayrinti .param-row"], odak: [[0.97, 0.45, 0.4], [0.5, 0.97, 0.5]] },
      { ad: "Renk", baslik: "Renkleri seçin", ipucu: "Gövde ve yazı ayrı renk.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.22, 0.25, 0.5] },
    ],
    hazirSecici: "[data-hazir]",

    // Kalınlık sabit (3,6 mm); baskı ayarları atölyede. Kutulu setler artık
    // ayrı üründe (yilbasi-hediye-kutusu): set kipi yalnız atölyede (eski siparişler)
    gizle: [".yb-atolye", "#satir-kalinlik", "#grup-set"],
    gelismis: ["#yb-esik-satir", "#yb-yerlesim-ince"],
    ozetHaric: ["yb-set-veri", "yb-set-aktif", "yb-motif-x", "yb-motif-y", "yb-motif-s", "yb-isim-x", "yb-isim-y", "yb-isim-s", "yb-yil-x", "yb-yil-y", "yb-yil-s"],
    kutularHep: true,
    etiketler: { "yb-yil": "Alt satır", "yb-isim": "İsim", "yb-set": "Kutulu set", "yb-kapak-yazi": "Kapak yazısı", "yb-kapak-alt": "Kapak alt satırı" },

    ozetEk: function () {
      var h = yb();
      if (!h || !h.olcu) return [];
      // Set: her süs ayrı satır (form alanları yalnız seçili süsü gösterir)
      if (h.set) return [{ ad: "Set ölçüsü", deger: h.olcu }].concat(h.set.ozet);
      return [{ ad: "Süs ölçüsü", deger: h.olcu }];
    },

    olcum: {
      kutleG: { oku: function () { return yb() ? yb().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return yb() ? yb().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(yb() && yb().hazir);
    },

    // 2B yerleşim: seçili süsün yüzünde isim, alt satır ve motif
    yerlesim2b: {
      adim: "Yerleşim",
      baslik: "Sürükleyin, köşesinden büyütün",
      yuz: function () {
        var y = yb() && yb().yerlesim && yb().yerlesim();
        return y ? { w: y.w, h: y.h, kontur: y.kontur } : null;
      },
      ogeler: (function () {
        function kutu(ad) {
          return function () {
            var y = yb() && yb().yerlesim && yb().yerlesim();
            return y && y.kutular[ad] ? y.kutular[ad] : null;
          };
        }
        function deger(id) { var e = document.getElementById(id); return e ? e.value : ""; }
        return [
          { id: "isim", ad: "İsim", x: "yb-isim-x", y: "yb-isim-y", s: "yb-isim-s", yazi: "yb-isim", kutu: kutu("isim"), metin: function () { return deger("yb-isim") || "İsim"; } },
          { id: "yil", ad: "Alt satır", x: "yb-yil-x", y: "yb-yil-y", s: "yb-yil-s", yazi: "yb-yil", kutu: kutu("yil"), metin: function () { return deger("yb-yil") || "Alt satır"; } },
          { id: "motif", ad: "Motif", x: "yb-motif-x", y: "yb-motif-y", s: "yb-motif-s", kutu: kutu("motif"), metin: "Motif" },
        ];
      })(),
    },

    // Ölçü çizgileri ve renkli paket: sahnedeki "model" grubu
    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
