/* Desenli kedi heykeli — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_DK; }

  window.ADJY_ARAC = {
    id: "desenli-kedi",
    // 7 temel rengin yanında bu ürüne özel kalanlar
    renkEk: ["Turuncu", "Altın (ipek)"],
    ad: "Desenli Kedi Heykeli",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir kediyle başlayın", ipucu: "Beğendiğinizi seçin, sonra değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Desen", baslik: "Gövdenin deseni", ipucu: "Desen gövdeyi delikli bir kafese çevirir.", yer: "sag", sec: ["#grup-desen .param-row"], odak: [0.5, 0.5, 0.35], ag: "^govde" },
      { ad: "Kedi", baslik: "Kulak, göz ve kuyruk", ipucu: "Kedinizin duruşunu seçin.", yer: "sag", sec: ["#grup-kedi .param-row"], odak: [0.5, 0.5, 0.75], ag: "^(bas|govde)" },
      { ad: "Ölçü", baslik: "Boy ve ışık", ipucu: "LED mum alttan girer; gerçek mum kullanmayın.", yer: "sag", sec: ["#grup-olcu .param-row"], odak: [0.5, 0.5, 0.4] },
      { ad: "İsim", baslik: "İsim plakası", ipucu: "Kedinizin adı; boş bırakırsanız plaka olmaz.", yer: "sol", sec: ["#grup-yazi .param-row"], odak: [0.5, 0, 0.06], yazilar: ["dk-yazi"], ag: "^(plaket|harf)" },
      { ad: "Renk", baslik: "Renkleri seçin", ipucu: "Her parça ayrı renkte basılır.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.5, 0.5, 0.4] },
    ],
    hazirSecici: "[data-hazir]",

    // Atölye paneli (ölçüler, STL) müşteriye kapalı
    gizle: [".yb-atolye"],
    devreDisiAtla: true,
    etiketler: {
      "dk-desen": "Desen", "dk-yog": "Desen sıklığı", "dk-boy": "Kedi boyu", "dk-kulak": "Kulaklar", "dk-goz": "Gözler", "dk-kuyruk": "Kuyruk", "dk-led": "LED mum yeri", "dk-yazi": "Plaka yazısı", "dk-tip": "Yazı tipi",
      "dk-renk-govde": "Gövde rengi", "dk-renk-bas": "Baş rengi", "dk-renk-tasma": "Tasma rengi", "dk-renk-kaide": "Kaide rengi", "dk-renk-yazi": "Yazı rengi",
    },
    birimler: { "dk-boy": "mm" },

    baski: [
      { ad: "plaka|plaket|harf", sinif: "levha" },
      // 3 çevre kabuğu doldurur; yıldırım dolgu yalnız baş, ayak ve kaide tavanını taşır
      { ad: "govde|bas|tasma|kaide", ayar: { wall_loops: "3", sparse_infill_pattern: "lightning", sparse_infill_density: "10%" } },
    ],

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Heykel ölçüsü", deger: h.olcu }] : [];
    },
    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },
    hazirMi: function () { return !!(d() && d().hazir); },
    olcuCizgisi: { kok: function (sahne) { return sahne.getObjectByName("model") || null; } },
  };
})();
