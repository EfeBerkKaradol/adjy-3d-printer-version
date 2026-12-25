/* Soyut masa heykeli — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_SH; }

  window.ADJY_ARAC = {
    id: "soyut-heykel",
    // 7 temel rengin yanında bu ürüne özel kalanlar
    renkEk: ["Altın (ipek)", "Bakır (ipek)"],
    ad: "Soyut Masa Heykeli",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir heykelle başlayın", ipucu: "Beğendiğinizi seçin, sonra değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Biçim", baslik: "Heykelin biçimi", ipucu: "Biçim, burulma ve yüzey.", yer: "sag", sec: ["#grup-bicim .param-row"], odak: [0.5, 0.5, 0.75], ag: "^(govde|ust)" },
      { ad: "Boy", baslik: "Heykelin boyu", ipucu: "Kaide boya göre kendiliğinden büyür, heykel devrilmez.", yer: "sag", sec: ["#grup-olcu .param-row", "#sh-boy-not"], odak: [0.5, 0.5, 0.98] },
      { ad: "Kaide", baslik: "Kaide ve yazı", ipucu: "İsim, tarih ya da kısa bir söz; boş bırakırsanız kaide düz kalır.", yer: "sol", sec: ["#grup-kaide .param-row", "#grup-yazi .param-row"], odak: [0.5, 0, 0.05], yazilar: ["sh-yazi", "sh-yazi2"], ag: "^(kaide|plaket|harf)" },
      { ad: "Renk", baslik: "Renkleri seçin", ipucu: "İpek renkler ışıkta metal gibi parlar.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.5, 0.5, 0.4] },
    ],
    hazirSecici: "[data-hazir]",

    // Atölye paneli (geçme payı, sarkma sınırı, STL) müşteriye kapalı
    gizle: [".yb-atolye"],
    // Seçili biçime ait olmayan sayılar devre dışı: özete girmez
    devreDisiAtla: true,
    etiketler: {
      "sh-bicim": "Biçim", "sh-halka": "Halka sayısı", "sh-dil": "Alev dili", "sh-kol": "Kol sayısı", "sh-dalga": "Boğum sayısı", "sh-burgu": "Burulma", "sh-yuzey": "Yüzey",
      "sh-boy": "Heykel boyu", "sh-kaide": "Kaide biçimi", "sh-yazi": "Kaide yazısı", "sh-yazi2": "Alt satır", "sh-tip": "Yazı tipi",
      "sh-renk-heykel": "Heykel rengi", "sh-renk-kaide": "Kaide rengi", "sh-renk-yazi": "Yazı rengi",
    },
    birimler: { "sh-boy": "mm", "sh-burgu": "%" },

    baski: [
      { ad: "plaket|harf", sinif: "levha" },
      // Heykel: ince kollar; 2 çevre ve az dolgu yeter
      { ad: "govde|ust", ayar: { wall_loops: "2", sparse_infill_density: "8%" } },
      { ad: "kaide", ayar: { wall_loops: "2", sparse_infill_density: "8%", top_shell_layers: "4", bottom_shell_layers: "3" } },
    ],

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Kaideyle ölçü", deger: h.olcu }] : [];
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
