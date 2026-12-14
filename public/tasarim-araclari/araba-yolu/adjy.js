/* Oyuncak araba yolu — mağaza köprüsü ayarı */
(function () {
  // Yolda her parçanın kendi değeri olan alanlar. Birden çok parça varsa
  // formda yalnızca seçili parça durur; özete parça listesi yazılır.
  var PARCA_ALAN = [
    "hw-tip", "hw-uzunluk", "hw-yaricap", "hw-aci", "hw-cap", "hw-yukselme",
    "hw-inis", "hw-egim", "hw-korkuluk", "hw-yon", "hw-ayak",
  ];
  function hw() { return window.__ADJY_HW; }
  function cokParca() { var h = hw(); return !!(h && h.n > 1); }

  window.ADJY_ARAC = {
    id: "araba-yolu",

    // Geniş ekranda model ortada, ayarlar iki yanda (bkz. kopru.css)
    yerlesim: { kap: ".hw-izgara", panel: ".hw-panel", sahne: ".hw-sahne" },

    // Ayarlar numaralı adımlara ayrılır. yer: adımın modelin neresinde duracağı
    // (sol | sag | alt). sec: o adıma taşınan öğeler. ad: rehber çubuğundaki kısa ad.
    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir pistle başlayın", ipucu: "Tek tıkla pist; ＋ ile kendi yolunuz.", yer: "sol", sec: ["#grup-yollar .hw-yollar"] },
      { ad: "Yol", baslik: "Parça ekleyin", ipucu: "Değiştirmek istediğiniz parçaya dokunun.", yer: "alt", sec: ["#grup-yolum .hw-zincir-kap"], odak: [0.55, 0.36, 1] },
      { ad: "Parça", baslik: "Parçanın tipi", ipucu: "Viraj, düz, rampa ya da looping.", yer: "sol", sec: ["#grup-tip .param-row", "#grup-hazir .hw-hazir-kap"], odak: [0.9, 0.9, 1] },
      { ad: "Ölçü", baslik: "Ölçü", ipucu: "Uzunluk, yarıçap ve yükseklik.", yer: "sag", sec: ["#grup-olcu .param-row"], odak: [0.86, 0.63, 0.6] },
      { ad: "Yön", baslik: "Yön ve yatış", ipucu: "Sola mı, sağa mı döner?", yer: "sag", sec: ["#grup-viraj .param-row"], odak: [0.58, 0.21, 0.8] },
      { ad: "Kenar", baslik: "Kenar ve bağlantı", ipucu: "Yüksek kenar arabayı yolda tutar.", yer: "sag", sec: ["#grup-kenar .param-row"], odak: [0.74, 0.39, 1] },
      { ad: "Renk", baslik: "Renk", ipucu: "▶ ile arabayı sürün.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.33, 0.2, 0.5] },
    ],

    // Kendi hazır pistleri (＋ Kendi yolun boş başlangıçtır, paket sayılmaz)
    hazirSecici: ".hw-yollar [data-yol]:not(.hw-kendi)",

    // Atölye bölümü: üretim tablosu, toleranslar ve STL.
    // Destek ayakları baskı içindir: hep açık (yükselen parçanın altını masaya bağlar).
    gizle: [".hw-atolye", "[data-ayak-satiri]"],
    gelismis: ["[data-baglayici-satiri]", ".param-row:has(#hw-korkuluk)"],

    // Parça tipine ait olmayan (gizli, devre dışı) ayarlar sipariş özetine yazılmaz
    devreDisiAtla: true,
    kutularHep: true,

    // Çok parçalı yolda seçili parçanın alanları özete girmez; yerine bütün parçalar yazılır
    get ozetHaric() { return cokParca() ? PARCA_ALAN : []; },

    ozetEk: function () {
      var h = hw();
      if (!h || !h.olcu) return [];
      var bag = h.baglayici ? [{ ad: "Bağlantı parçası", deger: h.baglayiciDetay }] : [];
    if (!(h.n > 1)) return [{ ad: "Parça ölçüsü", deger: h.olcu }].concat(bag);
      var r = [{ ad: "Yol düzeni", deger: h.duzen }];
      (h.parcalar || []).forEach(function (t, i) { r.push({ ad: (i + 1) + ". parça", deger: t }); });
      r.push({ ad: "Yol ölçüsü", deger: h.olcu });
      return r.concat(bag);
    },

    // Parça listesi form alanlarında durmaz; kayıtla ayrıca taşınır
    durumOku: function () { var h = hw(); return h && h.durum ? h.durum() : null; },
    durumYaz: function (ek) {
      var h = hw();
      if (h && h.yaz) h.yaz(ek);
      return new Promise(function (r) { setTimeout(r, 120); });
    },

    olcum: {
      kutleG: { oku: function () { return hw() ? hw().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return hw() ? hw().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(hw() && hw().hazir);
    },
  };
})();

// Ölçü çizgileri (../_adjy/olcu.js): ölçülecek model
window.ADJY_ARAC = window.ADJY_ARAC || {};
window.ADJY_ARAC.olcuCizgisi = {
    kok: function (sahne) {
      return sahne.children.find(function (c) { return c.isGroup; }) || null;
    },
  };
