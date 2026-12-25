/* Kahraman amblemi — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_KA; }

  window.ADJY_ARAC = {
    id: "kahraman-amblemi",
    renkDar: true,
    ad: "Kahraman Amblemi",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Bir amblemle başlayın", ipucu: "Seçin, sonra istediğinizi değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Biçim", baslik: "Amblemin biçimi ve ölçüsü", ipucu: "Daire, kalkan, altıgen ya da elmas.", yer: "sol", sec: ["#grup-bicim .param-row"], odak: [0.5, 0.97, 0.5] },
      { ad: "Simge", baslik: "Simgenizi seçin", ipucu: "Seçin, sonra yerini sürükleyin.", yer: "sag", sec: ["#grup-simge .param-row"], odak: [0.5, 0.5, 1], yazilar: ["ka-harf"] },
      { ad: "Süsleme", baslik: "Patlama, noktalar ve bordür", ipucu: "Patlama yıldızı simgenin arkasında durur.", yer: "sag", sec: ["#grup-susleme .param-row"], odak: [[0.5, 0.15, 0.8], [0.95, 0.5, 0.8]] },
      { ad: "Renk", baslik: "Renkleri seçin", ipucu: "Üç renk, tek baskıda.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.12, 0.5, 0.6] },
    ],

    // Kendi hazır düğmeleri: küçük resimler bu sırayla eşleşir
    hazirSecici: "[data-hazir]",

    // Mühendislik değerleri atölyede; yerleşim alanlarını 2B düzenleyici yazar
    gizle: [".yb-atolye", "#ka-yer-satir"],

    // 2B yerleşim: simgeyi amblemin yüzünde sürükleyerek yerleştirme
    yerlesim2b: {
      adim: "Simge",
      baslik: "Yerleşim: sürükleyin, köşeden büyütün",
      yuz: function () {
        var y = d() && d().yerlesim && d().yerlesim();
        return y ? { w: y.w, h: y.h, kontur: y.kontur, guvenli: y.guvenli } : null;
      },
      ogeler: [
        {
          id: "simge", ad: "Simge", x: "ka-simge-x", y: "ka-simge-y", s: "ka-simge-s",
          kutu: function () {
            var y = d() && d().yerlesim && d().yerlesim();
            return y && y.ogeler.simge ? y.ogeler.simge.kutu : null;
          },
          metin: function () {
            var t = document.getElementById("ka-simge");
            var v = t ? t.value : "";
            if (v === "harf") return (document.getElementById("ka-harf") || {}).value || "";
            return v === "yildirim" ? "Yıldırım" : v === "tac" ? "Taç" : "Simge";
          },
          // Yalnız harf seçiliyse kutuda yerinde değiştirilir
          get yazi() {
            var t = document.getElementById("ka-simge");
            return t && t.value === "harf" ? "ka-harf" : null;
          },
        },
      ],
    },

    kutularHep: true,
    etiketler: {
      "ka-harf": "Baş harf",
      "ka-simge-x": "Simge yatay konum (mm)",
      "ka-simge-y": "Simge dikey konum (mm)",
      "ka-simge-s": "Simge boyutu (%)",
    },

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Amblem ölçüsü", deger: h.olcu }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
