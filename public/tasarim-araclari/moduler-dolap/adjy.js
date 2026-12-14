/* Oda ve modüler dolap maketi — mağaza köprüsü ayarı */

// Araç son taslağı tarayıcıda saklayıp açılışta geri yüklüyor. Atölye
// tarafında bu istenmez: açılan her sipariş kendi kaydıyla kurulmalı,
// bir önceki siparişin kalıntısıyla değil.
if (location.pathname.indexOf("/admin/") === 0) {
  try {
    localStorage.removeItem("oda_cad_autosave_v2");
  } catch (e) {
    /* depolama kapalıysa yapacak bir şey yok */
  }
}

window.ADJY_ARAC = {
  id: "moduler-dolap",

  // Geniş ekranda model ortada, ayarlar iki yanda (bkz. kopru.css)
  yerlesim: { kap: ".workspace-grid", panel: ".left-dock", sahne: "#viewportContainer" },

  // Ayarlar numaralı adımlara ayrılır. yer: adımın modelin neresinde duracağı
  // (sol | sag | alt). sec: o adıma taşınan öğeler. ad: rehber çubuğundaki kısa ad.
  adimlar: [
    {"ad":"Oda","baslik":"Hazır bir oda seçin","ipucu":"Odayı seçin, sonra modülleri değiştirin.","yer":"sol","sec":["#roomTabsGrid",".field-label:has(+ #readyExamplesGrid)","#readyExamplesGrid"]},
    {"ad":"Ölçek","baslik":"Ölçek ve oda boyu","ipucu":"Maketin ölçeğini seçin.","yer":"sol","sec":[".field-label:has(+ #maketOlcegiGroup)","#maketOlcegiGroup",".scale-readout-box",".field-label:has(+ #odaKabukGroup)","#odaKabukGroup",".field-label:has(+ #roomQuickScaleBar)","#roomQuickScaleBar","#roomSizePresets"],"odak":[0.03,0.02,0.97]},
    {"ad":"Modüller","baslik":"Modül ekleyin","ipucu":"Dolap, tezgâh ya da sehpa ekleyin.","yer":"alt","sec":["#quickAddModuleBar","#moduleListContainer"],"odak":[0.55,0.3,0.45]},
    {"ad":"Seçili modül","baslik":"Seçili modül","ipucu":"Ölçü, kapak ve renk.","yer":"sag","sec":["#moduleEditorPanel"],"odak":[0.4,0.5,0.3]},
    {"ad":"Oda ayrıntısı","baslik":"Oda ayrıntıları","ipucu":"Oda ölçüleri, pencere ve ışık.","yer":"sag","sec":["#Adim_02B_Oda_Olculeri_ve_DFM"],"odak":[0.98,0.75,0.1]},
    {"ad":"Kendi modeliniz","baslik":"Kendi modeliniz","ipucu":"3B modelinizi odaya ekleyin.","yer":"sag","sec":["#Kendi_Modellerinle_Ozellestir"],"odak":[0.5,0.2,0.6]},
  ],

  // Aracın kendi oda düğmeleri tam birer oda kurulumu: köprü küçük
  // resimleri bu sırayla bağlar. Duvarsız tekil atölye ayrıntıdadır.
  hazirSecici: "#roomTabsGrid .room-btn:not(.span-full)",

  // Oda düğmeleri: kısa ad, kısa açıklama
  metinler: [
    { sec: '[data-room="ODA_01_Mutfak"] .r-title', metin: "Mutfak" },
    { sec: '[data-room="ODA_01_Mutfak"] .r-sub', metin: "Dolap, evye, ocak" },
    { sec: '[data-room="ODA_02_Salon_Sehpa"] .r-title', metin: "Salon" },
    { sec: '[data-room="ODA_02_Salon_Sehpa"] .r-sub', metin: "Sehpa, TV dolabı" },
    { sec: '[data-room="ODA_03_Yatak_Gardirop"] .r-title', metin: "Yatak odası" },
    { sec: '[data-room="ODA_03_Yatak_Gardirop"] .r-sub', metin: "Gardırop, komodin" },
    { sec: '[data-room="ODA_04_Giyinme_Dolap"] .r-title', metin: "Giyinme odası" },
    { sec: '[data-room="ODA_04_Giyinme_Dolap"] .r-sub', metin: "Açık raf, ada" },
    { sec: '[data-room="ODA_05_Calisma_Kitaplik"] .r-title', metin: "Çalışma odası" },
    { sec: '[data-room="ODA_05_Calisma_Kitaplik"] .r-sub', metin: "Kitaplık, dosya dolabı" },
    { sec: '[data-room="ODA_06_Banyo_Camasir"] .r-title', metin: "Banyo" },
    { sec: '[data-room="ODA_06_Banyo_Camasir"] .r-sub', metin: "Lavabo dolabı, havluluk" },
  ],

  // Araçtaki başlıklar değişken adı; okunur adla gösterilir
  ceviri: {
      "Adim_01_Oda_Secimi_ve_Olcek": "1 · Oda ve ölçek",
      "Aktif_Oda_Modulu": "Oda",
      "Hazir_Oda_ve_Modul_Ornekleri": "Hazır örnekler",
      "Oda_Kabuk_Tipi": "Oda kabuğu",
      "Oda_Buyut_Kucult (Duvarlar Modülleri Taşır)": "Odayı büyüt / küçült",
      "Baski_Olcegi": "Maket ölçeği",
      "Adim_02_Parametrik_Dolap_ve_Sehpa": "2 · Dolap ve sehpa",
      "Odaya_Yeni_Modul_Ekle": "Odaya modül ekle",
      "Odadaki_Moduller (Tıkla & Düzenle)": "Odadaki modüller",
      "Modul_Tipi_Degistir": "Modül tipi",
      "Genislik_mm": "Genişlik (mm)",
      "Derinlik_mm": "Derinlik (mm)",
      "Yukseklik_mm": "Yükseklik (mm)",
      "Govde_ve_Kapak_Malzemesi": "Gövde ve kapak",
      "Tezgah_ve_Sehpa_Yuzeyi": "Tezgâh ve sehpa yüzeyi",
      "Oda_Ici_Duvar_Miknatislama": "Duvara yasla",
      "Yon_Dondur": "Döndür",
      "Yerden_Yukseklik_Y_mm (Üst Dolap Kotu)": "Yerden yükseklik (mm)",
      "Adim_02B_Oda_Boyutu_ve_Baski_DFM": "3 · Oda boyutu",
      "Oda_En_mm": "Oda eni (mm)",
      "Oda_Boy_mm": "Oda boyu (mm)",
      "Duvar_Yukseklik_mm": "Duvar yüksekliği (mm)",
      "Patlatilmis_Gorunum_mm": "Parçaları ayır (önizleme)",
      "Kendi_Modellerinle_Ozellestir": "Kendi modelini ekle",
      "Cephe_Karsidan": "Karşıdan",
      "Kesit_Analiz": "Kesit",
      "Ust_Plan": "Üstten"
  },

  gizle: [
    ".right-cad-panel",
    ".status-bar",
    "#Adim_05_Uretim_Ciktilari",
    "#Adim_03_DFM_Geometri_Motoru",
    "#partInspectorCard",
    "#advDfmAccordion",
    "#tgl_Oda_Birlestirme_Kilidi",
    "#Kendi_Modellerinle_Ozellestir > div:last-child",
    "#btnModExportSingleSTL",
    "#moduleListContainer [data-mstl]",
    "#btnTopSaveDraft",
    "#btnTopOrderNow",
    "#topDfmPill",
    "#lblAutoSaveBadge",
    "#gorunumModuSwitch",
    ".top-lbl-hide",
    "#uiComplexitySwitch",
    ".mobile-cad-export-bar",
    "#mobChipSingleSTL",
    "#mobChipExportSTL",
    "#mobChipBedView",
    '[data-mobnav="cad"]',
    '[data-mobnav="order"]',
    ".scale-cell:has(#readClampedWall)",
    ".scale-cell:has(#readModuleSummary)",
    // Sadeleştirme: kamera, kesit ve gösterim araçları müşteriye kapalı
    ".friendly-hint",
    ".viewport-hud-top .hud-group:nth-child(2)",
    ".module-tag",
    ".field-label .unit",
    "#roomTabsGrid .r-code",
  ],

  // Sade görünümde kapalı duran ayrıntı ayarları. Müşteri "Tüm ayarlar"
  // derse açılır; atölye kipinde hep açıktır ve sipariş metnine her
  // durumda girer.
  gelismis: [
    // Oda düğmeleri hazır paket; ek örnekler ve duvarsız tekil atölye ayrıntı
    "#roomTabsGrid .room-btn.span-full",
    ".field-label:has(+ #readyExamplesGrid)",
    "#readyExamplesGrid",
    ".field-label:has(+ #odaKabukGroup)",
    "#odaKabukGroup",
    ".field-label:has(+ #roomQuickScaleBar)",
    "#roomQuickScaleBar",
    "#roomSizePresets",
    ".scale-readout-box",
    "#Adim_02B_Oda_Olculeri_ve_DFM",
    "#Kendi_Modellerinle_Ozellestir",
    ".param-row:has(#selModType)",
    ".cm-grid-2:has(#selModFrontStyle)",
    "#tglModExtra",
    "#tglModSplitTop",
    ".field-label:has(+ #modWallSnapGroup)",
    "#modWallSnapGroup",
    ".field-label:has(+ #modRotGroup)",
    "#modRotGroup",
    ".cm-grid-2:has(#rngModX)",
    ".param-row:has(#rngModY)",
  ],

  // Oda ve modüller form alanı değil, bir veri yapısı: düzenleyicideki
  // alanlar yalnızca o an seçili modülü gösteriyor. Kayıt aracın kendi
  // anlık görüntüsüyle taşınır.
  alanYok: true,

  dosyaGirisi: "fileCustom3D",
  cokluDosya: true,
  dosyaHaric: ["fileImportConfigJson"],
  etiketler: { fileCustom3D: "Yüklenen modeller" },

  durumOku: function () {
    return window.__ADJY_ODA ? window.__ADJY_ODA.al() : null;
  },

  // Yüklenen özel modeller sırayla ayrıştırılıyor; konumları ancak hepsi
  // sahneye girdikten sonra yazılabilir.
  durumYaz: function (ek) {
    var oda = window.__ADJY_ODA;
    if (!oda || !ek) return null;
    oda.yaz(ek);
    var modeller = Array.isArray(ek.ozelModeller) ? ek.ozelModeller : [];
    if (modeller.length === 0) return null;
    return new Promise(function (bitti) {
      var deneme = 0;
      var t = setInterval(function () {
        deneme += 1;
        if (oda.ozelModelSayisi() >= modeller.length || deneme > 40) {
          clearInterval(t);
          oda.ozelModelleriYaz(modeller);
          bitti();
        }
      }, 250);
    });
  },

  // Sepette kısa kalsın: oda, ölçek ve kaç modül olduğu. Modüllerin tek
  // tek dökümü atölye içindir (ayrıntı).
  ozetEk: function () {
    if (!window.__ADJY_ODA) return [];
    var satirlar = window.__ADJY_ODA.ozet();
    var modul = 0;
    satirlar.forEach(function (s) {
      if (/^Modül \d/.test(s.ad)) modul += 1;
      if (/^(Modül \d|Özel model|Oda kabuğu|Oda ölçüsü)/.test(s.ad)) s.ayrinti = true;
    });
    satirlar.splice(2, 0, { ad: "Modül sayısı", deger: String(modul) });
    return satirlar;
  },

  olcum: {
    // Alt toplam satırı: [3] gram, [4] dakika
    kutleG: {
      oku: function () {
        var h = document.querySelectorAll("#bomTableFoot tr td");
        var m = h[3] && /([\d.]+)\s*g/.exec(h[3].textContent);
        if (m) return parseFloat(m[1]);
        var ozet = document.getElementById("readModuleSummary");
        var m2 = ozet && /\(([\d.]+)\s*g/.exec(ozet.textContent);
        return m2 ? parseFloat(m2[1]) : null;
      },
    },
    sureSaat: {
      oku: function () {
        var h = document.querySelectorAll("#bomTableFoot tr td");
        var m = h[4] && /([\d.]+)\s*dk/.exec(h[4].textContent);
        return m ? parseFloat(m[1]) / 60 : null;
      },
    },
  },

  hazirMi: function () {
    return !!window.__ADJY_ODA && window.ADJY_ARAC.olcum.kutleG.oku() !== null;
  },

  hazir: function (o) {
    if (o.uretim) return;
    // Sade arayüz: kesit ve DFM denetimleri müşteriye bir şey söylemiyor
    var sade = document.querySelector('[data-uilevel="simple"]');
    if (sade) sade.click();
  },
};
