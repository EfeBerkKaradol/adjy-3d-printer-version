import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import {
  MATERIALS,
  DESIGN_STYLES,
  PRESETS,
  deriveClampDimensions,
  buildCBodyWithHelicalJaw,
  buildTrapezoidalScrew,
  buildSlidePad,
  buildModul,
  MODUL_TURLERI,
  MODUL_VARSAYILAN_YAN,
  MODUL_YAN_EN_COK,
  RAY,
  computeMeshMetrology,
  computeStructuralAndCostMetrics
} from './geometry-engine.js';

import {
  exportPartSTL,
  exportModulSTLs,
  exportOBJPlatter,
  exportGLBScene,
  exportProfileDXF,
  exportOpenSCAD,
  generateImalatAntetiSVG,
  exportImalatAntetiSVG,
  exportLoadAndCostCSV
} from './exporters.js';

// ============================================================================
// APPLICATION STATE
// ============================================================================
const PARAM_KEYS = [
  'Maks_Masa_Kalinligi_mm',
  'Kelepce_Et_Kalinligi_mm',
  'Aparat_Eni_mm',
  'Ic_Kose_Radyus_mm',
  'Basilir_Vida_Capi_mm',
  'Dis_Bosluk_Toleransi_mm',
  'Aski_Kolu_Uzunlugu_mm',
  'Alt_J_Derinlik_mm',
  // Modüler ray
  'Cep_Ic_Genislik_mm',
  'Cep_Ic_Derinlik_mm',
  'Cep_Ic_Yukseklik_mm',
  'Telefon_Kalinlik_mm',
  'Telefon_Genislik_mm',
  'Telefon_Aci_deg',
  'Kablo_Sayisi',
  'Kablo_Capi_mm',
  'Kulaklik_Kol_mm',
  'Kulaklik_Eni_mm',
  'Bardak_Capi_mm',
  'Pano_Genislik_mm',
  'Saat_Sarj_Capi_mm'
];

// Modüler rayın seçimleri (açılır listeler)
const MODUL_SECIM_KEYS = ['Kenar_Kurgusu', 'Telefon_Yonu'];

const state = {
  Tasarim_Stili: 'moduler_ray',
  Maks_Masa_Kalinligi_mm: 42,
  Kelepce_Et_Kalinligi_mm: 10,
  Aparat_Eni_mm: 30,
  Ic_Kose_Radyus_mm: 6,
  Basilir_Vida_Capi_mm: 16,
  Dis_Bosluk_Toleransi_mm: 0.25,
  Aski_Kolu_Uzunlugu_mm: 65,
  Alt_J_Derinlik_mm: 58,

  Kenar_Kurgusu: 'ikisi',
  // Yan panel modülleri yukarıdan aşağı sıralı liste (ekle / sil / sırala)
  Moduller_Yan: MODUL_VARSAYILAN_YAN.slice(),
  // Her modülün kendi ayarı (genel ayarın üstüne) ve panodaki konumu
  Modul_Ayar: MODUL_VARSAYILAN_YAN.map(() => ({})),
  Modul_Konum: [],
  Modul_Ust_Ayar: {},
  Modul_Ust: 'telefon',
  Telefon_Yonu: 'dis',
  Cep_Ic_Genislik_mm: 45,
  Cep_Ic_Derinlik_mm: 28,
  Cep_Ic_Yukseklik_mm: 38,
  Telefon_Kalinlik_mm: 11,
  Telefon_Genislik_mm: 76,
  Telefon_Aci_deg: 68,
  Kablo_Sayisi: 4,
  Kablo_Capi_mm: 5,
  Kulaklik_Kol_mm: 48,
  Kulaklik_Eni_mm: 40,
  Bardak_Capi_mm: 82,
  Pano_Genislik_mm: 160,
  Saat_Sarj_Capi_mm: 28,

  Sikma_Pozisyonu_pct: 78,
  Malzeme: 'petg',
  Doluluk_Orani_pct: 40,
  Duvar_Sayisi: 4,
  Filament_Kg_Fiyati_TL: 680,

  viewMode: 'assembled',      // 'assembled' | 'printbed'
  projection: 'perspective',  // 'perspective' | 'orthographic'
  displayMode: 'shaded',      // 'shaded' | 'blueprint' | 'xray' | 'wireframe'
  clipAxis: 'none',           // 'none' | 'z' | 'x' | 'y'
  clipOffset: 0,
  showDeskPreview: true,
  exploded: false
};

// ============================================================================
// THREE.JS STUDIO & DUAL-CAMERA CAD VIEWPORT
// ============================================================================
const canvas = document.getElementById('webgl-canvas');
const stageEl = canvas.parentElement;

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
  alpha: true
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.localClippingEnabled = true;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
scene.environmentIntensity = 0.85;
pmrem.dispose();

// Multi-Point Industrial Product Photography Lighting
const hemiLight = new THREE.HemisphereLight(0xfffaf2, 0xc7bfb0, 0.58);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xffffff, 1.65);
keyLight.position.set(125, 175, 145);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 10;
keyLight.shadow.camera.far = 550;
const sBound = 165;
keyLight.shadow.camera.left = -sBound;
keyLight.shadow.camera.right = sBound;
keyLight.shadow.camera.top = sBound;
keyLight.shadow.camera.bottom = -sBound;
keyLight.shadow.bias = -0.0004;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0xeef4ff, 0.85);
rimLight.position.set(-140, 80, -125);
scene.add(rimLight);

const underFill = new THREE.DirectionalLight(0xffe7d0, 0.45);
underFill.position.set(40, -130, 90);
scene.add(underFill);

// Perspective & Orthographic Cameras
const perspCamera = new THREE.PerspectiveCamera(35, 1, 1, 2200);
perspCamera.position.set(145, 72, 195);

const orthoFrustum = 165;
const orthoCamera = new THREE.OrthographicCamera(-orthoFrustum, orthoFrustum, orthoFrustum, -orthoFrustum, -1000, 2200);
orthoCamera.position.copy(perspCamera.position);

let activeCamera = perspCamera;

const controls = new OrbitControls(activeCamera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.target.set(16, -34, 0);
controls.update();

// ============================================================================
// CLIPPING PLANE & VISUAL HELPERS (PEI BUILD PLATE, GHOST DESK)
// ============================================================================
const clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);

const clipPlaneVisual = new THREE.Mesh(
  new THREE.PlaneGeometry(230, 230),
  new THREE.MeshBasicMaterial({
    color: 0xd9381e,
    transparent: true,
    opacity: 0.07,
    side: THREE.DoubleSide,
    depthWrite: false
  })
);
const clipPlaneBorder = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.PlaneGeometry(230, 230)),
  new THREE.LineBasicMaterial({ color: 0xd9381e, transparent: true, opacity: 0.55 })
);
clipPlaneVisual.add(clipPlaneBorder);
clipPlaneVisual.visible = false;
scene.add(clipPlaneVisual);

// Print Bed Group (256 × 256 mm PEI Build Plate at Y = 0)
const printBedGroup = new THREE.Group();
const bedPlateGeom = new THREE.PlaneGeometry(256, 256);
bedPlateGeom.rotateX(-Math.PI * 0.5);
const bedPlateMat = new THREE.MeshStandardMaterial({
  color: 0xdad3c3,
  roughness: 0.84,
  metalness: 0.06,
  transparent: true,
  opacity: 0.76
});
const bedPlateMesh = new THREE.Mesh(bedPlateGeom, bedPlateMat);
bedPlateMesh.position.y = -0.15;
bedPlateMesh.receiveShadow = true;
printBedGroup.add(bedPlateMesh);

const bedGrid = new THREE.GridHelper(256, 16, 0x141413, 0x9b9485);
bedGrid.position.y = 0.02;
bedGrid.material.transparent = true;
bedGrid.material.opacity = 0.42;
printBedGroup.add(bedGrid);
printBedGroup.visible = false;
scene.add(printBedGroup);

// Assembled Reference Grid
const studioGrid = new THREE.GridHelper(260, 26, 0x8d877a, 0xc7c0b1);
studioGrid.position.y = -110;
studioGrid.material.transparent = true;
studioGrid.material.opacity = 0.35;
scene.add(studioGrid);

// Ghost Desk Preview Mesh (Translucent Architectural Oak Slab)
const ghostDeskGroup = new THREE.Group();
ghostDeskGroup.name = "baglam-masa"; // ürün görseli betiği masayı adından tanır
const ghostDeskMat = new THREE.MeshPhysicalMaterial({
  color: 0xc8a97e,
  roughness: 0.52,
  metalness: 0.0,
  transparent: true,
  opacity: 0.35,
  depthWrite: false
});
const ghostDeskEdgeMat = new THREE.LineBasicMaterial({
  color: 0x6e5636,
  transparent: true,
  opacity: 0.52
});
let ghostDeskMesh = null;
let ghostDeskEdges = null;
scene.add(ghostDeskGroup);

// ============================================================================
// PART WRAPPERS & TACTILE INDUSTRIAL MATERIALS
// ============================================================================
const assemblyRoot = new THREE.Group();
scene.add(assemblyRoot);

const bodyWrapper = new THREE.Group();
const screwWrapper = new THREE.Group();
const padWrapper = new THREE.Group();
// Modüler raya takılan modüller: her biri kendi sarmalayıcısında
const modulKoku = new THREE.Group();
// Tek parça panoda ikinci kelepçenin vidası ve pabucu (aynı ağlar)
const screw2Wrapper = new THREE.Group();
const pad2Wrapper = new THREE.Group();
const ikinciPoz = { screwPos: new THREE.Vector3(), screwQuat: new THREE.Quaternion(), padPos: new THREE.Vector3(), padQuat: new THREE.Quaternion() };
assemblyRoot.add(bodyWrapper, screwWrapper, padWrapper, modulKoku, screw2Wrapper, pad2Wrapper);
let moduller = []; // { wrapper, geom, mesh, edges, yer, oge, pos, quat }

let layerFlowLines = null;

const targetPoses = {
  bodyPos: new THREE.Vector3(),
  bodyQuat: new THREE.Quaternion(),
  screwPos: new THREE.Vector3(),
  screwQuat: new THREE.Quaternion(),
  padPos: new THREE.Vector3(),
  padQuat: new THREE.Quaternion(),
  camTarget: new THREE.Vector3(16, -34, 0)
};

let currentGeometries = { body: null, screw: null, pad: null };
let currentMeshes = { body: null, screw: null, pad: null };
let currentEdges = { body: null, screw: null, pad: null };
let currentDim = null;
let currentMetrology = null;
let currentMetrics = null;
let poseInitialized = false;

const matBody = new THREE.MeshPhysicalMaterial({
  color: 0x242629,
  roughness: 0.36,
  metalness: 0.12,
  clearcoat: 0.15,
  clearcoatRoughness: 0.38,
  side: THREE.DoubleSide
});
const matScrew = new THREE.MeshPhysicalMaterial({
  color: 0xd9381e,
  roughness: 0.32,
  metalness: 0.10,
  clearcoat: 0.18,
  clearcoatRoughness: 0.32,
  side: THREE.DoubleSide
});

const matPad = new THREE.MeshPhysicalMaterial({
  color: 0x454a50,
  roughness: 0.38,
  metalness: 0.16,
  clearcoat: 0.12,
  clearcoatRoughness: 0.4,
  side: THREE.DoubleSide
});

const matModul = new THREE.MeshPhysicalMaterial({
  color: 0x5d6b78,
  roughness: 0.4,
  metalness: 0.1,
  clearcoat: 0.12,
  clearcoatRoughness: 0.4,
  side: THREE.DoubleSide
});

const edgeLineMat = new THREE.LineBasicMaterial({
  color: 0x141413,
  transparent: true,
  opacity: 0.20
});

function applyDisplayAndClippingState() {
  const activePlanes = state.clipAxis === 'none' ? [] : [clipPlane];
  if (state.clipAxis === 'z') {
    clipPlane.set(new THREE.Vector3(0, 0, -1), state.clipOffset);
    clipPlaneVisual.rotation.set(0, 0, 0);
    clipPlaneVisual.position.set(14, -30, state.clipOffset);
  } else if (state.clipAxis === 'x') {
    clipPlane.set(new THREE.Vector3(-1, 0, 0), state.clipOffset);
    clipPlaneVisual.rotation.set(0, Math.PI * 0.5, 0);
    clipPlaneVisual.position.set(state.clipOffset, -30, 0);
  } else if (state.clipAxis === 'y') {
    clipPlane.set(new THREE.Vector3(0, -1, 0), state.clipOffset);
    clipPlaneVisual.rotation.set(Math.PI * 0.5, 0, 0);
    clipPlaneVisual.position.set(14, state.clipOffset, 0);
  }
  clipPlaneVisual.visible = state.clipAxis !== 'none';

  const matInfo = MATERIALS[state.Malzeme] || MATERIALS.petg;
  const baseBodyColor = matInfo.colorHex;
  const isMetal = state.Malzeme === 'alu6061' || state.Malzeme === 'ss304';

  [
    { mat: matBody, baseHex: baseBodyColor },
    { mat: matScrew, baseHex: 0xd9381e },
    { mat: matPad, baseHex: 0x4b5057 },
    { mat: matModul, baseHex: 0x5d6b78 }
  ].forEach(({ mat, baseHex }) => {
    mat.clippingPlanes = activePlanes;
    mat.clipShadows = true;

    if (state.displayMode === 'blueprint') {
      mat.color.setHex(0xf6f3ec);
      mat.roughness = 0.96;
      mat.metalness = 0.0;
      mat.clearcoat = 0.0;
      mat.transparent = false;
      mat.opacity = 1.0;
      mat.depthWrite = true;
      mat.wireframe = false;
    } else if (state.displayMode === 'xray') {
      mat.color.setHex(baseHex);
      mat.roughness = 0.32;
      mat.metalness = 0.1;
      mat.clearcoat = 0.0;
      mat.transparent = true;
      mat.opacity = 0.34;
      mat.depthWrite = false;
      mat.wireframe = false;
    } else if (state.displayMode === 'wireframe') {
      mat.color.setHex(0x141413);
      mat.clearcoat = 0.0;
      mat.transparent = false;
      mat.opacity = 1.0;
      mat.depthWrite = true;
      mat.wireframe = true;
    } else {
      mat.color.setHex(baseHex);
      mat.roughness = isMetal ? 0.24 : 0.35;
      mat.metalness = isMetal ? 0.80 : 0.12;
      mat.clearcoat = isMetal ? 0.05 : 0.15;
      mat.transparent = false;
      mat.opacity = 1.0;
      mat.depthWrite = true;
      mat.wireframe = false;
    }
    mat.needsUpdate = true;
  });

  edgeLineMat.clippingPlanes = activePlanes;
  edgeLineMat.opacity = state.displayMode === 'blueprint' ? 0.92 : state.displayMode === 'wireframe' ? 0.0 : 0.20;
  Object.values(currentEdges).forEach((edgeObj) => {
    if (edgeObj) edgeObj.visible = state.displayMode !== 'wireframe';
  });
  moduller.forEach((md) => {
    md.edges.visible = state.displayMode !== 'wireframe';
  });
}

// ============================================================================
// GEOMETRY REBUILD & EXACT HELICAL PHASE-LOCKING
// ============================================================================
function disposeMeshPair(wrapper, key) {
  if (currentMeshes[key]) {
    wrapper.remove(currentMeshes[key]);
    currentMeshes[key] = null;
  }
  if (currentEdges[key]) {
    wrapper.remove(currentEdges[key]);
    currentEdges[key].geometry.dispose();
    currentEdges[key] = null;
  }
  if (currentGeometries[key]) {
    currentGeometries[key].dispose();
    currentGeometries[key] = null;
  }
}

function buildLayerFlowIndicator(dim, bodyGeom) {
  if (layerFlowLines) {
    bodyWrapper.remove(layerFlowLines);
    layerFlowLines.geometry.dispose();
    layerFlowLines.material.dispose();
    layerFlowLines = null;
  }

  // Trace actual inset perimeter contour on top face in Print Bed Mode so continuous XY fiber loops are visible around R6 & J-Hook!
  const outerPts = bodyGeom.userData && bodyGeom.userData.outerPts;
  if (!outerPts || outerPts.length < 4) return;

  const zFace = -dim.width * 0.5 - 0.15;
  const pts = outerPts.map((p) => new THREE.Vector3(p.x, p.y, zFace));
  pts.push(pts[0].clone());

  const g = new THREE.BufferGeometry().setFromPoints(pts);
  const m = new THREE.LineBasicMaterial({ color: 0x1f6e43, transparent: true, opacity: 0.85 });
  layerFlowLines = new THREE.Line(g, m);
  layerFlowLines.visible = state.viewMode === 'printbed';
  bodyWrapper.add(layerFlowLines);
}

function rebuildGhostDesk(dim, padTopY) {
  if (ghostDeskMesh) {
    ghostDeskGroup.remove(ghostDeskMesh);
    ghostDeskMesh.geometry.dispose();
    ghostDeskMesh = null;
  }
  if (ghostDeskEdges) {
    ghostDeskGroup.remove(ghostDeskEdges);
    ghostDeskEdges.geometry.dispose();
    ghostDeskEdges = null;
  }

  const effectiveDeskT = Math.max(12, Math.min(dim.maxDesk, -padTopY));
  const deskDepth = dim.jawReach + 36;
  // Tek parça panoda masa panonun iki ucundaki çeneleri de kapsar
  const panoEn = dim.moduler && dim.moduler.pano ? dim.moduler.pano.W : 0;
  const deskWidth = Math.max(dim.width + 60, 96, panoEn + 80);

  const g = new THREE.BoxGeometry(deskDepth, effectiveDeskT, deskWidth);
  g.translate(-deskDepth * 0.5 - 0.15, -effectiveDeskT * 0.5 - 0.08, 0);

  ghostDeskMesh = new THREE.Mesh(g, ghostDeskMat);
  ghostDeskEdges = new THREE.LineSegments(new THREE.EdgesGeometry(g), ghostDeskEdgeMat);
  ghostDeskGroup.add(ghostDeskMesh, ghostDeskEdges);

  ghostDeskGroup.visible = state.viewMode === 'assembled' && state.showDeskPreview && !state.exploded;
}

function updatePoseTargets() {
  if (!currentDim || !currentGeometries.screw || !currentGeometries.pad) return;
  const dim = currentDim;

  // Pabucun masaya basan yüzü: geri çekikken pabuç somunun hemen
  // üstünde, tam sıkıda en ince masanın altında
  const clampFrac = THREE.MathUtils.clamp(state.Sikma_Pozisyonu_pct / 100, 0, 1);
  const yTipRetracted = dim.yJawTop + dim.padTotalH + 1.2;
  const yTipMax = -dim.minClampedDesk;
  const padTopY = THREE.MathUtils.lerp(yTipRetracted, yTipMax, clampFrac);

  rebuildGhostDesk(dim, padTopY);

  if (state.viewMode === 'printbed') {
    printBedGroup.visible = true;
    studioGrid.visible = false;
    if (layerFlowLines) layerFlowLines.visible = true;

    // 1. C-Body + J-Hook flat on its side at Y_world = 0
    const pano = dim.moduler && dim.moduler.pano;
    if (pano) {
      // Tek parça pano: raylı ön yüz tablada, çeneler yukarı
      const bbP = currentGeometries.body.boundingBox;
      targetPoses.bodyQuat.setFromEuler(new THREE.Euler(0, 0, -Math.PI * 0.5));
      targetPoses.bodyPos.set(-bbP.max.y - 10, bbP.max.x, 0);
    } else {
      targetPoses.bodyQuat.setFromEuler(new THREE.Euler(Math.PI * 0.5, 0, 0));
      targetPoses.bodyPos.set(-22, dim.width * 0.5, 28);
    }

    // 2. 60° Trapezoidal Screw knob-down at Y_world = 0
    targetPoses.screwQuat.setFromEuler(new THREE.Euler(0, 0, 0));
    targetPoses.screwPos.set(dim.wallT + dim.armLen + 28, 0, -24);

    // 3. Kayar pabuç: masaya basan yüzü tablada (oda tavanı köprüsüz)
    targetPoses.padQuat.setFromEuler(new THREE.Euler(Math.PI, 0, 0));
    targetPoses.padPos.set(dim.wallT + dim.armLen + 28, 0, 26);

    // 4. Modüller: hepsi yan yatık (profil tablada), gövdenin arkasında
    //    bir sıra. Gövde döndürülünce profilin y'si dünyada z olur.
    const govdeArka = pano
      ? -pano.W / 2 - 14
      : 28 + currentGeometries.body.boundingBox.min.y - 14;
    let xSira = -60;
    moduller.forEach((md) => {
      const u = md.geom.userData;
      md.quat.setFromEuler(new THREE.Euler(Math.PI * 0.5, 0, 0));
      md.pos.set(xSira - u.xMin, u.W * 0.5, govdeArka - u.yMax);
      xSira += u.xMax - u.xMin + 12;
    });

    ikinciPoz.screwQuat.copy(targetPoses.screwQuat);
    ikinciPoz.screwPos.copy(targetPoses.screwPos).add(new THREE.Vector3(0, 0, -(dim.knobRadius * 2 + 8)));
    ikinciPoz.padQuat.copy(targetPoses.padQuat);
    ikinciPoz.padPos.copy(targetPoses.padPos).add(new THREE.Vector3(0, 0, dim.padRadius * 2 + 8));

    targetPoses.camTarget.set(16, 12, 6);
  } else {
    printBedGroup.visible = false;
    studioGrid.visible = true;
    if (layerFlowLines) layerFlowLines.visible = false;

    const explodePadOffset = state.exploded ? 12.0 : 0.0;
    const explodeScrewDrop = state.exploded ? -32.0 : 0.0;

    targetPoses.bodyQuat.identity();
    targetPoses.bodyPos.set(0, 0, 0);

    // Yarığın ağzı öne (+Z) bakar: pabuç kelepçe takılıyken önden sürülür
    targetPoses.padQuat.setFromEuler(new THREE.Euler(0, -Math.PI * 0.5, 0));
    const zc = dim.moduler && dim.moduler.pano ? dim.moduler.pano.zc : [0];
    targetPoses.padPos.set(dim.xScrew, padTopY + explodePadOffset, zc[0]);

    const yTip = currentGeometries.screw.userData.totalHeight;
    const yThreadStart = currentGeometries.screw.userData.yThreadStart;

    // Başlığın üstü odanın tavanına dayanır
    const screwWorldY = padTopY - dim.padPlateH - yTip + explodeScrewDrop;
    const screwRotY = (Math.PI * 2 * (screwWorldY + yThreadStart)) / dim.pitch;

    targetPoses.screwQuat.setFromEuler(new THREE.Euler(0, screwRotY, 0));
    targetPoses.screwPos.set(dim.xScrew, screwWorldY, zc[0]);
    if (zc.length > 1) {
      ikinciPoz.screwQuat.copy(targetPoses.screwQuat);
      ikinciPoz.screwPos.set(dim.xScrew, screwWorldY, zc[1]);
      ikinciPoz.padQuat.copy(targetPoses.padQuat);
      ikinciPoz.padPos.set(dim.xScrew, padTopY + explodePadOffset, zc[1]);
    }

    // Modüller raylarında; patlatılmış görünümde raydan çekilmiş
    const ac = state.exploded ? 16.0 : 0.0;
    moduller.forEach((md) => {
      md.quat.identity();
      // Panodaki modüller panodan da ayrılır
      const panoUstu = md.oge.x > dim.wallT + 0.5;
      if (md.yer === 'yan') md.pos.set(md.oge.x + ac * (panoUstu ? 2 : 1), md.oge.y, md.oge.z || 0);
      else md.pos.set(md.oge.x, md.oge.y + ac, md.oge.z || 0);
    });

    targetPoses.camTarget.set(16, dim.yJawTop * 0.52, 0);
  }

  if (!poseInitialized) {
    bodyWrapper.position.copy(targetPoses.bodyPos);
    bodyWrapper.quaternion.copy(targetPoses.bodyQuat);
    screwWrapper.position.copy(targetPoses.screwPos);
    screwWrapper.quaternion.copy(targetPoses.screwQuat);
    padWrapper.position.copy(targetPoses.padPos);
    padWrapper.quaternion.copy(targetPoses.padQuat);
    moduller.forEach((md) => {
      md.wrapper.position.copy(md.pos);
      md.wrapper.quaternion.copy(md.quat);
    });
    controls.target.copy(targetPoses.camTarget);
    poseInitialized = true;
  }
}

/** Pano kurgusunda vida ve pabuç iki adet: hacim, alan, üçgen iki kat */
function ikiKat(m, iki) {
  if (!iki) return m;
  return { ...m, volumeMm3: m.volumeMm3 * 2, volCm3: m.volCm3 * 2, areaMm2: m.areaMm2 * 2, areaCm2: m.areaCm2 * 2, triangleCount: m.triangleCount * 2 };
}

function rebuildAllCADGeometry() {
  currentDim = deriveClampDimensions(state);

  disposeMeshPair(bodyWrapper, 'body');
  disposeMeshPair(screwWrapper, 'screw');
  disposeMeshPair(padWrapper, 'pad');
  const eskiPoz = moduller.map((md) => ({ p: md.wrapper.position.clone(), q: md.wrapper.quaternion.clone() }));
  ustundeki = null;
  moduller.forEach((md) => {
    modulKoku.remove(md.wrapper);
    md.geom.dispose();
    md.edges.geometry.dispose();
  });
  moduller = [];

  currentGeometries.body = buildCBodyWithHelicalJaw(state);
  currentGeometries.screw = buildTrapezoidalScrew(state);
  currentGeometries.pad = buildSlidePad(state);

  const pairs = [
    { key: 'body', wrapper: bodyWrapper, mat: matBody },
    { key: 'screw', wrapper: screwWrapper, mat: matScrew },
    { key: 'pad', wrapper: padWrapper, mat: matPad }
  ];

  pairs.forEach(({ key, wrapper, mat }) => {
    const geom = currentGeometries[key];
    const mesh = new THREE.Mesh(geom, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    wrapper.add(mesh);
    currentMeshes[key] = mesh;

    const edgesGeom = new THREE.EdgesGeometry(geom, 32);
    const edges = new THREE.LineSegments(edgesGeom, edgeLineMat);
    wrapper.add(edges);
    currentEdges[key] = edges;
  });

  (currentDim.moduler ? currentDim.moduler.yerlesim : []).forEach((oge, i) => {
    const geom = buildModul(oge);
    const wrapper = new THREE.Group();
    const mesh = new THREE.Mesh(geom, matModul);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geom, 30), edgeLineMat);
    wrapper.add(mesh, edges);
    // Ayar değişince modül yerinden sıçramasın: önceki pozundan başlar
    if (eskiPoz[i]) {
      wrapper.position.copy(eskiPoz[i].p);
      wrapper.quaternion.copy(eskiPoz[i].q);
    } else {
      wrapper.position.set(oge.x, oge.y, oge.z || 0);
    }
    modulKoku.add(wrapper);
    moduller.push({ wrapper, geom, mesh, edges, yer: oge.yer, oge, pos: new THREE.Vector3(oge.x, oge.y, oge.z || 0), quat: new THREE.Quaternion() });
  });
  currentGeometries.moduller = moduller.map((md) => md.geom);

  // Tek parça pano: ikinci kelepçenin vidası ve pabucu aynı ağları paylaşır
  [screw2Wrapper, pad2Wrapper].forEach((w) => {
    while (w.children.length) w.remove(w.children[0]);
  });
  const ikiKelepce = !!(currentDim.moduler && currentDim.moduler.pano);
  screw2Wrapper.visible = pad2Wrapper.visible = ikiKelepce;
  if (ikiKelepce) {
    screw2Wrapper.add(new THREE.Mesh(currentGeometries.screw, matScrew), new THREE.LineSegments(currentEdges.screw.geometry, edgeLineMat));
    pad2Wrapper.add(new THREE.Mesh(currentGeometries.pad, matPad), new THREE.LineSegments(currentEdges.pad.geometry, edgeLineMat));
  }

  buildLayerFlowIndicator(currentDim, currentGeometries.body);

  const bodyBB = currentGeometries.body.boundingBox;
  studioGrid.position.y = Math.min(currentDim.yJawBot - 32, bodyBB.min.y - 24);

  currentMetrology = {
    body: computeMeshMetrology(currentGeometries.body),
    screw: ikiKat(computeMeshMetrology(currentGeometries.screw), ikiKelepce),
    pad: ikiKat(computeMeshMetrology(currentGeometries.pad), ikiKelepce),
    moduller: moduller.map((md) => computeMeshMetrology(md.geom))
  };

  // Toggle visibility of J-hook specific UI rows when single upper cradle is selected
  const hasJ = currentDim.hasLowerJ;
  document.getElementById('row-Alt_J_Derinlik_mm').hidden = !hasJ;
  document.getElementById('tel-jhook-row').hidden = !hasJ;
  modulPaneliniGuncelle();

  refreshEngineeringReadouts();
  applyDisplayAndClippingState();
  updatePoseTargets();
}

// ============================================================================
// TELEMETRY, STRENGTH & DFM UI SYNCHRONIZATION
// ============================================================================
function refreshEngineeringReadouts() {
  if (!currentMetrology) return;
  currentMetrics = computeStructuralAndCostMetrics(state, currentMetrology);
  const m = currentMetrics;
  const dim = m.dim;

  const badgeEl = document.getElementById('dfm-status-badge');
  const fixBtn = document.getElementById('btn-auto-fix-dfm');
  if (dim.widthWarning) {
    badgeEl.className = 'status-badge warn';
    badgeEl.textContent = `UYARI: VİDA ÇAPI APARAT ENİNİ ZORLUYOR (ETKİN Ø${dim.screwD.toFixed(1)}mm)`;
    fixBtn.hidden = false;
  } else if (dim.innerR < 3.5) {
    badgeEl.className = 'status-badge warn';
    badgeEl.textContent = `DİKKAT: DÜŞÜK İÇ RADYUS (R${dim.innerR.toFixed(1)}) — Kt=${m.kt.toFixed(2)}`;
    fixBtn.hidden = false;
  } else {
    badgeEl.className = 'status-badge pass';
    badgeEl.textContent = `%100 DESTEKSİZ FDM — 45° PAH + R${dim.innerR.toFixed(1)} KORUMALI`;
    fixBtn.hidden = true;
  }

  document.getElementById('hud-mode-tag').textContent =
    state.viewMode === 'printbed'
      ? '[ BASKI TABLASI MODU (Z=0) // YATAY LİF YÖNÜ ]'
      : '[ MONTAJ GÖRÜNÜMÜ // 1:1 MM ]';
  document.getElementById('hud-arch-tag').textContent = m.styleInfo.shortTag;
  document.getElementById('hud-thread-spec').textContent =
    `${dim.threadDesignation} — +${dim.clearance.toFixed(2)}mm Boşluk`;

  const bannerEl = document.getElementById('orientation-banner');
  if (state.viewMode === 'printbed') {
    bannerEl.innerHTML =
      `<strong>BASKI TABLASI AKTİF (Z=0):</strong> ${m.styleInfo.shortTag} yan yüzeyi tablaya yatırıldı; çevre filament lifleri R${dim.innerR.toFixed(1)} boğaz ve J-kancayı kesintisiz dönerek delaminasyonu önler (<strong>+%${m.orientationGainPct.toFixed(0)} dayanım</strong>).`;
  } else {
    bannerEl.innerHTML =
      `<strong>MÜHENDİSLİK ÖZETİ:</strong> 45° CNC çevre pahları + R${dim.innerR.toFixed(1)} radyus gerilmeyi <strong>-%${m.stressReductionPct.toFixed(0)}</strong> azaltır. Alt çenedeki +${dim.clearance.toFixed(2)}mm helisel yuva, 60° vidayı sıkışmadan kavrar.`;
  }

  document.getElementById('val-safe-load').textContent =
    `${m.safeLoadFlatKg.toFixed(1)} kg (${m.safeLoadFlatN.toFixed(0)} N)`;
  document.getElementById('val-yield-load').textContent =
    `Akma Sınırı: ${m.yieldLoadFlatKg.toFixed(1)} kg (SF ${m.safetyFactor.toFixed(1)})`;
  document.getElementById('val-delam-gain').textContent =
    `+%${m.orientationGainPct.toFixed(0)}`;
  document.getElementById('val-upright-load').textContent =
    `Dikey Baskı Sınırı: ${m.safeLoadUprightKg.toFixed(1)} kg`;

  document.getElementById('val-jhook-load').textContent =
    `${m.jHookSafeKg.toFixed(1)} kg (Eşmerkezli J)`;
  document.getElementById('val-kt-factor').textContent =
    `${m.kt.toFixed(2)} (-%${m.stressReductionPct.toFixed(0)} gerilme)`;
  document.getElementById('val-thread-profile').textContent =
    `Tr${Math.round(dim.screwD)}×${dim.pitch.toFixed(1)} (60°) | +${dim.clearance.toFixed(2)}mm`;
  document.getElementById('val-clamp-force').textContent =
    `${m.maxClampingForceN.toFixed(0)} N (${m.engagedThreadTurns.toFixed(1)} diş)`;
  document.getElementById('val-tip-deflection').textContent =
    `${m.tipDeflectionMm.toFixed(2)} mm`;

  const bb = m.parts.body.bbox;
  document.getElementById('val-bbox').textContent =
    `${bb.x.toFixed(1)} × ${bb.y.toFixed(1)} × ${bb.z.toFixed(1)} mm`;
  document.getElementById('val-body-mass').textContent =
    `${m.parts.body.printedMassG.toFixed(1)} g (${m.parts.body.volCm3.toFixed(1)} cm³)`;
  document.getElementById('val-screw-mass').textContent =
    `${m.parts.screw.printedMassG.toFixed(1)} g (${m.parts.screw.volCm3.toFixed(1)} cm³)`;
  document.getElementById('val-pad-mass').textContent =
    `${m.parts.pad.printedMassG.toFixed(1)} g (${m.parts.pad.volCm3.toFixed(1)} cm³)`;
  const mdList = m.parts.moduller || [];
  document.getElementById('tel-modul-row').hidden = mdList.length === 0;
  if (mdList.length) {
    const g = mdList.reduce((t, x) => t + x.printedMassG, 0);
    const v = mdList.reduce((t, x) => t + x.volCm3, 0);
    document.getElementById('val-modul-mass').textContent = `${mdList.length} adet · ${g.toFixed(1)} g (${v.toFixed(1)} cm³)`;
  }
  document.getElementById('val-total-cost').textContent =
    `${m.parts.total.printedMassG.toFixed(1)} g · ${m.parts.total.printMinutes} dk · ${m.parts.total.totalCostTL.toFixed(2)} ₺`;

  const modalEl = document.getElementById('antet-modal');
  if (!modalEl.hidden) {
    document.getElementById('antet-svg-container').innerHTML = generateImalatAntetiSVG(state, currentMetrics);
  }
}

// ============================================================================
// CAMERA VIEWS & PROJECTION SWITCHING
// ============================================================================
function updateViewportSize() {
  const w = stageEl.clientWidth || window.innerWidth;
  const h = stageEl.clientHeight || window.innerHeight;
  const aspect = w / Math.max(1, h);

  renderer.setSize(w, h);

  perspCamera.aspect = aspect;
  perspCamera.updateProjectionMatrix();

  orthoCamera.left = -orthoFrustum * aspect;
  orthoCamera.right = orthoFrustum * aspect;
  orthoCamera.top = orthoFrustum;
  orthoCamera.bottom = -orthoFrustum;
  orthoCamera.updateProjectionMatrix();
}

function setStandardCADView(viewName) {
  const t = targetPoses.camTarget.clone();
  const dist = 235;
  const pos = new THREE.Vector3();

  if (viewName === 'front') pos.set(t.x, t.y, t.z + dist);
  else if (viewName === 'right') pos.set(t.x + dist, t.y, t.z);
  else if (viewName === 'top') pos.set(t.x, t.y + dist, t.z + 0.01);
  else if (viewName === 'bottom') pos.set(t.x, t.y - dist, t.z + 0.01);
  else pos.set(t.x + 140, t.y + 88, t.z + 185);

  activeCamera.position.copy(pos);
  controls.target.copy(t);
  controls.update();
}

function switchCameraProjection(proj) {
  if (state.projection === proj) return;
  state.projection = proj;
  const prevCam = activeCamera;
  activeCamera = proj === 'orthographic' ? orthoCamera : perspCamera;
  activeCamera.position.copy(prevCam.position);
  activeCamera.quaternion.copy(prevCam.quaternion);
  controls.object = activeCamera;
  controls.update();
}

// ============================================================================
// UI EVENT BINDINGS
// ============================================================================
function syncInputsFromState() {
  document.querySelectorAll('.arch-card').forEach((card) => {
    card.classList.toggle('active', card.dataset.style === state.Tasarim_Stili);
  });

  PARAM_KEYS.forEach((key) => {
    const rng = document.getElementById(`rng-${key}`);
    const num = document.getElementById(`num-${key}`);
    if (rng) rng.value = state[key];
    if (num) num.value = state[key];
  });
  document.getElementById('rng-Sikma_Pozisyonu_pct').value = state.Sikma_Pozisyonu_pct;
  document.getElementById('num-Sikma_Pozisyonu_pct').value = state.Sikma_Pozisyonu_pct;
  document.getElementById('sel-material').value = state.Malzeme;
  MODUL_SECIM_KEYS.forEach((k) => {
    const el = document.getElementById(`sel-${k}`);
    if (el) el.value = state[k];
  });
  document.getElementById('num-Doluluk_Orani_pct').value = state.Doluluk_Orani_pct;
  document.getElementById('num-Filament_Kg_Fiyati_TL').value = state.Filament_Kg_Fiyati_TL;
  document.getElementById('chk-desk-preview').checked = state.showDeskPreview;
  document.getElementById('chk-exploded').checked = state.exploded;
}

// Architecture Style Cards
document.querySelectorAll('.arch-card').forEach((card) => {
  card.addEventListener('click', () => {
    const st = card.dataset.style;
    if (!DESIGN_STYLES[st]) return;
    state.Tasarim_Stili = st;
    syncInputsFromState();
    rebuildAllCADGeometry();
  });
});

// Modüler ray: liste, ekle / sil / sırala ve görünür ayarlar
const MODUL_ADLARI = {
  yan: {
    kulaklik: 'Kulaklık kancası', cep: 'Ayarlı cep', kablo: 'Kablo tarağı', telefon: 'Telefon cebi',
    bardak: 'Bardak tutucu', kalemlik: 'Kalemlik', kanca: 'Kanca', sarj: 'Şarj kablosu yuvası',
    saat: 'Akıllı saat şarj tutucu'
  },
  ust: { telefon: 'Telefon standı', cep: 'Masa üstü cep', kablo: 'Kablo tarağı', kalemlik: 'Kalemlik', tepsi: 'Tepsi' }
};

function moduleGec() {
  if (state.Tasarim_Stili === 'moduler_ray') return;
  state.Tasarim_Stili = 'moduler_ray';
  syncInputsFromState();
}

// Modülün ayarları: hangi tür hangi ayar satırlarını kullanır
const TUR_AYARLARI = {
  yan: {
    cep: ['Cep_Ic_Genislik_mm', 'Cep_Ic_Derinlik_mm', 'Cep_Ic_Yukseklik_mm'],
    telefon: ['Telefon_Kalinlik_mm', 'Telefon_Genislik_mm'],
    kablo: ['Kablo_Sayisi', 'Kablo_Capi_mm'],
    sarj: ['Kablo_Sayisi', 'Kablo_Capi_mm'],
    kulaklik: ['Kulaklik_Kol_mm', 'Kulaklik_Eni_mm'],
    bardak: ['Bardak_Capi_mm'],
    saat: ['Saat_Sarj_Capi_mm']
  },
  ust: {
    cep: ['Cep_Ic_Genislik_mm', 'Cep_Ic_Derinlik_mm', 'Cep_Ic_Yukseklik_mm'],
    telefon: ['Telefon_Kalinlik_mm', 'Telefon_Genislik_mm', 'Telefon_Aci_deg'],
    kablo: ['Kablo_Sayisi', 'Kablo_Capi_mm']
  }
};
// Seçili modül: { yer: 'yan', i } ya da { yer: 'ust' }; ayarları altında açılır
let seciliModul = null;

function seciliTur() {
  if (!seciliModul) return null;
  return seciliModul.yer === 'ust' ? state.Modul_Ust : state.Moduller_Yan[seciliModul.i];
}
function seciliAnahtarlar() {
  const tur = seciliTur();
  if (!tur || tur === 'bos') return [];
  return (TUR_AYARLARI[seciliModul.yer] || {})[tur] || [];
}
function seciliAyar() {
  if (!seciliModul) return null;
  if (seciliModul.yer === 'ust') return state.Modul_Ust_Ayar;
  const i = seciliModul.i;
  if (!state.Modul_Ayar[i]) state.Modul_Ayar[i] = {};
  return state.Modul_Ayar[i];
}
function modulDegeri(ayar, k) {
  return ayar && ayar[k] !== undefined ? ayar[k] : state[k];
}
/** Sipariş özetinde modülün ölçüsü */
function ayarMetni(tur, ayar) {
  const d = (k) => modulDegeri(ayar, k);
  switch (tur) {
    case 'cep': return `iç ${d('Cep_Ic_Genislik_mm')}×${d('Cep_Ic_Derinlik_mm')}×${d('Cep_Ic_Yukseklik_mm')} mm`;
    case 'telefon': return `telefon ${d('Telefon_Genislik_mm')} mm en, ${d('Telefon_Kalinlik_mm')} mm kalınlık`;
    case 'kablo':
    case 'sarj': return `${d('Kablo_Sayisi')} kablo, ${d('Kablo_Capi_mm')} mm`;
    case 'kulaklik': return `${d('Kulaklik_Kol_mm')} mm kol, ${d('Kulaklik_Eni_mm')} mm en`;
    case 'bardak': return `Ø${d('Bardak_Capi_mm')} mm bardak`;
    case 'saat': return `Ø${d('Saat_Sarj_Capi_mm')} mm şarj diski`;
    default: return '';
  }
}

// Ayar satırları modülün hemen altındaki kutuya taşınır
const ayarKutusu = document.createElement('li');
ayarKutusu.className = 'km-ayar-kutu';
ayarKutusu.innerHTML = '<p class="km-ayar-bos">Bu modülün ayarı yok; ölçüsü sabit.</p>';
document.querySelectorAll('#panel-moduller .param-row[data-modul]').forEach((row) => {
  if (row.dataset.modul !== 'pano') ayarKutusu.appendChild(row);
});
// Kutu hep belgede kalır (alanlar bulunabilsin); seçim yokken gizli bekler
const ayarKutusuYeri = document.createElement('ul');
ayarKutusuYeri.hidden = true;
document.getElementById('panel-moduller').appendChild(ayarKutusuYeri);
ayarKutusuYeri.appendChild(ayarKutusu);

function ayarKutusunuDoldur() {
  const anahtar = seciliAnahtarlar();
  const ayar = seciliAyar();
  ayarKutusu.querySelectorAll('.param-row[data-modul]').forEach((row) => {
    const k = (row.querySelector('input[type="number"]') || {}).id;
    const key = k ? k.replace(/^num-/, '') : '';
    const acik = anahtar.includes(key);
    row.hidden = !acik;
    if (acik) {
      const v = modulDegeri(ayar, key);
      const rng = document.getElementById(`rng-${key}`);
      const num = document.getElementById(`num-${key}`);
      if (rng) rng.value = v;
      if (num) num.value = v;
    }
  });
  ayarKutusu.querySelector('.km-ayar-bos').hidden = anahtar.length > 0;
}

function modulListesiniCiz() {
  const yanListe = document.getElementById('km-yan-liste');
  const ustListe = document.getElementById('km-ust-liste');
  if (!yanListe || !ustListe) return;
  const n = state.Moduller_Yan.length;
  if (seciliModul && seciliModul.yer === 'yan' && seciliModul.i >= n) seciliModul = n ? { yer: 'yan', i: n - 1 } : null;
  if (seciliModul && seciliModul.yer === 'ust' && state.Modul_Ust === 'bos') seciliModul = null;

  ayarKutusuYeri.appendChild(ayarKutusu);
  yanListe.innerHTML = '';
  if (n === 0) {
    const li = document.createElement('li');
    li.className = 'km-bos';
    li.textContent = 'Henüz modül yok: aşağıdan ekleyin';
    yanListe.appendChild(li);
  }
  const sigmayan = (currentDim && currentDim.moduler && currentDim.moduler.sigmayan) || [];
  const pano = state.Kenar_Kurgusu === 'pano';
  state.Moduller_Yan.forEach((tur, i) => {
    const li = document.createElement('li');
    li.dataset.sec = String(i);
    if (sigmayan.includes(i)) li.classList.add('km-sigmadi');
    const on = seciliModul && seciliModul.yer === 'yan' && seciliModul.i === i;
    if (on) li.classList.add('on');
    const ad = MODUL_ADLARI.yan[tur] || tur;
    const ozet = ayarMetni(tur, state.Modul_Ayar[i]);
    li.title = 'Ayarlarını açmak için tıklayın';
    li.innerHTML =
      `<i>${i + 1}</i><span>${ad}${ozet ? `<small>${ozet}</small>` : ''}</span>` +
      (pano ? '' :
        `<button type="button" data-yukari="${i}" aria-label="${ad}: yukarı al" title="Yukarı al" ${i === 0 ? 'disabled' : ''}>↑</button>` +
        `<button type="button" data-asagi="${i}" aria-label="${ad}: aşağı al" title="Aşağı al" ${i === n - 1 ? 'disabled' : ''}>↓</button>`) +
      `<button type="button" data-sil="${i}" aria-label="${ad}: çıkar" title="Çıkar">×</button>`;
    yanListe.appendChild(li);
    if (on) yanListe.appendChild(ayarKutusu);
  });
  document.getElementById('km-yan-sayac').textContent = `${n} / ${MODUL_YAN_EN_COK}`;
  const uyari = document.getElementById('km-uyari');
  uyari.hidden = sigmayan.length === 0;
  uyari.textContent = sigmayan.length
    ? `Üstü çizili ${sigmayan.length === 1 ? 'modül' : 'modüller'} baskı tablasına (250 mm) sığmıyor, eklenmedi. Bir modülü çıkarın ya da ${pano ? 'daha dar modül seçin' : 'panoya geçin'}.`
    : '';
  document.querySelectorAll('#km-yan-ekle [data-ekle]').forEach((b) => {
    b.disabled = n >= MODUL_YAN_EN_COK;
  });

  ustListe.innerHTML = '';
  const li = document.createElement('li');
  if (state.Modul_Ust === 'bos') {
    li.className = 'km-bos';
    li.textContent = 'Ray boş: aşağıdan bir modül takın';
  } else {
    const ad = MODUL_ADLARI.ust[state.Modul_Ust] || state.Modul_Ust;
    const ozet = ayarMetni(state.Modul_Ust, state.Modul_Ust_Ayar);
    li.dataset.sec = 'ust';
    li.title = 'Ayarlarını açmak için tıklayın';
    if (seciliModul && seciliModul.yer === 'ust') li.classList.add('on');
    li.innerHTML = `<i>Ü</i><span>${ad}${ozet ? `<small>${ozet}</small>` : ''}</span><button type="button" data-ust-sil aria-label="${ad}: çıkar" title="Çıkar">×</button>`;
  }
  ustListe.appendChild(li);
  if (seciliModul && seciliModul.yer === 'ust') ustListe.appendChild(ayarKutusu);
  if (!seciliModul) ayarKutusuYeri.appendChild(ayarKutusu);
  document.querySelectorAll('#km-ust-ekle [data-ust]').forEach((b) => {
    b.classList.toggle('on', b.dataset.ust === state.Modul_Ust);
  });
  ayarKutusunuDoldur();
  modulVurgusu();
}

function modulPaneliniGuncelle() {
  const moduler = state.Tasarim_Stili === 'moduler_ray';
  const kurgu = state.Kenar_Kurgusu;
  const yanVar = kurgu !== 'ust';
  const ustVar = kurgu !== 'yan' && kurgu !== 'pano';
  document.getElementById('km-yan-blok').hidden = moduler && !yanVar;
  document.getElementById('km-yan-baslik').textContent =
    kurgu === 'pano' ? 'PANO MODÜLLERİ' : 'YAN PANEL MODÜLLERİ (YUKARIDAN AŞAĞI)';
  document.getElementById('km-ust-blok').hidden = moduler && !ustVar;
  document.getElementById('col-Telefon_Yonu').hidden =
    !(moduler && ustVar && state.Modul_Ust === 'telefon');
  const panoSatiri = document.querySelector('#panel-moduller .param-row[data-modul="pano"]');
  if (panoSatiri) panoSatiri.hidden = !(moduler && kurgu === 'pano');
  // Askı kolu yalnız sabit kancalı modellerde anlamlı
  document.getElementById('row-Aski_Kolu_Uzunlugu_mm').hidden = moduler;
  document.getElementById('modul-not').textContent = !moduler
    ? 'Bir modül eklerseniz kelepçe Modüler Ray modeline geçer.'
    : kurgu === 'pano'
      ? 'Modüle tıklayınca ayarları altında açılır. Modeldeki modülü sürükleyerek panonun istediğiniz yerine taşıyın; tıklayınca çıkar.'
      : 'Modüle tıklayınca ayarları altında açılır. Modeldeki modüle tıklayınca çıkar.';
  modulListesiniCiz();
}

/** Listedeki iki modülün yerini değiştirir (ayarları ve konumlarıyla) */
function modulTakas(a, b) {
  [state.Moduller_Yan, state.Modul_Ayar, state.Modul_Konum].forEach((L) => {
    [L[a], L[b]] = [L[b], L[a]];
  });
}

document.getElementById('km-yan-liste').addEventListener('click', (e) => {
  if (e.target.closest('.km-ayar-kutu')) return;
  const b = e.target.closest('button');
  const L = state.Moduller_Yan;
  if (!b) {
    const li = e.target.closest('li[data-sec]');
    if (!li) return;
    const i = Number(li.dataset.sec);
    seciliModul = seciliModul && seciliModul.yer === 'yan' && seciliModul.i === i ? null : { yer: 'yan', i };
    modulListesiniCiz();
    return;
  }
  if (b.dataset.sil !== undefined) {
    const i = Number(b.dataset.sil);
    [state.Moduller_Yan, state.Modul_Ayar, state.Modul_Konum].forEach((X) => X.splice(i, 1));
    if (seciliModul && seciliModul.yer === 'yan') {
      if (seciliModul.i === i) seciliModul = null;
      else if (seciliModul.i > i) seciliModul.i--;
    }
  } else if (b.dataset.yukari !== undefined) {
    const i = Number(b.dataset.yukari);
    if (i > 0) {
      modulTakas(i - 1, i);
      if (seciliModul && seciliModul.yer === 'yan' && seciliModul.i === i) seciliModul.i = i - 1;
    }
  } else if (b.dataset.asagi !== undefined) {
    const i = Number(b.dataset.asagi);
    if (i < L.length - 1) {
      modulTakas(i, i + 1);
      if (seciliModul && seciliModul.yer === 'yan' && seciliModul.i === i) seciliModul.i = i + 1;
    }
  } else return;
  rebuildAllCADGeometry();
});
document.getElementById('km-yan-ekle').addEventListener('click', (e) => {
  const b = e.target.closest('[data-ekle]');
  if (!b || state.Moduller_Yan.length >= MODUL_YAN_EN_COK) return;
  state.Moduller_Yan.push(b.dataset.ekle);
  state.Modul_Ayar.push({});
  state.Modul_Konum.push(null);
  // Yeni modül seçili gelir: ayarları hemen açık
  seciliModul = { yer: 'yan', i: state.Moduller_Yan.length - 1 };
  if (state.Kenar_Kurgusu === 'ust') state.Kenar_Kurgusu = 'ikisi';
  moduleGec();
  syncInputsFromState();
  rebuildAllCADGeometry();
});
document.getElementById('km-ust-liste').addEventListener('click', (e) => {
  if (e.target.closest('.km-ayar-kutu')) return;
  if (e.target.closest('[data-ust-sil]')) {
    state.Modul_Ust = 'bos';
    state.Modul_Ust_Ayar = {};
    if (seciliModul && seciliModul.yer === 'ust') seciliModul = null;
    rebuildAllCADGeometry();
    return;
  }
  if (e.target.closest('li[data-sec="ust"]')) {
    seciliModul = seciliModul && seciliModul.yer === 'ust' ? null : { yer: 'ust' };
    modulListesiniCiz();
  }
});
document.getElementById('km-ust-ekle').addEventListener('click', (e) => {
  const b = e.target.closest('[data-ust]');
  if (!b) return;
  if (state.Modul_Ust !== b.dataset.ust) state.Modul_Ust_Ayar = {};
  state.Modul_Ust = b.dataset.ust;
  seciliModul = { yer: 'ust' };
  if (state.Kenar_Kurgusu === 'yan' || state.Kenar_Kurgusu === 'pano') state.Kenar_Kurgusu = 'ikisi';
  moduleGec();
  syncInputsFromState();
  rebuildAllCADGeometry();
});

// ---------- Modelde: tıkla çıkar, panoda sürükle taşı ----------
// Fare modülün üstüne gelince modül kırmızımsı olur; tıklayınca (sürükleme
// değilse) modül listeden çıkar. Panoda modül sürüklenirse panonun
// istenen yerine (ray ve sağ-sol konum) taşınır; duvar organizatöründeki
// ızgara gibi. Sahneyi çevirmek etkilenmez.
const matModulSil = matModul.clone();
matModulSil.color.setHex(0xd9534f);
const matModulSecili = matModul.clone();
matModulSecili.color.setHex(0x6a5acd);
const isinci = new THREE.Raycaster();
const fareNdc = new THREE.Vector2();
let ustundeki = null;
let basilanYer = null;
let surukle = null;

function modulVurgusu() {
  moduller.forEach((md) => {
    if (md === ustundeki) return;
    const sec = seciliModul && (seciliModul.yer === 'ust' ? md.yer === 'ust' : md.yer === 'yan' && md.oge.sira === seciliModul.i);
    md.mesh.material = sec ? matModulSecili : matModul;
  });
}
function isinKur(e) {
  const r = canvas.getBoundingClientRect();
  fareNdc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  isinci.setFromCamera(fareNdc, activeCamera);
}
function moduleDenk(e) {
  if (state.viewMode !== 'assembled' || !moduller.length) return null;
  isinKur(e);
  const vur = isinci.intersectObjects(moduller.map((md) => md.mesh), false)[0];
  return vur ? moduller.find((md) => md.mesh === vur.object) || null : null;
}
function vurguYap(md) {
  if (ustundeki === md) return;
  ustundeki = md;
  modulVurgusu();
  if (md) md.mesh.material = matModulSil;
  const pano = state.Kenar_Kurgusu === 'pano';
  canvas.style.cursor = md ? (pano && md.yer === 'yan' ? 'grab' : 'pointer') : '';
  canvas.title = md ? (pano && md.yer === 'yan' ? 'Sürükle: taşı · Tıkla: çıkar' : 'Tıkla: bu modülü çıkar') : '';
}
const panoDuzlemi = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);
function panoNoktasi(e) {
  isinKur(e);
  panoDuzlemi.constant = -currentDim.wallT;
  const p = new THREE.Vector3();
  return isinci.ray.intersectPlane(panoDuzlemi, p) ? p : null;
}
const yRayOf = (k) => currentDim.wallT - RAY.ilk - k * RAY.adim;

canvas.addEventListener('pointermove', (e) => {
  if (surukle) {
    const p = panoNoktasi(e);
    if (!p) return;
    if (Math.hypot(e.clientX - surukle.x0, e.clientY - surukle.y0) > 5) surukle.oynadi = true;
    const { md, dz, dy } = surukle;
    const u = md.geom.userData;
    const W = currentDim.moduler.pano.W;
    const z = THREE.MathUtils.clamp(Math.round((p.z + dz) / 2) * 2, -W / 2 + u.W / 2, W / 2 - u.W / 2);
    const k = THREE.MathUtils.clamp(Math.round((currentDim.wallT - RAY.ilk - (p.y + dy)) / RAY.adim), 0, 8);
    surukle.z = z;
    surukle.k = k;
    md.pos.set(md.oge.x, yRayOf(k), z);
    return;
  }
  if (e.buttons) return;
  vurguYap(moduleDenk(e));
});
canvas.addEventListener('pointerleave', () => { if (!surukle) vurguYap(null); });
canvas.addEventListener('pointerdown', (e) => {
  basilanYer = { x: e.clientX, y: e.clientY };
  const md = moduleDenk(e);
  if (md && md.yer === 'yan' && state.Kenar_Kurgusu === 'pano' && !state.exploded) {
    const p = panoNoktasi(e);
    if (!p) return;
    controls.enabled = false;
    surukle = { md, x0: e.clientX, y0: e.clientY, dz: md.oge.z - p.z, dy: md.oge.y - p.y, z: md.oge.z, k: md.oge.k || 0, oynadi: false };
    canvas.style.cursor = 'grabbing';
  }
});
window.addEventListener('pointerup', (e) => {
  if (surukle) {
    const s = surukle;
    surukle = null;
    controls.enabled = true;
    if (s.oynadi) {
      basilanYer = null;
      // Başka modülle çakışıyorsa yerine döner
      const u = s.md.geom.userData;
      const yA = yRayOf(s.k) + u.yMin, yB = yRayOf(s.k) + u.yMax;
      const cakisma = moduller.some((o) => {
        if (o === s.md || o.yer !== 'yan') return false;
        const v = o.geom.userData;
        const oy = o.oge.y;
        return Math.abs(o.oge.z - s.z) < (v.W + u.W) / 2 + 1 && oy + v.yMin < yB - 1 && oy + v.yMax > yA + 1;
      });
      if (cakisma) {
        s.md.pos.set(s.md.oge.x, s.md.oge.y, s.md.oge.z);
        return;
      }
      // Bütün modüllerin konumu sabitlenir: biri taşınınca ötekiler kaymasın
      moduller.forEach((o) => {
        if (o.yer !== 'yan' || !Number.isInteger(o.oge.sira)) return;
        state.Modul_Konum[o.oge.sira] = o === s.md ? { z: s.z, k: s.k } : { z: o.oge.z, k: o.oge.k || 0 };
      });
      rebuildAllCADGeometry();
      return;
    }
  }
  if (!basilanYer || e.target !== canvas) { basilanYer = null; return; }
  const kaydi = Math.hypot(e.clientX - basilanYer.x, e.clientY - basilanYer.y);
  basilanYer = null;
  if (kaydi > 5) return;
  const md = moduleDenk(e);
  if (!md) return;
  if (md.yer === 'ust') {
    state.Modul_Ust = 'bos';
    state.Modul_Ust_Ayar = {};
    if (seciliModul && seciliModul.yer === 'ust') seciliModul = null;
  } else if (Number.isInteger(md.oge.sira)) {
    const i = md.oge.sira;
    [state.Moduller_Yan, state.Modul_Ayar, state.Modul_Konum].forEach((X) => X.splice(i, 1));
    if (seciliModul && seciliModul.yer === 'yan') {
      if (seciliModul.i === i) seciliModul = null;
      else if (seciliModul.i > i) seciliModul.i--;
    }
  } else return;
  vurguYap(null);
  rebuildAllCADGeometry();
});

// Kenar kurgusu ve telefon yönü: başka modeldeyken seçilirse Modüler Ray'e geçilir
MODUL_SECIM_KEYS.forEach((key) => {
  const el = document.getElementById(`sel-${key}`);
  if (!el) return;
  el.addEventListener('change', (e) => {
    state[key] = e.target.value;
    if (key !== 'Telefon_Yonu') moduleGec();
    rebuildAllCADGeometry();
  });
});

// Mağaza köprüsü: modül listesi, modüle özel ayarlar ve konumlar form
// alanında durmaz, kayıtla taşınır (bkz. adjy.js durumOku / durumYaz / ozetEk)
window.__ADJY_KELEPCE = {
  durum: () => ({
    yan: state.Moduller_Yan.slice(),
    ust: state.Modul_Ust,
    ayar: state.Modul_Ayar.map((a) => ({ ...(a || {}) })),
    konum: state.Modul_Konum.slice(),
    ustAyar: { ...state.Modul_Ust_Ayar }
  }),
  yaz: (ek) => {
    if (!ek) return;
    if (Array.isArray(ek.yan)) {
      state.Moduller_Yan = ek.yan.filter((t) => MODUL_TURLERI.yan[t] && t !== 'bos').slice(0, MODUL_YAN_EN_COK);
      state.Modul_Ayar = state.Moduller_Yan.map((_, i) => (Array.isArray(ek.ayar) && ek.ayar[i]) || {});
      state.Modul_Konum = state.Moduller_Yan.map((_, i) => (Array.isArray(ek.konum) && ek.konum[i]) || null);
    }
    if (ek.ust && MODUL_TURLERI.ust[ek.ust]) state.Modul_Ust = ek.ust;
    state.Modul_Ust_Ayar = ek.ustAyar || {};
    seciliModul = null;
    rebuildAllCADGeometry();
  },
  ozet: () => {
    if (state.Tasarim_Stili !== 'moduler_ray') return [];
    const r = [];
    if (state.Kenar_Kurgusu !== 'ust') {
      const pano = state.Kenar_Kurgusu === 'pano';
      r.push({
        ad: pano ? `Pano (${state.Pano_Genislik_mm} mm)` : 'Yan panel modülleri',
        deger: state.Moduller_Yan.length ? `${state.Moduller_Yan.length} modül` : 'Yok (boş raylar)'
      });
      state.Moduller_Yan.forEach((t, i) => {
        const yer = (currentDim && currentDim.moduler ? currentDim.moduler.yerlesim : []).find((y) => y.yer === 'yan' && y.sira === i);
        const konum = pano && yer ? ` · ${(yer.k || 0) + 1}. ray, ortadan ${Math.round(yer.z)} mm` : '';
        r.push({ ad: `${i + 1}. modül`, deger: `${MODUL_ADLARI.yan[t]}${ayarMetni(t, state.Modul_Ayar[i]) ? ' · ' + ayarMetni(t, state.Modul_Ayar[i]) : ''}${konum}` });
      });
    }
    if (state.Kenar_Kurgusu !== 'yan' && state.Kenar_Kurgusu !== 'pano') {
      r.push({
        ad: 'Masa üstü modül',
        deger: state.Modul_Ust === 'bos'
          ? 'Yok (boş ray)'
          : `${MODUL_ADLARI.ust[state.Modul_Ust]}${ayarMetni(state.Modul_Ust, state.Modul_Ust_Ayar) ? ' · ' + ayarMetni(state.Modul_Ust, state.Modul_Ust_Ayar) : ''}`
      });
    }
    return r;
  }
};

// Parametric Sliders + Number Inputs. Modül ayarıysa ve bir modül seçiliyse
// yalnız o modüle yazılır; değilse genel ayardır.
PARAM_KEYS.forEach((key) => {
  const rng = document.getElementById(`rng-${key}`);
  const num = document.getElementById(`num-${key}`);

  const handleParamChange = (val) => {
    const parsed = parseFloat(val);
    if (Number.isNaN(parsed)) return;
    if (seciliAnahtarlar().includes(key)) seciliAyar()[key] = parsed;
    else state[key] = parsed;
    if (rng) rng.value = parsed;
    if (num) num.value = parsed;
    rebuildAllCADGeometry();
  };

  rng.addEventListener('input', (e) => handleParamChange(e.target.value));
  num.addEventListener('change', (e) => handleParamChange(e.target.value));
});

['rng-Sikma_Pozisyonu_pct', 'num-Sikma_Pozisyonu_pct'].forEach((id) => {
  document.getElementById(id).addEventListener('input', (e) => {
    const v = THREE.MathUtils.clamp(parseFloat(e.target.value) || 0, 0, 100);
    state.Sikma_Pozisyonu_pct = v;
    document.getElementById('rng-Sikma_Pozisyonu_pct').value = v;
    document.getElementById('num-Sikma_Pozisyonu_pct').value = v;
    updatePoseTargets();
  });
});

// Presets
document.getElementById('preset-selector').addEventListener('change', (e) => {
  const p = PRESETS[e.target.value];
  if (!p) return;
  state.Tasarim_Stili = p.Tasarim_Stili;
  PARAM_KEYS.forEach((k) => {
    if (p[k] !== undefined) state[k] = p[k];
  });
  syncInputsFromState();
  rebuildAllCADGeometry();
});

// Mode Switch
document.querySelectorAll('[data-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.viewMode = btn.dataset.mode;
    document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('active', b === btn));
    if (state.viewMode === 'printbed' && state.clipAxis === 'z') {
      setClipAxis('none');
    }
    ghostDeskGroup.visible = state.viewMode === 'assembled' && state.showDeskPreview && !state.exploded;
    refreshEngineeringReadouts();
    updatePoseTargets();
  });
});

document.querySelectorAll('[data-proj]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-proj]').forEach((b) => b.classList.toggle('active', b === btn));
    switchCameraProjection(btn.dataset.proj);
  });
});

document.querySelectorAll('[data-view]').forEach((btn) => {
  btn.addEventListener('click', () => setStandardCADView(btn.dataset.view));
});

document.querySelectorAll('[data-display]').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.displayMode = btn.dataset.display;
    document.querySelectorAll('[data-display]').forEach((b) => b.classList.toggle('active', b === btn));
    applyDisplayAndClippingState();
  });
});

function setClipAxis(axis, offsetVal = 0) {
  state.clipAxis = axis;
  state.clipOffset = offsetVal;
  document.querySelectorAll('[data-clip]').forEach((b) => b.classList.toggle('active', b.dataset.clip === axis));
  const wrap = document.getElementById('clip-slider-wrap');
  wrap.hidden = axis === 'none';
  document.getElementById('rng-clip-offset').value = offsetVal;
  document.getElementById('val-clip-offset').textContent = `${offsetVal.toFixed(1)} mm`;
  applyDisplayAndClippingState();
}

document.querySelectorAll('[data-clip]').forEach((btn) => {
  btn.addEventListener('click', () => setClipAxis(btn.dataset.clip, 0));
});

document.getElementById('rng-clip-offset').addEventListener('input', (e) => {
  state.clipOffset = parseFloat(e.target.value) || 0;
  document.getElementById('val-clip-offset').textContent = `${state.clipOffset.toFixed(1)} mm`;
  applyDisplayAndClippingState();
});

document.getElementById('btn-inspect-thread-section').addEventListener('click', () => {
  if (state.viewMode !== 'assembled') {
    document.querySelector('[data-mode="assembled"]').click();
  }
  setClipAxis('z', 0);
  const dim = currentDim;
  const focusY = dim.yJawTop + 2;
  controls.target.set(dim.xScrew + 6, focusY, 0);
  activeCamera.position.set(dim.xScrew + 12, focusY + 6, 98);
  controls.update();
});

document.getElementById('btn-auto-fix-dfm').addEventListener('click', () => {
  if (state.Ic_Kose_Radyus_mm < 6) state.Ic_Kose_Radyus_mm = 6;
  const neededWidth = Math.ceil(state.Basilir_Vida_Capi_mm + 8 + state.Dis_Bosluk_Toleransi_mm * 2);
  if (state.Aparat_Eni_mm < neededWidth) {
    state.Aparat_Eni_mm = Math.min(50, neededWidth);
  }
  syncInputsFromState();
  rebuildAllCADGeometry();
});

document.getElementById('chk-desk-preview').addEventListener('change', (e) => {
  state.showDeskPreview = e.target.checked;
  updatePoseTargets();
});

document.getElementById('chk-exploded').addEventListener('change', (e) => {
  state.exploded = e.target.checked;
  updatePoseTargets();
});

document.getElementById('sel-material').addEventListener('change', (e) => {
  state.Malzeme = e.target.value;
  const mat = MATERIALS[state.Malzeme];
  if (mat) {
    state.Filament_Kg_Fiyati_TL = mat.defaultPriceTL;
    document.getElementById('num-Filament_Kg_Fiyati_TL').value = mat.defaultPriceTL;
  }
  applyDisplayAndClippingState();
  refreshEngineeringReadouts();
});

document.getElementById('num-Doluluk_Orani_pct').addEventListener('change', (e) => {
  state.Doluluk_Orani_pct = THREE.MathUtils.clamp(parseFloat(e.target.value) || 40, 15, 100);
  e.target.value = state.Doluluk_Orani_pct;
  refreshEngineeringReadouts();
});

document.getElementById('num-Filament_Kg_Fiyati_TL').addEventListener('change', (e) => {
  state.Filament_Kg_Fiyati_TL = Math.max(50, parseFloat(e.target.value) || 680);
  e.target.value = state.Filament_Kg_Fiyati_TL;
  refreshEngineeringReadouts();
});

document.getElementById('btn-reset-defaults').addEventListener('click', () => {
  Object.assign(state, PRESETS.moduler_istasyon, {
    Sikma_Pozisyonu_pct: 78,
    Malzeme: 'petg',
    Doluluk_Orani_pct: 40,
    Filament_Kg_Fiyati_TL: 680,
    exploded: false,
    showDeskPreview: true
  });
  document.getElementById('preset-selector').value = 'moduler_istasyon';
  syncInputsFromState();
  setClipAxis('none');
  rebuildAllCADGeometry();
});

// Exporters
document.getElementById('btn-stl-body').addEventListener('click', () =>
  exportPartSTL('body', currentGeometries, currentDim, assemblyRoot)
);
document.getElementById('btn-stl-screw').addEventListener('click', () =>
  exportPartSTL('screw', currentGeometries, currentDim, assemblyRoot)
);
document.getElementById('btn-stl-pad').addEventListener('click', () =>
  exportPartSTL('pad', currentGeometries, currentDim, assemblyRoot)
);
document.getElementById('btn-stl-moduller').addEventListener('click', () =>
  exportModulSTLs(moduller.map((md) => md.geom), currentDim)
);
document.getElementById('btn-stl-platter').addEventListener('click', () =>
  exportPartSTL('platter', currentGeometries, currentDim, assemblyRoot)
);
document.getElementById('btn-stl-assembled').addEventListener('click', () =>
  exportPartSTL('assembled', currentGeometries, currentDim, assemblyRoot)
);

document.getElementById('btn-export-obj').addEventListener('click', () =>
  exportOBJPlatter(currentGeometries, currentDim)
);
document.getElementById('btn-export-glb').addEventListener('click', () =>
  exportGLBScene(assemblyRoot, currentDim)
);
document.getElementById('btn-export-dxf').addEventListener('click', () =>
  exportProfileDXF(currentDim)
);
document.getElementById('btn-export-scad').addEventListener('click', () =>
  exportOpenSCAD(state, currentDim)
);

const antetModal = document.getElementById('antet-modal');
document.getElementById('btn-preview-antet').addEventListener('click', () => {
  document.getElementById('antet-svg-container').innerHTML = generateImalatAntetiSVG(state, currentMetrics);
  antetModal.hidden = false;
});
document.getElementById('btn-close-antet').addEventListener('click', () => {
  antetModal.hidden = true;
});
antetModal.addEventListener('click', (e) => {
  if (e.target === antetModal) antetModal.hidden = true;
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !antetModal.hidden) antetModal.hidden = true;
});

document.getElementById('btn-export-svg').addEventListener('click', () =>
  exportImalatAntetiSVG(state, currentMetrics)
);
document.getElementById('btn-modal-download-svg').addEventListener('click', () =>
  exportImalatAntetiSVG(state, currentMetrics)
);

document.getElementById('btn-export-csv').addEventListener('click', () =>
  exportLoadAndCostCSV(state, currentMetrics, computeStructuralAndCostMetrics, currentMetrology)
);

// ============================================================================
// FRAME-RATE INDEPENDENT DAMPED RENDER LOOP
// ============================================================================
const clock = new THREE.Clock();
let fpsFrames = 0;
let fpsAccum = 0;
const fpsChip = document.getElementById('hud-fps');

function dampVec3(current, target, lambda, dt) {
  const alpha = 1 - Math.exp(-lambda * dt);
  current.lerp(target, alpha);
}

function dampQuat(current, target, lambda, dt) {
  const alpha = 1 - Math.exp(-lambda * dt);
  current.slerp(target, alpha);
}

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);

  dampVec3(bodyWrapper.position, targetPoses.bodyPos, 9.0, dt);
  dampQuat(bodyWrapper.quaternion, targetPoses.bodyQuat, 9.0, dt);

  dampVec3(screwWrapper.position, targetPoses.screwPos, 10.0, dt);
  dampQuat(screwWrapper.quaternion, targetPoses.screwQuat, 10.0, dt);

  dampVec3(padWrapper.position, targetPoses.padPos, 10.0, dt);
  dampQuat(padWrapper.quaternion, targetPoses.padQuat, 10.0, dt);
  dampVec3(screw2Wrapper.position, ikinciPoz.screwPos, 10.0, dt);
  dampQuat(screw2Wrapper.quaternion, ikinciPoz.screwQuat, 10.0, dt);
  dampVec3(pad2Wrapper.position, ikinciPoz.padPos, 10.0, dt);
  dampQuat(pad2Wrapper.quaternion, ikinciPoz.padQuat, 10.0, dt);
  moduller.forEach((md) => {
    dampVec3(md.wrapper.position, md.pos, 10.0, dt);
    dampQuat(md.wrapper.quaternion, md.quat, 10.0, dt);
  });

  controls.update();
  renderer.render(scene, activeCamera);

  fpsFrames++;
  fpsAccum += dt;
  if (fpsAccum >= 0.5) {
    fpsChip.textContent = `${Math.round(fpsFrames / fpsAccum)} FPS`;
    fpsFrames = 0;
    fpsAccum = 0;
  }
}

window.addEventListener('resize', updateViewportSize);

updateViewportSize();
syncInputsFromState();
rebuildAllCADGeometry();
animate();
