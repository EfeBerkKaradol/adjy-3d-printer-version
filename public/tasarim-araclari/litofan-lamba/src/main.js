import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import {
  loadPresetPhotoCanvas,
  loadImageFileToCanvas,
  buildLuminanceGrid,
  renderFallbackCanvas
} from './image-processor.js';

import {
  agYogunlugu,
  buildLithophaneLampAssembly,
  createCreasedDisplayGeometry,
  computeAssemblySpec,
  enKucukCap,
  tamDenetim
} from './lithophane-cad.js';

import { geoHazir } from '../../_adjy/geo.js';

import {
  computeCanliMetrajTablosu,
  formatHoursTr,
  generateImalatAntetiSVG,
  exportWatertightBinarySTL,
  exportImalatAntetiSVG,
  exportCanliMetrajCSV,
  exportParametricSCAD,
  triggerDownloadBlob
} from './antet-bom-exporters.js';

// ============================================================================
// APPLICATION STATE
// ============================================================================
const state = {
  params: {
    Form_Tipi: 'Cylinder',
    Capi_veya_En_mm: 120,
    Yukseklik_mm: 150,
    Min_Cidar_mm: 0.80,
    Maks_Cidar_mm: 3.20,
    Cerceve_Kalinlik_mm: 3.0,
    Taban_Gecme_Toleransi_mm: 0.20,
    Ic_Isik_Test_Slider: 82,
    Duy_Tipi: 'E14'
  },
  altYazi: '',
  altTarih: '',
  // Gece (ışık açık) / gündüz (ışık kapalı) önizlemesi; seviye yumuşak geçer
  isikAcik: true,
  isikSeviye: 1,
  presetId: 'galata_bosphorus',
  kelvin: 2700,
  wrapMode: 'framed_window',
  invertImage: false,
  imageContrast: 1.12,
  smoothPasses: 1,
  materialKey: 'PLA_WHITE',
  meshQuality: 'high',
  renderMode: 'optical',
  studioPreset: 'studio_softbox',
  assemblyMode: 'assembled',
  cameraMode: 'persp',
  showGrid: false,
  sectionEnabled: false,
  sectionOffset: 0,

  sourceCanvas: null,
  imageName: '01 · Galata Kulesi & Boğaz Vapuru (S/B)',
  luminanceGrid: null,
  assembly: null,
  bomData: null,
  latestSvgMarkup: '',
  latestRenderBlob: null
};

const KELVIN_COLORS = {
  2700: new THREE.Color(0xffb454),
  4000: new THREE.Color(0xfff1da),
  2200: new THREE.Color(0xff8924)
};

// ============================================================================
// SAHNE: AHŞAP MASA + SIVA DUVAR (dokular koddan üretilir)
// ============================================================================
/** Kafes gürültüsü: 0..1, kenarda kesintisiz sarar (px, py: kafes boyu) */
function gurultu(tohum, px, py) {
  let s = tohum;
  const t = Float32Array.from({ length: px * py }, () => (s = (s * 16807) % 2147483647) / 2147483647);
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    let fx = x - xi, fy = y - yi;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    const al = (i, j) => t[(((j % py) + py) % py) * px + (((i % px) + px) % px)];
    const u = al(xi, yi) + (al(xi + 1, yi) - al(xi, yi)) * fx;
    const v = al(xi, yi + 1) + (al(xi + 1, yi + 1) - al(xi, yi + 1)) * fx;
    return u + (v - u) * fy;
  };
}

function dokuYap(boy, tekrarX, tekrarY, renk) {
  const c = document.createElement('canvas');
  c.width = c.height = boy;
  const x = c.getContext('2d');
  const im = x.createImageData(boy, boy);
  for (let j = 0, k = 0; j < boy; j++) {
    for (let i = 0; i < boy; i++, k += 4) {
      const [r, g, b] = renk(i / boy, j / boy);
      im.data[k] = r;
      im.data[k + 1] = g;
      im.data[k + 2] = b;
      im.data[k + 3] = 255;
    }
  }
  x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(tekrarX, tekrarY);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Ceviz: lif boyunca (x) uzun, enine sık damar */
function ahsapDokusu() {
  const iri = gurultu(48271, 3, 14), damar = gurultu(1777, 5, 90), ince = gurultu(913, 14, 380);
  return dokuYap(768, 2, 2, (u, v) => {
    const k = iri(u * 3, v * 14);
    const t = Math.min(1, Math.max(0, 0.16 + 0.34 * k + 0.38 * damar(u * 5, v * 90 + 2.2 * k) + 0.16 * ince(u * 14, v * 380)));
    return [44 + 74 * t, 27 + 47 * t, 17 + 29 * t];
  });
}
function sivaDokusu() {
  const iri = gurultu(733, 7, 7), ince = gurultu(5511, 160, 160);
  return dokuYap(512, 3, 2, (u, v) => {
    const t = 104 + 9 * iri(u * 7, v * 7) + 5 * ince(u * 160, v * 160);
    return [t, t * 0.97, t * 0.93];
  });
}

// ============================================================================
// THREE.JS RENDERER, CAMERAS & POST-PROCESSING COMPOSER (MSAA + BLOOM)
// ============================================================================
const container = document.getElementById('webgl-container');
const canvas = document.getElementById('webgl-canvas');

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.localClippingEnabled = true;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0c0d11);
scene.fog = new THREE.FogExp2(0x0c0d11, 0.00075);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
pmrem.dispose();

// Cameras (1 unit = 1.00 mm) — Framed to showcase both front Galata relief AND long diagonal cast shadow!
const perspCamera = new THREE.PerspectiveCamera(33, 1, 1, 3200);
perspCamera.position.set(118, 168, 425);

const orthoCamera = new THREE.OrthographicCamera(-160, 160, 160, -160, -1500, 3200);
orthoCamera.position.copy(perspCamera.position);

let activeCamera = perspCamera;

const controls = new OrbitControls(activeCamera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.target.set(0, 82, 0);
controls.maxDistance = 960;
controls.minDistance = 42;
controls.maxPolarAngle = Math.PI * 0.492; // Keep camera above studio tabletop

// Multisampled Post-Processing Pipeline (RenderPass -> UnrealBloomPass -> OutputPass)
const renderTarget = new THREE.WebGLRenderTarget(800, 600, {
  type: THREE.HalfFloatType,
  samples: 4
});
const composer = new EffectComposer(renderer, renderTarget);
const renderPass = new RenderPass(scene, activeCamera);
composer.addPass(renderPass);

const bloomPass = new UnrealBloomPass(new THREE.Vector2(800, 600), 0.24, 0.58, 0.84);
composer.addPass(bloomPass);

const outputPass = new OutputPass();
composer.addPass(outputPass);

const clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);

// ============================================================================
// MULTI-SHADOW STUDIO LIGHTING RIG
// ============================================================================
const hemiLight = new THREE.HemisphereLight(0xdce4f5, 0x1a1816, 0.42);
scene.add(hemiLight);

// 1) Primary Shadow-Casting Studio Softbox Key Spotlight (casts diagonal tabletop + relief shadows!)
const keySpotLight = new THREE.SpotLight(0xfff8ed, 3.2, 1200, 0.58, 0.72, 1.05);
keySpotLight.position.set(-205, 268, 210);
keySpotLight.target.position.set(15, 58, -20);
keySpotLight.castShadow = true;
keySpotLight.shadow.mapSize.set(2048, 2048);
keySpotLight.shadow.camera.near = 95;
keySpotLight.shadow.camera.far = 820;
keySpotLight.shadow.bias = -0.00016;
keySpotLight.shadow.normalBias = 0.035;
keySpotLight.shadow.radius = 3.8;
scene.add(keySpotLight);
scene.add(keySpotLight.target);

// 2) Cool Architectural Rim / Hair Backlight (separates dark base & crown edge from backdrop)
const rimDirLight = new THREE.DirectionalLight(0x9cb4dc, 0.75);
rimDirLight.position.set(220, 185, -195);
scene.add(rimDirLight);

// 3) Shadow-Casting Interior E14 Warm LED PointLight (casts 360° base umbra & top-opening backdrop wash!)
const interiorPointLight = new THREE.PointLight(0xffb454, 3.6, 720, 1.28);
interiorPointLight.position.set(0, 88, 0);
interiorPointLight.castShadow = true;
interiorPointLight.shadow.mapSize.set(1024, 1024);
interiorPointLight.shadow.camera.near = 8;
interiorPointLight.shadow.camera.far = 680;
interiorPointLight.shadow.bias = -0.0004;
interiorPointLight.shadow.radius = 4.2;
scene.add(interiorPointLight);

// 4) Aydınlanan gövdenin kendisi: fotoğraftan süzülen ışık masaya ve duvara vurur (gölgesiz)
const govdeIsigi = new THREE.PointLight(0xffb454, 0, 0, 1.15);
govdeIsigi.position.set(0, 95, 0);
scene.add(govdeIsigi);

// ============================================================================
// STUDIO STAGE: CYCLORAMA + CONTACT AO & PHOTO-CAUSTIC GOBO TABLE LAYER
// ============================================================================
const floorGroup = new THREE.Group();
scene.add(floorGroup);

const masa = new THREE.Mesh(
  new THREE.PlaneGeometry(1800, 900),
  new THREE.MeshStandardMaterial({ map: ahsapDokusu(), roughness: 0.5, metalness: 0, envMapIntensity: 0.12 })
);
masa.rotation.x = -Math.PI / 2;
masa.position.set(0, -0.05, 230);
masa.receiveShadow = true;
// Duvar tek yüzlü: arkadan bakan kamera onu görmez, lamba kapanmaz
const duvar = new THREE.Mesh(
  new THREE.PlaneGeometry(1800, 1100),
  new THREE.MeshStandardMaterial({ map: sivaDokusu(), roughness: 0.95, metalness: 0, envMapIntensity: 0.06 })
);
duvar.position.set(0, 550, -220);
duvar.receiveShadow = true;
floorGroup.add(masa, duvar);

// Azimuthal 256x1 Beer-Lambert Photo Transmission Lookup Texture for Tabletop Caustic Glow & Shadow Rays
const AZIMUTH_BINS = 256;
const azimuthData = new Uint8Array(AZIMUTH_BINS * 4);
for (let i = 0; i < AZIMUTH_BINS; i++) {
  azimuthData[i * 4] = 180;
  azimuthData[i * 4 + 1] = 180;
  azimuthData[i * 4 + 2] = 180;
  azimuthData[i * 4 + 3] = 255;
}
const azimuthTransTex = new THREE.DataTexture(azimuthData, AZIMUTH_BINS, 1, THREE.RGBAFormat);
azimuthTransTex.wrapS = THREE.RepeatWrapping;
azimuthTransTex.minFilter = THREE.LinearFilter;
azimuthTransTex.magFilter = THREE.LinearFilter;
azimuthTransTex.needsUpdate = true;

// Premultiplied Contact AO + Base Umbra + Azimuthal Lithophane Caustic Glow Shader Plane
// Blending: C_out = C_table * (1.0 - alpha) + rgb  -> Simultaneously darkens contact shadow AND projects warm photo caustics!
const tableOpticsUniforms = {
  uAzimuthTex: { value: azimuthTransTex },
  uFootRef: { value: 64.8 },
  uFormCode: { value: 0 }, // 0=Cylinder, 1=Curved_Panel, 2=Hexagon
  uBacklight: { value: 0.82 },
  uLedColor: { value: KELVIN_COLORS[2700].clone() },
  uLiftY: { value: 0.0 }
};

const tableOpticsMat = new THREE.ShaderMaterial({
  uniforms: tableOpticsUniforms,
  transparent: true,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendEquation: THREE.AddEquation,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: `
    varying vec2 vWorldXZ;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldXZ = wp.xz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    varying vec2 vWorldXZ;
    uniform sampler2D uAzimuthTex;
    uniform float uFootRef;
    uniform int uFormCode;
    uniform float uBacklight;
    uniform vec3 uLedColor;
    uniform float uLiftY;

    float hexSec(float th) {
      float a = mod(th + 3.14159265, 6.2831853) - 3.14159265;
      float secCenter = floor((a + 0.52359878) / 1.04719755) * 1.04719755;
      float psi = clamp(a - secCenter, -0.52359878, 0.52359878);
      return 1.0 / cos(psi);
    }

    void main() {
      float r = length(vWorldXZ);
      float th = atan(vWorldXZ.x, vWorldXZ.y); // -PI..+PI, 0 at +Z front

      float rBound = uFootRef;
      if (uFormCode == 2) {
        rBound = uFootRef * hexSec(th);
      } else if (uFormCode == 1) {
        float rearBlend = smoothstep(1.18, 1.85, abs(th));
        rBound = mix(uFootRef, max(35.0, uFootRef * 0.62), rearBlend);
      }

      float d = r - rBound;

      // 1) Natural Grounding Crevice Contact AO (tight under lip, never looking like an artificial ring)
      float tightCrevice = exp(-max(0.0, d) / (2.4 + uLiftY * 0.28)) * 0.72;
      float softAmbientSkirt = exp(-max(0.0, d) / (16.0 + uLiftY * 0.6)) * 0.24;
      float insideFoot = d < 0.0 ? 0.90 : 0.0;
      float contactAO = clamp(max(insideFoot, tightCrevice + softAmbientSkirt * 0.55), 0.0, 0.90);

      // Subtle base shadow transition into warm transmitted light pool
      float baseShadowRing = (1.0 - smoothstep(0.5, 9.0, d)) * uBacklight * 0.22;
      float totalShadowAlpha = clamp(contactAO + baseShadowRing, 0.0, 0.91);

      // 2) Azimuthal Photo-Driven Transmitted Warm Golden Light Pool & Radial Gobo Shadow Streaks
      float u = (th + 3.14159265) / 6.2831853;
      float t0 = texture2D(uAzimuthTex, vec2(u, 0.5)).r;
      float t1 = texture2D(uAzimuthTex, vec2(u + 0.018, 0.5)).r;
      float t2 = texture2D(uAzimuthTex, vec2(u - 0.018, 0.5)).r;
      float t3 = texture2D(uAzimuthTex, vec2(u + 0.042, 0.5)).r;
      float t4 = texture2D(uAzimuthTex, vec2(u - 0.042, 0.5)).r;
      float azTrans = (t0 * 0.34 + (t1 + t2) * 0.22 + (t3 + t4) * 0.11);

      float umbraReveal = smoothstep(1.5, 18.0, d);
      float radialFalloff = exp(-max(0.0, d) / 118.0) / (1.0 + 0.00012 * r * r);
      float edgeFade = 1.0 - smoothstep(260.0, 355.0, r);

      vec3 warmCaustic = uLedColor * vec3(1.06, 0.72, 0.34) * azTrans * umbraReveal * radialFalloff * edgeFade * uBacklight * 0.78;

      gl_FragColor = vec4(warmCaustic, totalShadowAlpha * edgeFade);
    }
  `
});

const tableOpticsMesh = new THREE.Mesh(new THREE.PlaneGeometry(740, 740), tableOpticsMat);
tableOpticsMesh.rotation.x = -Math.PI / 2;
tableOpticsMesh.position.y = 0.03;
tableOpticsMesh.renderOrder = 1;
floorGroup.add(tableOpticsMesh);

const cadGrid = new THREE.GridHelper(300, 30, 0xe04f33, 0x2a2e39);
cadGrid.position.y = 0.06;
cadGrid.material.opacity = 0.36;
cadGrid.material.transparent = true;
cadGrid.visible = false; // Hidden in photorealistic studio mode so shadows look 100% pure!
floorGroup.add(cadGrid);

const rootAssemblyGroup = new THREE.Group();
scene.add(rootAssemblyGroup);

const lithoMeshGroup = new THREE.Group();
const baseMeshGroup = new THREE.Group();
const hardwareRefGroup = new THREE.Group();
rootAssemblyGroup.add(baseMeshGroup, lithoMeshGroup, hardwareRefGroup);

// ============================================================================
// BEER-LAMBERT SUBSURFACE + 0.12MM FDM LAYER + RELIEF SELF-SHADOW SHADER
// ============================================================================
const lithoOpticalUniforms = {
  uBacklight: { value: 0.82 },
  uLedColor: { value: KELVIN_COLORS[2700].clone() },
  uMinThick: { value: 0.80 },
  uMaxThick: { value: 3.20 },
  uMidY: { value: 75.0 }
};

const lithoOpticalMaterial = new THREE.MeshStandardMaterial({
  color: 0xf4efe4,
  roughness: 0.54,
  metalness: 0.0,
  envMapIntensity: 0.22,
  side: THREE.DoubleSide
});

lithoOpticalMaterial.onBeforeCompile = (shader) => {
  shader.uniforms.uBacklight = lithoOpticalUniforms.uBacklight;
  shader.uniforms.uLedColor = lithoOpticalUniforms.uLedColor;
  shader.uniforms.uMinThick = lithoOpticalUniforms.uMinThick;
  shader.uniforms.uMaxThick = lithoOpticalUniforms.uMaxThick;
  shader.uniforms.uMidY = lithoOpticalUniforms.uMidY;

  shader.vertexShader = shader.vertexShader
    .replace(
      '#include <common>',
      `#include <common>
       attribute float aThickness;
       varying float vThickness;
       varying vec3 vLithoPos;`
    )
    .replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       vThickness = aThickness;
       vLithoPos = position;`
    );

  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <common>',
      `#include <common>
       varying float vThickness;
       varying vec3 vLithoPos;
       uniform float uBacklight;
       uniform vec3 uLedColor;
       uniform float uMinThick;
       uniform float uMaxThick;
       uniform float uMidY;`
    )
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
       float spanT_c = max(0.15, uMaxThick - uMinThick);
       float normT_c = clamp((vThickness - uMinThick) / spanT_c, 0.0, 1.0);
       // 0,2 mm katman; ekranda pikselden inceyse söner (harelenme olmasın)
       float katmanFaz = vLithoPos.y * 31.416;
       float fdmLayer_c = 1.0 - 0.05 * (0.5 - 0.5 * sin(katmanFaz)) * clamp(1.6 - fwidth(katmanFaz), 0.0, 1.0);
       vec3 unlitPla = diffuseColor.rgb * fdmLayer_c;
       // Thick relief zones absorb interior light and catch external raking spotlight shadows
       vec3 backlitAlbedo = mix(vec3(0.40, 0.32, 0.22), vec3(0.052, 0.036, 0.026), pow(normT_c, 0.72)) * fdmLayer_c;
       diffuseColor.rgb = mix(unlitPla, backlitAlbedo, clamp(uBacklight * 1.12, 0.0, 1.0));`
    )
    .replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
       float spanT = max(0.15, uMaxThick - uMinThick);
       float normT = clamp((vThickness - uMinThick) / spanT, 0.0, 1.0);
       float fdmLayer = fdmLayer_c;
       // Beyaz PLA: her mm ışığı kısar, mavi yeşilden, yeşil kırmızıdan önce soğurulur
       float t_mm = max(0.0, vThickness - uMinThick);
       vec3 gecen = exp(-vec3(0.98, 1.38, 2.05) * t_mm * (2.4 / spanT));
       // Ampulün hizası biraz daha parlak
       float dy = (vLithoPos.y - uMidY) / max(42.0, uMidY);
       float parlak = 0.80 + 0.26 * exp(-1.6 * dy * dy);
       vec3 isikRengi = mix(vec3(1.0, 0.90, 0.72), uLedColor, 0.45);
       totalEmissiveRadiance += isikRengi * gecen * parlak * fdmLayer * uBacklight * 1.7;`
    );
};

const baseCadMaterial = new THREE.MeshStandardMaterial({
  color: 0x1b1c1f,
  roughness: 0.58,
  metalness: 0,
  envMapIntensity: 0.7,
  side: THREE.DoubleSide
});
// Mat baskı: 0,2 mm katman çizgisi yüzeyi hafifçe dalgalandırır, pikselden inceyse söner
baseCadMaterial.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\n varying float vKatY;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n vKatY = position.y;');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\n varying float vKatY;')
    .replace('#include <color_fragment>', `#include <color_fragment>
       float faz = vKatY * 31.416;
       diffuseColor.rgb *= 1.0 + 0.22 * sin(faz) * clamp(1.6 - fwidth(faz), 0.0, 1.0);`);
};

const cadShadedLithoMat = new THREE.MeshStandardMaterial({
  color: 0xe8e4da,
  roughness: 0.38,
  metalness: 0.05,
  side: THREE.DoubleSide
});

const xrayLithoMat = new THREE.MeshPhysicalMaterial({
  color: 0x62d2a2,
  transparent: true,
  opacity: 0.36,
  roughness: 0.15,
  depthWrite: false,
  side: THREE.DoubleSide
});

const xrayBaseMat = new THREE.MeshPhysicalMaterial({
  color: 0xf2a93b,
  transparent: true,
  opacity: 0.45,
  roughness: 0.2,
  depthWrite: false,
  side: THREE.DoubleSide
});

const wireLithoMat = new THREE.MeshBasicMaterial({ color: 0xe04f33, wireframe: true });
const wireBaseMat = new THREE.MeshBasicMaterial({ color: 0x8c8f96, wireframe: true });

const edgeLineMat = new THREE.LineBasicMaterial({ color: 0x111216, transparent: true, opacity: 0.52 });
const baseEdgeLineMat = new THREE.LineBasicMaterial({ color: 0xf2a93b, transparent: true, opacity: 0.26 });

const cobFilamentMat = new THREE.MeshStandardMaterial({
  color: 0xfff8e6,
  emissive: 0xffaa33,
  emissiveIntensity: 4.5,
  roughness: 0.15
});

// Opal LED ampul: içi görünmez, bütün yüzeyi ışır
const bulbGlassMat = new THREE.MeshStandardMaterial({
  color: 0xf6f3ec,
  emissive: 0xffd9a0,
  emissiveIntensity: 0,
  roughness: 0.42
});

function rebuildHardwareReference(spec) {
  while (hardwareRefGroup.children.length > 0) {
    const ch = hardwareRefGroup.children.pop();
    if (ch.geometry) ch.geometry.dispose();
  }

  const activePlanes = state.sectionEnabled ? [clipPlane] : [];
  const phenolicMat = new THREE.MeshStandardMaterial({
    color: 0x17181d,
    roughness: 0.42,
    metalness: 0.28,
    clippingPlanes: activePlanes
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a84f,
    roughness: 0.28,
    metalness: 0.85,
    clippingPlanes: activePlanes
  });
  cobFilamentMat.clippingPlanes = activePlanes;
  bulbGlassMat.clippingPlanes = activePlanes;

  const ayMi = spec.formType === 'Moon_Sphere';
  const govdeMerkezY = ayMi ? spec.grooveFloorYMm + spec.ay.yC : spec.grooveFloorYMm + spec.heightMm * 0.5;
  let bulbCenterY;

  if (spec.duyKodu === 'USB') {
    // Dokunmatik USB LED modülü: üstteki çanağa oturan yassı disk
    const modulGeom = new THREE.CylinderGeometry(spec.duy.ampulR, spec.duy.ampulR, 8, 48);
    modulGeom.translate(0, 18.6, 0);
    hardwareRefGroup.add(new THREE.Mesh(modulGeom, phenolicMat));
    const ledGeom = new THREE.CylinderGeometry(spec.duy.ampulR - 4, spec.duy.ampulR - 4, 1.2, 48);
    ledGeom.translate(0, 23.2, 0);
    hardwareRefGroup.add(new THREE.Mesh(ledGeom, cobFilamentMat));
    bulbCenterY = Math.min(govdeMerkezY, 24 + spec.heightMm * 0.3);
  } else {
    const e27 = spec.duyKodu === 'E27';
    const socketR = e27 ? 20.0 : 13.9;
    const socketH = e27 ? 40 : 36;
    const socketGeom = new THREE.CylinderGeometry(socketR, socketR, socketH, 48);
    socketGeom.translate(0, spec.wiringCavityHeightMm + socketH * 0.5, 0);
    hardwareRefGroup.add(new THREE.Mesh(socketGeom, phenolicMat));

    const nutR = spec.duy.seatR - 0.5;
    const nutGeom = new THREE.CylinderGeometry(nutR, nutR, 4.4, 24);
    nutGeom.translate(0, 17.2, 0);
    hardwareRefGroup.add(new THREE.Mesh(nutGeom, phenolicMat));

    const socketTop = spec.wiringCavityHeightMm + socketH;
    const bulbBaseY = ayMi ? socketTop + 4 : Math.max(socketTop + 1, spec.grooveFloorYMm + spec.heightMm * 0.26);
    const screwR = e27 ? 13.2 : 7.0;
    const screwGeom = new THREE.CylinderGeometry(screwR, screwR - 0.4, 15, 32);
    screwGeom.translate(0, bulbBaseY, 0);
    hardwareRefGroup.add(new THREE.Mesh(screwGeom, brassMat));

    const camR = e27 ? spec.duy.ampulR : 16.5;
    const camBoy = e27 ? 1.12 : 1.62;
    bulbCenterY = bulbBaseY + 7.5 + camR * camBoy * 0.82;
    const glassGeom = new THREE.SphereGeometry(camR, 36, 28);
    glassGeom.scale(1, camBoy, 1);
    glassGeom.translate(0, bulbCenterY, 0);
    hardwareRefGroup.add(new THREE.Mesh(glassGeom, bulbGlassMat));
  }

  interiorPointLight.position.set(0, ayMi ? govdeMerkezY : bulbCenterY, 0);

  kabloKur(spec, phenolicMat);
}

// Kablo zemin grubunda durur: ölçü çizgileri son grubu (lambayı) ölçer, kablo
// derinliğe katılmasın
const kabloGrubu = new THREE.Group();
floorGroup.add(kabloGrubu);

/** Arkadaki tünelden çıkar, masada sağa kıvrılır; üstünde ara anahtar */
function kabloKur(spec, mat) {
  disposeGroupMeshes(kabloGrubu);
  const usb = spec.duyKodu === 'USB';
  const r = usb ? 1.8 : 2.9;
  const arka = spec.outerBoundingDepthMm * 0.5;
  const sag = spec.outerBoundingWidthMm * 0.5;
  const yol = new THREE.CatmullRomCurve3([
    [0, 8.2, 0], [0, 4.4, -14], [0, r + 0.4, -arka - 4], [16, r, -arka - 34], [sag * 0.9, r, -arka - 44],
    [sag + 46, r, -arka + 2], [sag + 96, r, -arka + 12], [sag + 190, r, -arka - 60], [sag + 420, r, -arka - 90]
  ].map((p) => new THREE.Vector3(...p)));
  const ekle = (geo) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = m.receiveShadow = true;
    kabloGrubu.add(m);
    return m;
  };
  ekle(new THREE.TubeGeometry(yol, 160, r, 14, false));
  if (!usb) {
    const t = 0.62, k = yol.getPointAt(t), y = yol.getTangentAt(t);
    const govde = ekle(new THREE.CapsuleGeometry(9, 34, 8, 24));
    govde.scale.set(1, 1, 0.78);
    govde.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(
      new THREE.Vector3(-y.z, 0, y.x).normalize(), new THREE.Vector3(y.x, 0, y.z).normalize(), new THREE.Vector3(0, 1, 0)));
    govde.position.set(k.x, 7.1, k.z);
    const tus = ekle(new THREE.CylinderGeometry(4.6, 4.6, 2, 32));
    tus.position.set(k.x, 14.6, k.z);
  }
}

/**
 * Updates the 256-bin azimuthal Beer-Lambert table caustic texture directly from the active luminanceGrid!
 */
function updateAzimuthalCausticTexture() {
  if (!state.luminanceGrid || !state.assembly) return;
  const { luminance, cols, rows } = state.luminanceGrid;
  const { spec } = state.assembly;
  const isPanel = spec.formType === 'Curved_Panel';
  const halfArc = spec.panelArcRad * 0.5;

  for (let b = 0; b < AZIMUTH_BINS; b++) {
    const theta = -Math.PI + ((b + 0.5) / AZIMUTH_BINS) * Math.PI * 2;
    let avgTrans = 0.0;

    if (isPanel) {
      if (Math.abs(theta) <= halfArc) {
        const u = (theta + halfArc) / spec.panelArcRad;
        const c = Math.min(cols - 1, Math.max(0, Math.floor(u * cols)));
        let sum = 0;
        for (let r = Math.floor(rows * 0.15); r < Math.floor(rows * 0.85); r += 2) {
          const lum = luminance[r * cols + c];
          sum += Math.exp(-2.6 * (1.0 - lum));
        }
        avgTrans = sum / Math.max(1, Math.floor(rows * 0.35));
      } else {
        // Behind open Curved_Panel, direct warm bulb wash spills onto studio floor!
        avgTrans = 0.72;
      }
    } else {
      const u = (theta + Math.PI) / (Math.PI * 2);
      const c = Math.min(cols - 1, Math.max(0, Math.floor(u * cols)));
      let sum = 0;
      let count = 0;
      for (let r = Math.floor(rows * 0.15); r < Math.floor(rows * 0.85); r += 2) {
        const lum = luminance[r * cols + c];
        sum += Math.exp(-2.8 * (1.0 - lum));
        count++;
      }
      avgTrans = (sum / Math.max(1, count)) * 1.25;
    }

    const byteVal = Math.max(8, Math.min(255, Math.round(avgTrans * 255)));
    azimuthData[b * 4] = byteVal;
    azimuthData[b * 4 + 1] = byteVal;
    azimuthData[b * 4 + 2] = byteVal;
    azimuthData[b * 4 + 3] = 255;
  }

  azimuthTransTex.needsUpdate = true;

  const footRef = spec.grooveOuterRefMm + spec.outerBaseLipMm;
  tableOpticsUniforms.uFootRef.value = footRef;
  tableOpticsUniforms.uFormCode.value =
    spec.formType === 'Curved_Panel' ? 1 : spec.formType === 'Hexagon' ? 2 : 0;
}

// ============================================================================
// CORE REBUILD PIPELINE
// ============================================================================
let lithoDisplayMesh = null;
let lithoEdgesMesh = null;
let baseDisplayMesh = null;
let baseEdgesMesh = null;

function disposeGroupMeshes(group) {
  while (group.children.length > 0) {
    const obj = group.children.pop();
    if (obj.geometry) obj.geometry.dispose();
  }
}

function applyRenderAndAssemblyModes() {
  if (!state.assembly || !lithoDisplayMesh || !baseDisplayMesh) return;

  const { spec } = state.assembly;
  const activePlanes = state.sectionEnabled ? [clipPlane] : [];

  [
    lithoOpticalMaterial,
    baseCadMaterial,
    cadShadedLithoMat,
    xrayLithoMat,
    xrayBaseMat,
    wireLithoMat,
    wireBaseMat,
    edgeLineMat,
    baseEdgeLineMat,
    cobFilamentMat,
    bulbGlassMat
  ].forEach((m) => {
    m.clippingPlanes = activePlanes;
    m.needsUpdate = true;
  });

  // Kenar çizgileri yalnız teknik görünümde gerekir (taban ağında ~0,2 sn)
  if (state.renderMode !== 'optical' && state.renderMode !== 'wireframe' && !baseEdgesMesh) {
    baseEdgesMesh = new THREE.LineSegments(new THREE.EdgesGeometry(state.assembly.baseGeom, 25), baseEdgeLineMat);
    baseMeshGroup.add(baseEdgesMesh);
  }
  if (state.renderMode === 'optical') {
    lithoDisplayMesh.material = lithoOpticalMaterial;
    baseDisplayMesh.material = baseCadMaterial;
    if (lithoEdgesMesh) lithoEdgesMesh.visible = false;
    if (baseEdgesMesh) baseEdgesMesh.visible = false; // Pure photorealistic bevel speculars on base!
    cadGrid.visible = state.showGrid;
    tableOpticsMesh.visible = true;
  } else if (state.renderMode === 'cad_edges') {
    lithoDisplayMesh.material = cadShadedLithoMat;
    baseDisplayMesh.material = baseCadMaterial;
    if (!lithoEdgesMesh && state.assembly) {
      const lithoEdgesGeom = new THREE.EdgesGeometry(state.assembly.lithophaneGeom, 36);
      lithoEdgesMesh = new THREE.LineSegments(lithoEdgesGeom, edgeLineMat);
      lithoMeshGroup.add(lithoEdgesMesh);
    }
    if (lithoEdgesMesh) lithoEdgesMesh.visible = true;
    if (baseEdgesMesh) baseEdgesMesh.visible = true;
    cadGrid.visible = true;
    tableOpticsMesh.visible = true;
  } else if (state.renderMode === 'xray') {
    lithoDisplayMesh.material = xrayLithoMat;
    baseDisplayMesh.material = xrayBaseMat;
    if (lithoEdgesMesh) lithoEdgesMesh.visible = false;
    if (baseEdgesMesh) baseEdgesMesh.visible = true;
    cadGrid.visible = true;
    tableOpticsMesh.visible = false;
  } else {
    lithoDisplayMesh.material = wireLithoMat;
    baseDisplayMesh.material = wireBaseMat;
    if (lithoEdgesMesh) lithoEdgesMesh.visible = false;
    if (baseEdgesMesh) baseEdgesMesh.visible = false;
    cadGrid.visible = true;
    tableOpticsMesh.visible = false;
  }

  const seatY = spec.grooveFloorYMm;
  kabloGrubu.visible = state.assemblyMode === 'assembled' || state.assemblyMode === 'exploded';
  if (state.assemblyMode === 'assembled') {
    lithoMeshGroup.visible = true;
    baseMeshGroup.visible = true;
    hardwareRefGroup.visible = true;
    lithoMeshGroup.position.y = seatY;
    tableOpticsUniforms.uLiftY.value = 0.0;
  } else if (state.assemblyMode === 'exploded') {
    lithoMeshGroup.visible = true;
    baseMeshGroup.visible = true;
    hardwareRefGroup.visible = true;
    lithoMeshGroup.position.y = seatY + 42;
    tableOpticsUniforms.uLiftY.value = 8.0;
  } else if (state.assemblyMode === 'litho_only') {
    lithoMeshGroup.visible = true;
    baseMeshGroup.visible = false;
    hardwareRefGroup.visible = false;
    lithoMeshGroup.position.y = 0;
    tableOpticsUniforms.uLiftY.value = 0.0;
  } else if (state.assemblyMode === 'base_only') {
    lithoMeshGroup.visible = false;
    baseMeshGroup.visible = true;
    hardwareRefGroup.visible = false;
    tableOpticsUniforms.uLiftY.value = 0.0;
  }

  updateBacklightSimulation();
}

const BEYAZ = new THREE.Color(0xffffff);
const GUNDUZ_FON = new THREE.Color(0x23252c);
const GECE_FON = new THREE.Color(0x07080b);

function updateBacklightSimulation() {
  // L: 0 gündüz (ışık kapalı, oda aydınlık), 1 gece (ışık açık, oda karanlık)
  const L = state.isikSeviye;
  const pct = (state.params.Ic_Isik_Test_Slider / 100) * L;
  const col = KELVIN_COLORS[state.kelvin] || KELVIN_COLORS[2700];
  const isOptical = state.renderMode === 'optical';

  lithoOpticalUniforms.uBacklight.value = isOptical ? pct : 0.0;
  lithoOpticalUniforms.uLedColor.value.copy(col);
  lithoOpticalUniforms.uMinThick.value = state.params.Min_Cidar_mm;
  lithoOpticalUniforms.uMaxThick.value = state.params.Maks_Cidar_mm;
  if (state.assembly) {
    lithoOpticalUniforms.uMidY.value = state.assembly.spec.heightMm * 0.46;
  }

  tableOpticsUniforms.uBacklight.value = isOptical ? pct : 0.0;
  tableOpticsUniforms.uLedColor.value.copy(col);

  // Studio Lighting & Shadow Rig Presets
  // Note: SpotLight in Three.js r170 uses physical candela intensity (~80,000 - 240,000 cd at distance 350mm
  // unless decay=0! Setting decay=0 gives exact predictable linear studio lighting intensity 1.0..3.5!)
  keySpotLight.decay = 0;
  interiorPointLight.decay = 0;

  if (state.studioPreset === 'dramatic_raking') {
    // Low grazing architectural side-light: bold rounded silhouette shadow across right tabletop!
    keySpotLight.position.set(-240, 255, 155);
    keySpotLight.target.position.set(35, 55, -25);
    keySpotLight.angle = 0.92;
    keySpotLight.penumbra = 0.85;
    keySpotLight.shadow.radius = 3.2;
    keySpotLight.intensity = isOptical ? 4.2 - pct * 0.55 : 4.5;
    hemiLight.intensity = isOptical ? 0.08 : 0.35;
    rimDirLight.intensity = 0.24;
  } else if (state.studioPreset === 'night_ambient') {
    // Cozy dark nightstand mood: soft moonlit shadow + rich warm 2700K golden lamp pool & bloom
    keySpotLight.position.set(-205, 285, 195);
    keySpotLight.target.position.set(25, 55, -20);
    keySpotLight.angle = 0.92;
    keySpotLight.penumbra = 0.92;
    keySpotLight.shadow.radius = 5.0;
    keySpotLight.intensity = isOptical ? Math.max(1.35, 2.6 - pct * 1.05) : 3.5;
    hemiLight.intensity = isOptical ? 0.06 : 0.35;
    rimDirLight.intensity = 0.16;
  } else {
    // Default: Wide Studio Softbox casting complete, soft-edged rounded lamp shadow across right tabletop!
    keySpotLight.position.set(-215, 288, 185);
    keySpotLight.target.position.set(30, 58, -22);
    keySpotLight.angle = 0.90;
    keySpotLight.penumbra = 0.88;
    keySpotLight.shadow.radius = 4.4;
    keySpotLight.intensity = isOptical ? 3.75 - pct * 0.45 : 4.1;
    hemiLight.intensity = isOptical ? 0.09 : 0.38;
    rimDirLight.intensity = 0.22;
  }
  keySpotLight.target.updateMatrixWorld();

  // Gündüz ↔ gece: oda ışığı kısılır, fon kararır (yalnız gerçekçi görünümde)
  if (isOptical) {
    keySpotLight.intensity *= 0.9 * (1 - 0.84 * L);
    hemiLight.intensity = THREE.MathUtils.lerp(0.3, hemiLight.intensity * 0.5, L);
    rimDirLight.intensity = THREE.MathUtils.lerp(0.32, rimDirLight.intensity * 0.5, L);
    // Ortam ışığı (sahne geneli): gece odada yalnız lamba aydınlatır
    scene.environmentIntensity = THREE.MathUtils.lerp(0.42, 0.085, L);
    scene.background.copy(GUNDUZ_FON).lerp(GECE_FON, L);
    scene.fog.color.copy(scene.background);
  } else {
    scene.environmentIntensity = 1;
  }

  lithoOpticalMaterial.envMapIntensity = isOptical ? Math.max(0.05, 0.6 - pct * 0.66) : 0.82;
  interiorPointLight.color.copy(col);
  interiorPointLight.intensity = isOptical ? pct * 1.7 : 0.15;
  govdeIsigi.color.copy(col);
  govdeIsigi.position.y = state.assembly ? state.assembly.spec.assembledTotalHeightMm * 0.55 : 95;
  govdeIsigi.intensity = isOptical ? pct * 300 : 0;
  cobFilamentMat.emissive.copy(col);
  cobFilamentMat.emissiveIntensity = isOptical ? 0.4 + pct * 5.2 : 0.25;
  bulbGlassMat.emissive.copy(col).lerp(BEYAZ, 0.45);
  bulbGlassMat.emissiveIntensity = isOptical ? pct * 2.6 : 0;

  bloomPass.strength = isOptical ? 0.08 + pct * 0.22 : 0.04;
  renderer.toneMappingExposure = isOptical ? 1.04 : 1.08;
}

function rebuildLuminanceFromSource() {
  if (!state.sourceCanvas) return;

  const form = state.params.Form_Tipi;
  const span = state.params.Capi_veya_En_mm;
  const spec = computeAssemblySpec(state.params);
  const ayMi = form === 'Moon_Sphere';

  // Fotoğrafın yayıldığı yüzeyin fiziksel ölçüleri (mm)
  const fotoYukMm = ayMi
    ? spec.ay.Rc * (spec.ay.phiMax - spec.ay.phiMin)
    : spec.heightMm - spec.bottomRimHeightMm - spec.topRimHeightMm;
  const cevreMm = form === 'Curved_Panel'
    ? spec.outerRimRefMm * spec.panelArcRad
    : form === 'Hexagon'
      ? 3 * span
      : ayMi
        ? Math.PI * 2 * spec.ay.Rc
        : Math.PI * span;
  const h = ayMi ? fotoYukMm : state.params.Yukseklik_mm;
  const circumferenceOrArcMm = form === 'Curved_Panel' ? span * 1.18 : ayMi ? cevreMm : Math.PI * span;
  const targetAspect = Math.max(0.5, Math.min(3.8, circumferenceOrArcMm / h));

  const { sutun: cols, satir: rows } = agYogunlugu(state.meshQuality);

  // Alt yazı bandı: kürede bant alt enlemlerde, çevre orada daha kısa
  let yaziBandi = null;
  if (state.altYazi.trim() || state.altTarih.trim()) {
    const bantCevre = ayMi ? cevreMm * Math.cos(spec.ay.phiMin * 0.75) : cevreMm;
    const enFazlaGenMm = form === 'Curved_Panel'
      ? cevreMm * 0.85
      : form === 'Hexagon'
        ? span * 0.45 // tek yüze sığsın (kenar = çap / 2)
        : Math.min(bantCevre * 0.3, span * 0.95);
    yaziBandi = {
      satir1: state.altYazi,
      satir2: state.altTarih,
      mmSutun: bantCevre / cols,
      mmSatir: fotoYukMm / rows,
      enFazlaGenMm,
      merkezU: 0.5,
      // 2B yerleşim: silindir ve kürede yazı ön yarıda (fotoğraf penceresinin içinde) kayar
      sinirGenMm: form === 'Cylinder' || ayMi ? bantCevre * 0.48 : enFazlaGenMm,
      kaymaMm: yerAlani('Yazi_X', 0),
      olcek: yerAlani('Yazi_Olcek', 100) / 100
    };
  }

  // Ay yüzeyi dokusu küreyi kesintisiz sarar
  const ayDokusu = state.presetId === 'ay_yuzeyi' && !state.yuklenenFoto;
  const wrapMode = ayDokusu ? 'full_360' : state.wrapMode;
  // 2B yerleşim: fotoğrafın yakınlaştırması ve kaydırması (mm). Ay dokusu sabit.
  const kirp = ayDokusu ? null : {
    zoom: yerAlani('Foto_Olcek', 100) / 100,
    xMm: yerAlani('Foto_X', 0),
    yMm: yerAlani('Foto_Y', 0),
    mmSutun: cevreMm / cols,
    mmSatir: fotoYukMm / rows
  };

  const previewCanvas = document.getElementById('luminance-preview-canvas');
  state.luminanceGrid = buildLuminanceGrid(state.sourceCanvas, {
    cols,
    rows,
    contrast: state.imageContrast,
    sharpenAmount: state.smoothPasses === 0 ? 0.82 : state.smoothPasses === 1 ? 0.56 : 0.28,
    smoothingPasses: state.smoothPasses,
    invert: state.invertImage,
    wrapHorizontal: form !== 'Curved_Panel',
    wrapMode,
    targetAspect,
    previewCanvas,
    yaziBandi,
    kirp
  });
  yerEsitle(state.luminanceGrid.yer);
  state.yer2b = yerlesimHesapla(state.luminanceGrid, cevreMm / cols, fotoYukMm / rows);

  document.getElementById('active-photo-stats').textContent =
    `Ağ: ${cols}×${rows} · USM + ≤52° DFM Eğim Korumalı`;
}

// ---------------------------------------------------------------- 2B YERLEŞİM
// Gizli alanlar (Foto_X/Y mm, Foto_Olcek %, Yazi_X mm, Yazi_Olcek %) ortak 2B
// düzenleyicinin yazdığı yerlerdir. Varsayılan (0, 0, 100, 0, 100) eski görünüm.
function yerAlani(id, yedek) {
  const e = document.getElementById(id);
  const v = e ? parseFloat(e.value) : NaN;
  return Number.isFinite(v) ? v : yedek;
}
/** Alanlar sınırlanmış (etkin) değerle eşitlenir; olay tetiklenmez */
function yerEsitle(yer) {
  if (!yer) return;
  const yaz = (id, v, tol) => {
    const e = document.getElementById(id);
    if (e && Math.abs(yerAlani(id, v) - v) > tol) e.value = String(v);
  };
  if (yer.foto) {
    yaz('Foto_X', +yer.foto.xMm.toFixed(1), 0.051);
    yaz('Foto_Y', +yer.foto.yMm.toFixed(1), 0.051);
    yaz('Foto_Olcek', Math.round(yer.foto.zoom * 100), 0.51);
  }
  if (yer.bant) {
    yaz('Yazi_X', +yer.bant.kaymaMm.toFixed(1), 0.051);
    yaz('Yazi_Olcek', Math.round(yer.bant.olcek * 100), 0.51);
  }
}
/**
 * Düzenleyicinin yüzü: lamba yüzeyinin önden açınımı (mm, ön orta 0, y yukarı).
 * Yüz = fotoğraf penceresi + altındaki yazı bandı; fotoğraf kutusu pencereden büyük olabilir.
 */
function yerlesimHesapla(g, mmSutun, mmSatir) {
  const y = g && g.yer;
  if (!y) return null;
  const H = g.rows * mmSatir;
  const f = y.foto;
  const W = f ? f.wMm : g.cols * mmSutun;
  const pcx = f ? (f.dx + f.dw / 2 - g.cols / 2) * mmSutun : 0;
  const pH = (f ? f.hMm : y.pRows * mmSatir);
  const ogeler = {};
  if (f) ogeler.foto = { kutu: { cx: pcx + f.xMm, cy: H / 2 - pH / 2 + f.yMm, w: f.imgW, h: f.imgH } };
  if (y.bant && g.bantSatir > 0) {
    const b = y.bant;
    const bantUst = -H / 2 + g.bantSatir * mmSatir;
    ogeler.yazi = { kutu: { cx: b.kaymaMm, cy: bantUst - b.ustMm - b.metinH / 2, w: b.metinW, h: b.metinH } };
  }
  let w = W, h = H;
  for (const o of Object.values(ogeler)) {
    w = Math.max(w, 2 * (Math.abs(o.kutu.cx) + o.kutu.w / 2));
    h = Math.max(h, 2 * (Math.abs(o.kutu.cy) + o.kutu.h / 2));
  }
  const kontur = [[pcx - W / 2, -H / 2], [pcx + W / 2, -H / 2], [pcx + W / 2, H / 2], [pcx - W / 2, H / 2]];
  return { w, h, kontur, guvenli: { w: W, h: H }, ogeler };
}
function kirpmaSifirla() {
  for (const [id, v] of [['Foto_X', 0], ['Foto_Y', 0], ['Foto_Olcek', 100]]) {
    const e = document.getElementById(id);
    if (e) e.value = String(v);
  }
}
['Foto_X', 'Foto_Y', 'Foto_Olcek', 'Yazi_X', 'Yazi_Olcek'].forEach((id) => {
  const e = document.getElementById(id);
  // Yalnız bırakınca kurulur (sürüklerken her adımda ağır yeniden kurma olmasın)
  if (e) e.addEventListener('change', async () => {
    await yaziFontuHazir();
    scheduleCadRebuild(true);
  });
});

function rebuildFullCadAssembly() {
  const t0 = performance.now();

  if (!state.luminanceGrid) {
    rebuildLuminanceFromSource();
  }

  disposeGroupMeshes(lithoMeshGroup);
  disposeGroupMeshes(baseMeshGroup);
  lithoEdgesMesh = null;
  baseEdgesMesh = null;
  if (state.assembly) {
    state.assembly.lithophaneGeom.dispose();
    state.assembly.baseGeom.dispose();
  }

  const assembly = buildLithophaneLampAssembly(state.params, state.luminanceGrid, state.meshQuality);
  state.assembly = assembly;

  lithoDisplayMesh = new THREE.Mesh(assembly.lithophaneGeom, lithoOpticalMaterial);
  lithoDisplayMesh.castShadow = true;
  lithoDisplayMesh.receiveShadow = true;
  lithoMeshGroup.add(lithoDisplayMesh);

  const creasedBase = createCreasedDisplayGeometry(assembly.baseGeom, 32);
  baseDisplayMesh = new THREE.Mesh(creasedBase, baseCadMaterial);
  baseDisplayMesh.castShadow = true;
  baseDisplayMesh.receiveShadow = true;
  baseMeshGroup.add(baseDisplayMesh);

  rebuildHardwareReference(assembly.spec);
  updateAzimuthalCausticTexture();
  applyRenderAndAssemblyModes();

  state.bomData = computeCanliMetrajTablosu(assembly, state.params, state.materialKey);
  state.latestSvgMarkup = generateImalatAntetiSVG(assembly, state.params, state.bomData, state.imageName);

  const elapsedMs = Math.round(performance.now() - t0);
  updateTelemetryAndDOM(elapsedMs);
  state.sonKurmaMs = elapsedMs;
  state.kurmaSayaci = (state.kurmaSayaci || 0) + 1;
}

/** Denetim / test için salt-okunur özet (atölye ve otomatik testler) */
function parcaKutusu(geom) {
  geom.computeBoundingBox();
  const b = geom.boundingBox;
  return { x: b.max.x - b.min.x, y: b.max.y - b.min.y, z: b.max.z - b.min.z };
}
window.__ADJY_LITOFAN = {
  durum() {
    const a = state.assembly;
    if (!a) return null;
    const t = a.lithophaneGeom.attributes.aThickness.array;
    let tMin = Infinity, tMax = 0;
    for (let i = 0; i < t.length; i++) {
      if (t[i] < tMin) tMin = t[i];
      if (t[i] > tMax) tMax = t[i];
    }
    const g = state.luminanceGrid;
    return {
      form: a.spec.formType,
      duy: a.spec.duyKodu,
      sungu: a.spec.sungu,
      cap: a.spec.spanMm,
      yukseklik: a.spec.heightMm,
      denetim: a.denetim,
      kenar: { govde: a.lithoManifold, taban: a.baseManifold },
      kutu: { govde: parcaKutusu(a.lithophaneGeom), taban: parcaKutusu(a.baseGeom) },
      kalinlik: { min: tMin, max: tMax, cidarMin: a.spec.minWallMm, cidarMax: a.spec.maxWallMm },
      bantSatir: g ? g.bantSatir : 0,
      yer: g ? g.yer : null,
      kurmaMs: state.sonKurmaMs,
      sayac: state.kurmaSayaci,
      isikSeviye: state.isikSeviye
    };
  },
  // 2B yerleşim düzenleyicisinin yüzü ve öğeleri (bkz. adjy.js yerlesim2b)
  yerlesim() {
    return state.yer2b || null;
  },
  // Parçalar (yalnız okuma; montaj denetimi için)
  parcalar() {
    const a = state.assembly;
    return a ? { govde: a.lithophaneGeom, taban: a.baseGeom, spec: a.spec } : null;
  },
  // Her iki parçanın tam manifold-3d denetimi (yavaş; test ve atölye için)
  tamDenetim() {
    const a = state.assembly;
    if (!a) return null;
    return { govde: tamDenetim(a.lithophaneGeom), taban: tamDenetim(a.baseGeom) };
  }
};

function updateTelemetryAndDOM(elapsedMs) {
  const { spec, lithoManifold, baseManifold } = state.assembly;
  const { rows, totals } = state.bomData;

  document.getElementById('build-ms-tag').textContent = `${elapsedMs} ms · ≤52° DFM`;

  const manifoldBadge = document.getElementById('manifold-badge');
  const { denetim } = state.assembly;
  const gb = denetim.govdeBant;
  const allManifold = lithoManifold.isWatertight && baseManifold.isWatertight &&
    denetim.taban.kapali && denetim.taban.kabuk === 1 && (!gb || (gb.kapali && gb.kabuk === 1));
  manifoldBadge.textContent = allManifold
    ? 'DFM & 2-MANIFOLD ONAYLI (0 AÇIK KENAR)'
    : `KONTROL: ${lithoManifold.boundaryEdges + baseManifold.boundaryEdges} KENAR`;
  manifoldBadge.className = `manifold-badge ${allManifold ? 'ok' : 'warn'}`;

  document.getElementById('hud-wall-range').textContent =
    `${spec.minWallMm.toFixed(2)} – ${spec.maxWallMm.toFixed(2)} mm`;
  document.getElementById('hud-groove-spec').textContent =
    `${spec.grooveTotalWidthMm.toFixed(2)} mm (±${spec.clearanceMm.toFixed(2)})`;
  document.getElementById('hud-filament-time').textContent =
    `${totals.totalFilamentG.toFixed(0)} g · ${formatHoursTr(totals.totalPrintHours)}`;
  document.getElementById('hud-total-cost').textContent =
    `${totals.totalCostTl.toFixed(2)} TL`;

  document.getElementById('hud-bbox').textContent =
    `${spec.outerBoundingWidthMm.toFixed(1)} × ${spec.outerBoundingDepthMm.toFixed(1)} × ${spec.assembledTotalHeightMm.toFixed(1)} mm`;
  document.getElementById('hud-e14-cord').textContent =
    `Ø${spec.e14BoreDiameterMm.toFixed(1)} Duy + Buat ${spec.wiringCavityHeightMm.toFixed(1)}mm / Kablo (-Z)`;
  document.getElementById('hud-triangles').textContent =
    `${totals.totalTriangles.toLocaleString('tr-TR')} üçgen`;

  document.getElementById('antet-svg-stage').innerHTML = state.latestSvgMarkup;

  const modal = document.getElementById('antet-modal');
  if (!modal.classList.contains('hidden')) {
    document.getElementById('antet-modal-body').innerHTML = state.latestSvgMarkup;
  }

  const tbody = document.getElementById('bom-tbody');
  tbody.innerHTML = rows
    .map(
      (r) => `
      <tr>
        <td class="bom-code">${r.kod}</td>
        <td>
          <strong>${r.parcaAdi}</strong>
          <span class="bom-part-sub">${r.malzeme}</span>
        </td>
        <td>${r.olcuMm}</td>
        <td class="num">${r.hacimCm3 > 0 ? r.hacimCm3.toFixed(1) + ' cm³' : '—'}</td>
        <td class="num">${r.kutleG.toFixed(1)} g</td>
        <td class="num">${formatHoursTr(r.sureSaat)}</td>
        <td class="num">${r.maliyetTl.toFixed(2)} TL</td>
      </tr>`
    )
    .join('');

  const tfoot = document.getElementById('bom-tfoot');
  tfoot.innerHTML = `
    <tr>
      <td colspan="3">TOPLAM SET METRAJI (HD LİTOFAN + SNAP-FIT E14 TABAN + DONANIM)</td>
      <td class="num">${totals.totalVolCm3.toFixed(1)} cm³</td>
      <td class="num">${totals.totalMassG.toFixed(1)} g</td>
      <td class="num">${formatHoursTr(totals.totalPrintHours)}</td>
      <td class="num" style="color:#E04F33;">${totals.totalCostTl.toFixed(2)} TL</td>
    </tr>`;
}

// ============================================================================
// HIGH-RESOLUTION (2560x1600) PHOTOREALISTIC STUDIO RENDER CAPTURE
// ============================================================================
function capturePhotorealisticStudioRender() {
  const renderW = 2560;
  const renderH = 1600;

  const prevGrid = cadGrid.visible;
  const prevMode = state.renderMode;
  if (prevMode !== 'optical') {
    state.renderMode = 'optical';
    document.getElementById('sel-render-mode').value = 'optical';
    applyRenderAndAssemblyModes();
  }
  cadGrid.visible = false;

  // Resize offscreen/canvas temporarily to 2560x1600 (16:10 cinema studio frame)
  const prevPixelRatio = renderer.getPixelRatio();
  renderer.setPixelRatio(1);
  renderer.setSize(renderW, renderH, false);
  composer.setSize(renderW, renderH);
  bloomPass.resolution.set(renderW, renderH);

  const aspect = renderW / renderH;
  perspCamera.aspect = aspect;
  perspCamera.updateProjectionMatrix();
  const frustumHalfH = 135;
  orthoCamera.left = -frustumHalfH * aspect;
  orthoCamera.right = frustumHalfH * aspect;
  orthoCamera.top = frustumHalfH;
  orthoCamera.bottom = -frustumHalfH;
  orthoCamera.updateProjectionMatrix();

  composer.render();

  // Composite subtle optical studio vignette + discreet bottom-right Leica technical spec stamp onto output canvas
  const outCanvas = document.createElement('canvas');
  outCanvas.width = renderW;
  outCanvas.height = renderH;
  const octx = outCanvas.getContext('2d');
  octx.drawImage(canvas, 0, 0, renderW, renderH);

  const vig = octx.createRadialGradient(
    renderW * 0.5, renderH * 0.48, renderW * 0.28,
    renderW * 0.5, renderH * 0.5, renderW * 0.68
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(4,5,8,0.42)');
  octx.fillStyle = vig;
  octx.fillRect(0, 0, renderW, renderH);

  // Discreet architectural studio caption bar at bottom right
  octx.font = '600 18px "JetBrains Mono", monospace';
  octx.fillStyle = 'rgba(236, 232, 225, 0.52)';
  octx.textAlign = 'right';
  const specTxt = `3B LİTOFAN STÜDYO RENDER · ${state.params.Form_Tipi.toUpperCase()} ${state.params.Capi_veya_En_mm}×${state.params.Yukseklik_mm}mm · CİDAR ${state.params.Min_Cidar_mm.toFixed(2)}–${state.params.Maks_Cidar_mm.toFixed(2)}mm · ${state.kelvin}K LED`;
  octx.fillText(specTxt, renderW - 42, renderH - 34);

  const dataUrl = outCanvas.toDataURL('image/png');
  document.getElementById('render-shot-img').src = dataUrl;
  document.getElementById('render-modal').classList.remove('hidden');

  outCanvas.toBlob((blob) => {
    if (blob) {
      state.latestRenderBlob = blob;
      triggerDownloadBlob(blob, `Litofan_Gercekci_Studyo_Render_${state.params.Form_Tipi}.png`);
    }
  }, 'image/png');

  // Restore interactive viewport dimensions immediately
  cadGrid.visible = prevGrid;
  renderer.setPixelRatio(prevPixelRatio);
  handleResize();
  composer.render();
}

// ============================================================================
// UI EVENT WIRING
// ============================================================================
let rebuildTimer = null;
function scheduleCadRebuild(rebuildImage = false) {
  clearTimeout(rebuildTimer);
  rebuildTimer = setTimeout(() => {
    // İlk kurulum (manifold + yazı tipi) bitmeden kurma; açılış zaten güncel durumla kurar
    if (!state.acildi) return;
    if (rebuildImage) rebuildLuminanceFromSource();
    rebuildFullCadAssembly();
  }, 40);
}

function bindSyncedSlider(paramName, minVal, maxVal, rebuildImg = false, customHandler = null) {
  const rng = document.getElementById(paramName);
  const num = document.getElementById(`${paramName}_num`);
  if (!rng || !num) return;

  const applyVal = (raw) => {
    let val = parseFloat(raw);
    if (Number.isNaN(val)) return;
    // Alt sınır biçim/duy ile değişebilir (rng.min güncellenir)
    val = Math.max(Math.max(minVal, parseFloat(rng.min) || minVal), Math.min(maxVal, val));

    if (paramName === 'Min_Cidar_mm' && val > state.params.Maks_Cidar_mm - 0.25) {
      val = Math.max(minVal, +(state.params.Maks_Cidar_mm - 0.25).toFixed(2));
    }
    if (paramName === 'Maks_Cidar_mm' && val < state.params.Min_Cidar_mm + 0.25) {
      val = Math.min(maxVal, +(state.params.Min_Cidar_mm + 0.25).toFixed(2));
    }

    state.params[paramName] = val;
    rng.value = val;
    num.value = paramName.includes('Cidar') || paramName.includes('Tolerans') ? val.toFixed(2) : val;

    if (customHandler) {
      customHandler(val);
    } else {
      scheduleCadRebuild(rebuildImg);
    }
  };

  rng.addEventListener('input', (e) => applyVal(e.target.value));
  num.addEventListener('change', (e) => applyVal(e.target.value));
}

bindSyncedSlider('Capi_veya_En_mm', 80, 200, true);
bindSyncedSlider('Yukseklik_mm', 100, 220, true);
bindSyncedSlider('Min_Cidar_mm', 0.40, 1.80, false);
bindSyncedSlider('Maks_Cidar_mm', 1.80, 4.80, false);
bindSyncedSlider('Cerceve_Kalinlik_mm', 1.6, 6.0, false);
bindSyncedSlider('Taban_Gecme_Toleransi_mm', 0.05, 0.50, false);
bindSyncedSlider('Ic_Isik_Test_Slider', 0, 100, false, () => {
  updateBacklightSimulation();
});

/** Biçim + duy en küçük çapı belirler; ay kürede yükseklik çaptan gelir */
function olcuSinirlari() {
  const enAz = enKucukCap(state.params);
  const rng = document.getElementById('Capi_veya_En_mm');
  const num = document.getElementById('Capi_veya_En_mm_num');
  rng.min = String(enAz);
  num.min = String(enAz);
  const ipucu = rng.parentElement.querySelector('.range-hints span');
  if (ipucu) ipucu.textContent = `${enAz} mm`;
  if (state.params.Capi_veya_En_mm < enAz) {
    state.params.Capi_veya_En_mm = enAz;
    rng.value = enAz;
    num.value = enAz;
  }
  document.body.classList.toggle('bicim-ay', state.params.Form_Tipi === 'Moon_Sphere');
}

document.querySelectorAll('.seg-btn[data-form]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.seg-btn[data-form]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const form = btn.dataset.form;
    state.params.Form_Tipi = form;
    document.getElementById('Form_Tipi').value = form;
    olcuSinirlari();
    scheduleCadRebuild(true);
  });
});

document.getElementById('Duy_Tipi').addEventListener('change', (e) => {
  state.params.Duy_Tipi = e.target.value;
  olcuSinirlari();
  scheduleCadRebuild(true);
});

// Alt yazı: yazı tipi yüklenmeden bant çizilmez (harfler yanlış yazı tipiyle kabarmasın)
const YAZI_FONTU = '700 64px "Space Grotesk"';
let fontSozu = null;
function yaziFontuHazir() {
  if (!fontSozu) {
    const yukle = document.fonts && document.fonts.load
      ? document.fonts.load(YAZI_FONTU, 'İĞÜŞÖÇ0123').catch(() => [])
      : Promise.resolve([]);
    fontSozu = Promise.race([yukle, new Promise((r) => setTimeout(r, 3000))]);
  }
  return fontSozu;
}

['Alt_Yazi', 'Alt_Tarih'].forEach((id) => {
  const el = document.getElementById(id);
  el.addEventListener('input', async () => {
    state.altYazi = document.getElementById('Alt_Yazi').value;
    state.altTarih = document.getElementById('Alt_Tarih').value;
    await yaziFontuHazir();
    scheduleCadRebuild(true);
  });
});

// Gündüz / gece: arkadan ışık açılır-kapanır, oda ışığı yumuşak geçer
const geceDugme = document.getElementById('btn-gece-gunduz');
function geceDugmesiYaz() {
  geceDugme.setAttribute('aria-pressed', state.isikAcik ? 'true' : 'false');
  geceDugme.querySelector('.gece-yazi').textContent = state.isikAcik ? 'Işık açık' : 'Işık kapalı';
}
geceDugme.addEventListener('click', () => {
  state.isikAcik = !state.isikAcik;
  geceDugmesiYaz();
});

document.querySelectorAll('.k-pill[data-kelvin]').forEach((pill) => {
  pill.addEventListener('click', () => {
    document.querySelectorAll('.k-pill[data-kelvin]').forEach((p) => p.classList.remove('active'));
    pill.classList.add('active');
    state.kelvin = Number(pill.dataset.kelvin);
    updateBacklightSimulation();
  });
});

const fileInput = document.getElementById('Fotograf_Yukle');
const dropzone = document.getElementById('photo-dropzone');

async function handleUploadedPhotoFile(file) {
  if (!file) return;
  try {
    const res = await loadImageFileToCanvas(file, 1600);
    state.sourceCanvas = res.canvas;
    state.imageName = res.name;
    state.yuklenenFoto = true;
    document.getElementById('active-photo-name').textContent = res.name;
    scheduleCadRebuild(true);
  } catch (err) {
    alert(err.message);
  }
}

fileInput.addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  // Yeni fotoğraf ortadan başlar; sipariş geri yüklenirken (köprü) kayıtlı kırpma korunur
  if (file && !fileInput.__adjyYukleniyor) kirpmaSifirla();
  if (file) handleUploadedPhotoFile(file);
});

['dragenter', 'dragover'].forEach((evName) => {
  dropzone.addEventListener(evName, (e) => {
    e.preventDefault();
    dropzone.classList.add('dragover');
  });
});
['dragleave', 'drop'].forEach((evName) => {
  dropzone.addEventListener(evName, (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
  });
});
dropzone.addEventListener('drop', (e) => {
  const file = e.dataTransfer?.files?.[0];
  if (file) kirpmaSifirla();
  if (file) handleUploadedPhotoFile(file);
});

document.getElementById('preset-specimen-select').addEventListener('change', async (e) => {
  const presetId = e.target.value;
  const opt = e.target.selectedOptions[0];
  const res = await loadPresetPhotoCanvas(presetId, 1440);
  state.sourceCanvas = res.canvas;
  state.presetId = presetId;
  state.yuklenenFoto = false;
  state.imageName = opt ? opt.textContent : res.name;
  document.getElementById('active-photo-name').textContent = state.imageName;
  scheduleCadRebuild(true);
});

document.getElementById('sel-wrap-mode').addEventListener('change', (e) => {
  state.wrapMode = e.target.value;
  scheduleCadRebuild(true);
});

document.getElementById('chk-invert-image').addEventListener('change', (e) => {
  state.invertImage = e.target.checked;
  scheduleCadRebuild(true);
});

document.getElementById('inp-image-contrast').addEventListener('change', (e) => {
  state.imageContrast = Math.max(0.5, Math.min(2.0, parseFloat(e.target.value) || 1.12));
  scheduleCadRebuild(true);
});

document.getElementById('sel-smooth-pass').addEventListener('change', (e) => {
  state.smoothPasses = Number(e.target.value);
  scheduleCadRebuild(true);
});

document.getElementById('sel-material').addEventListener('change', (e) => {
  state.materialKey = e.target.value;
  if (state.assembly) {
    state.bomData = computeCanliMetrajTablosu(state.assembly, state.params, state.materialKey);
    state.latestSvgMarkup = generateImalatAntetiSVG(state.assembly, state.params, state.bomData, state.imageName);
    updateTelemetryAndDOM(1);
  }
});

document.getElementById('sel-mesh-quality').addEventListener('change', (e) => {
  state.meshQuality = e.target.value;
  scheduleCadRebuild(true);
});

document.getElementById('sel-render-mode').addEventListener('change', (e) => {
  state.renderMode = e.target.value;
  applyRenderAndAssemblyModes();
});

document.getElementById('sel-studio-lighting').addEventListener('change', (e) => {
  state.studioPreset = e.target.value;
  updateBacklightSimulation();
});

document.getElementById('sel-assembly-mode').addEventListener('change', (e) => {
  state.assemblyMode = e.target.value;
  applyRenderAndAssemblyModes();
});

document.getElementById('chk-show-grid').addEventListener('change', (e) => {
  state.showGrid = e.target.checked;
  cadGrid.visible = state.renderMode === 'optical' ? state.showGrid : true;
});

document.getElementById('chk-section-cut').addEventListener('change', (e) => {
  state.sectionEnabled = e.target.checked;
  const rng = document.getElementById('rng-section-offset');
  rng.disabled = !state.sectionEnabled;
  clipPlane.constant = state.sectionOffset;
  applyRenderAndAssemblyModes();
});

document.getElementById('rng-section-offset').addEventListener('input', (e) => {
  state.sectionOffset = parseFloat(e.target.value);
  clipPlane.constant = state.sectionOffset;
});

function setCameraProjection(mode) {
  state.cameraMode = mode;
  document.getElementById('btn-proj-persp').classList.toggle('active', mode === 'persp');
  document.getElementById('btn-proj-ortho').classList.toggle('active', mode === 'ortho');

  const prevCam = activeCamera;
  activeCamera = mode === 'ortho' ? orthoCamera : perspCamera;
  activeCamera.position.copy(prevCam.position);
  activeCamera.quaternion.copy(prevCam.quaternion);
  controls.object = activeCamera;
  renderPass.camera = activeCamera;
  handleResize();
  controls.update();
}

document.getElementById('btn-proj-persp').addEventListener('click', () => setCameraProjection('persp'));
document.getElementById('btn-proj-ortho').addEventListener('click', () => setCameraProjection('ortho'));

document.querySelectorAll('.vp-btn[data-view]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const view = btn.dataset.view;
    const midY = state.assembly ? state.assembly.spec.assembledTotalHeightMm * 0.48 : 80;
    const dist = state.assembly ? Math.max(265, state.assembly.spec.assembledTotalHeightMm * 1.98) : 330;

    if (view === 'iso') {
      activeCamera.position.set(dist * 0.56, midY + dist * 0.28, dist * 0.96);
      controls.target.set(8, midY, 0);
    } else if (view === 'front') {
      activeCamera.position.set(0, midY, dist * 1.15);
      controls.target.set(0, midY, 0);
    } else if (view === 'right') {
      activeCamera.position.set(dist * 1.15, midY, 0);
      controls.target.set(0, midY, 0);
    } else if (view === 'top') {
      activeCamera.position.set(0, dist * 1.35, 0.01);
      controls.target.set(0, 0, 0);
    } else if (view === 'joint') {
      if (!state.sectionEnabled) {
        state.sectionEnabled = true;
        document.getElementById('chk-section-cut').checked = true;
        document.getElementById('rng-section-offset').disabled = false;
        clipPlane.constant = 0;
        applyRenderAndAssemblyModes();
      }
      activeCamera.position.set(108, 30, 118);
      controls.target.set(0, 15, 0);
    }
    controls.update();
  });
});

// ============================================================================
// EXPORTERS (.PNG STUDIO RENDER, .STL LITHOPHANE, .STL BASE, .SVG, .CSV, .SCAD)
// ============================================================================
document.getElementById('btn-studio-render').addEventListener('click', capturePhotorealisticStudioRender);
document.getElementById('btn-render-dl-png').addEventListener('click', () => {
  if (state.latestRenderBlob) {
    triggerDownloadBlob(state.latestRenderBlob, `Litofan_Gercekci_Studyo_Render_${state.params.Form_Tipi}.png`);
  } else {
    capturePhotorealisticStudioRender();
  }
});
document.getElementById('btn-render-close').addEventListener('click', () => {
  document.getElementById('render-modal').classList.add('hidden');
});

function downloadLithophaneSTL() {
  if (!state.assembly) return;
  const { spec, lithophaneGeom } = state.assembly;
  const fname = `Litofan_Govde_DFM_${spec.formType}_${spec.spanMm}x${spec.heightMm}mm.stl`;
  exportWatertightBinarySTL(lithophaneGeom, fname, `LITOFAN_GOVDE_DFM_${spec.formType}_1MM`);
}

function downloadSnapFitBaseSTL() {
  if (!state.assembly) return;
  const { spec, baseGeom } = state.assembly;
  const fname = `SnapFit_E14_Taban_DFM_${spec.formType}_Tol${spec.clearanceMm.toFixed(2)}mm.stl`;
  exportWatertightBinarySTL(baseGeom, fname, `SNAPFIT_TABAN_DFM_${spec.formType}_1MM`);
}

function downloadAntetSVG() {
  if (!state.latestSvgMarkup) return;
  exportImalatAntetiSVG(state.latestSvgMarkup, `Imalat_Anteti_${state.params.Form_Tipi}.svg`);
}

function downloadMetrajCSV() {
  if (!state.bomData) return;
  exportCanliMetrajCSV(state.bomData, state.params, `Canli_Metraj_Tablosu_${state.params.Form_Tipi}.csv`);
}

document.getElementById('btn-top-litho-stl').addEventListener('click', downloadLithophaneSTL);
document.getElementById('btn-dl-litho-stl').addEventListener('click', downloadLithophaneSTL);

document.getElementById('btn-top-base-stl').addEventListener('click', downloadSnapFitBaseSTL);
document.getElementById('btn-dl-base-stl').addEventListener('click', downloadSnapFitBaseSTL);

document.getElementById('btn-export-svg').addEventListener('click', downloadAntetSVG);
document.getElementById('btn-dl-antet-svg').addEventListener('click', downloadAntetSVG);
document.getElementById('btn-modal-dl-svg').addEventListener('click', downloadAntetSVG);

document.getElementById('btn-export-csv').addEventListener('click', downloadMetrajCSV);
document.getElementById('btn-dl-metraj-csv').addEventListener('click', downloadMetrajCSV);

document.getElementById('btn-dl-scad').addEventListener('click', () => {
  if (state.assembly) {
    exportParametricSCAD(state.assembly.spec, `SnapFit_Taban_${state.params.Form_Tipi}.scad`);
  }
});

const antetModal = document.getElementById('antet-modal');
function openAntetModal() {
  document.getElementById('antet-modal-body').innerHTML = state.latestSvgMarkup;
  antetModal.classList.remove('hidden');
}
function closeAntetModal() {
  antetModal.classList.add('hidden');
}

document.getElementById('btn-zoom-antet').addEventListener('click', openAntetModal);
document.getElementById('antet-svg-stage').addEventListener('click', openAntetModal);
document.getElementById('btn-modal-close').addEventListener('click', closeAntetModal);
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeAntetModal();
    document.getElementById('render-modal').classList.add('hidden');
  }
});

// ============================================================================
// RESIZE & RENDER LOOP
// ============================================================================
function handleResize() {
  const w = Math.max(100, container.clientWidth);
  const h = Math.max(100, container.clientHeight);
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  bloomPass.resolution.set(w, h);

  const aspect = w / h;
  perspCamera.aspect = aspect;
  perspCamera.updateProjectionMatrix();

  const frustumHalfH = 135;
  orthoCamera.left = -frustumHalfH * aspect;
  orthoCamera.right = frustumHalfH * aspect;
  orthoCamera.top = frustumHalfH;
  orthoCamera.bottom = -frustumHalfH;
  orthoCamera.updateProjectionMatrix();
}

const resizeObserver = new ResizeObserver(() => handleResize());
resizeObserver.observe(container);

let sonKare = performance.now();
function animate() {
  requestAnimationFrame(animate);
  const simdi = performance.now();
  const dt = Math.min(0.1, (simdi - sonKare) / 1000);
  sonKare = simdi;
  // Gündüz/gece geçişi ~0.7 sn
  const hedef = state.isikAcik ? 1 : 0;
  if (state.isikSeviye !== hedef) {
    const adim = dt / 0.7;
    state.isikSeviye = hedef > state.isikSeviye
      ? Math.min(hedef, state.isikSeviye + adim)
      : Math.max(hedef, state.isikSeviye - adim);
    updateBacklightSimulation();
  }
  controls.update();
  composer.render();
}

// ============================================================================
// ASYNC BOOTSTRAP WITH REAL PHOTOGRAPHIC SPECIMEN
// ============================================================================
async function initStudio() {
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('studio_only') === '1') {
    document.body.classList.add('studio-shot-only');
  }
  const initialPreset = urlParams.get('preset') || 'galata_bosphorus';
  if (urlParams.get('lighting')) {
    state.studioPreset = urlParams.get('lighting');
  }

  handleResize();
  animate();
  geceDugmesiYaz();
  try {
    const initialPhoto = await loadPresetPhotoCanvas(initialPreset, 1440);
    state.sourceCanvas = initialPhoto.canvas;
    state.imageName = initialPhoto.name;
    state.presetId = initialPreset;
  } catch {
    state.sourceCanvas = renderFallbackCanvas(960, 640);
  }
  // Süngü birleşimi manifold-3d ister; alt yazı yazı tipini bekler
  await Promise.all([geoHazir(), yaziFontuHazir()]);
  olcuSinirlari();
  state.acildi = true;
  rebuildLuminanceFromSource();
  rebuildFullCadAssembly();
}

initStudio();
