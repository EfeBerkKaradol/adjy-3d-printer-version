/* İsimli eklemli ejderha — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_EJ; }

  window.ADJY_ARAC = {
    id: "eklemli-ejderha",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Tür", baslik: "Hayvanı seçin", ipucu: "Hazır bir modelle başlayabilir ya da ejderha, yılan ve kertenkele arasından seçebilirsiniz. Hepsi tek parça basılır, kutudan oynar hâlde çıkar.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar", "#grup-tur .param-row"] },
      { ad: "Boyut", baslik: "Boyunu seçin", ipucu: "Boğum arttıkça hayvan uzar ve daha çok kıvrılır. Uzun gövde baskıda kıvrılmış durur; elinize alınca açılır.", yer: "sol", sec: ["#grup-boyut .param-row"] },
      { ad: "Sırt", baslik: "Sırtını ve yüzünü seçin", ipucu: "Sırttaki dikenler, gövdenin pul dokusu ve göz biçimi.", yer: "sag", sec: ["#grup-sirt .param-row"] },
      { ad: "İsim", baslik: "İsmini yazın", ipucu: "Her sırt plakasına bir harf kabartılır. Türkçe harfler olduğu gibi basılır.", yer: "sag", sec: ["#grup-isim .param-row"] },
      { ad: "Renk", baslik: "Renkleri seçin", ipucu: "Tek renk, gövde ve sırt iki renk ya da isim ve gözler de ayrı renk: üç renk.", yer: "alt", sec: ["#grup-renk .param-row"] },
    ],

    gizle: [".yb-atolye"],
    devreDisiAtla: true,
    kutularHep: true,
    etiketler: {
      "ej-tur": "Hayvan",
      "ej-bogum": "Boğum sayısı",
      "ej-olcek": "Boy (%)",
      "ej-diken": "Sırt dikenleri",
      "ej-doku": "Gövde dokusu",
      "ej-goz": "Gözler",
      "ej-isim": "İsim",
      "ej-renk-duzen": "Renk düzeni",
      "ej-renk-govde": "Gövde rengi",
      "ej-renk-sirt": "Sırt rengi",
      "ej-renk-vurgu": "İsim ve göz rengi",
    },

    ozetEk: function () {
      var h = d();
      if (!h || !h.olcu) return [];
      var l = [{ ad: "Baskı ölçüsü", deger: h.olcu }];
      if (h.boy) l.push({ ad: "Açık boyu", deger: h.boy });
      return l;
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    // Ölçü çizgileri ve renkli baskı paketi: sahnedeki "model" grubu
    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
