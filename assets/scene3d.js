/* ============================================================================
   H3C LinSeer MegaCube — Three.js 인터랙티브 3D (v2 · 2026-12-24 실물 사진 기준)
   · r128 + OrbitControls (assets/vendor, 로컬 번들)
   · 절차적 MegaCube 모델: 실측 150 × 150 × 50.5 mm (1 unit = 1 cm)
       섀시: 샴페인 골드 아노다이징 알루미늄
       전면: 사다리꼴 타공 그릴 + 중앙 H3C 양각 · 상단 좌측 'LinSeer MegaCube' 각인
       후면(실사 38625 기준, 좌→우): 전원 버튼 · ⚡ 전원 Type-C · USB 20G/DP Type-C ×3 ·
             HDMI · 10G RJ-45 · QSFP ×2, 상단 전체 수직 루버 통풍구
   · 프리셋: hero(3/4) / front(정면) / rear(후면 포트) / top(상단·측면) /
             inner(내부 아키텍처 개념도) / dual(듀얼 200G 클러스터)
   · data-mode="photo"(실사 쇼케이스)일 때는 렌더 루프를 멈추고, 3D 탭 전환 시 재개
   · WebGL 미지원 또는 라이브러리 로드 실패 시 html.no-webgl + CSS 폴백
   ========================================================================== */
(function () {
  'use strict';

  var docEl = document.documentElement;
  var canvas = document.getElementById('scene3d');
  var hero3d = document.getElementById('hero3d');
  var DATA = window.MC_DATA || { ports: [] };
  var PORTS = DATA.ports || [];

  var DIM = { w: 15, h: 5.05, d: 15 };
  var FLOOR_Y = -(DIM.h / 2) - 0.20;
  var UNIT_X_DUAL = 8.9;

  var api = {
    setPreset: function () {},
    setPresetInstant: function () {},
    pauseAutoRotate: function () {},
    setAutoRotate: function () {},
    selectPort: function () {},
    getState: function () { return { ready: false, fallback: true, preset: 'none' }; },
    getPortScreenPos: function () { return null; }
  };
  window.MC3D = api;

  function fail(reason) {
    docEl.classList.add('no-webgl');
    docEl.setAttribute('data-mc3d', 'fallback');
    if (window.console && console.warn) {
      console.warn('[MC3D] 3D 폴백 전환:', reason && reason.message ? reason.message : reason);
    }
  }

  if (!canvas || !hero3d) { return; }
  if (!window.THREE || !THREE.OrbitControls) { fail('three.js 라이브러리를 불러오지 못했습니다'); return; }

  /* ------------------------------------------------------------------ utils */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function easeInOut(k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function makeCanvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y);
    g.closePath();
  }
  function roundedRectShape(w, h, r) {
    var s = new THREE.Shape();
    var x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  /* ---------------------------------------------------------------- renderer */
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (err) { fail(err); return; }
  if (!renderer || !renderer.getContext()) { fail('WebGL 컨텍스트 생성 실패'); return; }

  var W = Math.max(10, hero3d.clientWidth);
  var H = Math.max(10, hero3d.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(W, H, false);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  var MAX_ANISO = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 4;

  var scene = new THREE.Scene();
  // r128 은 재질/포그 색상을 선형(linear)으로 해석하므로, 의도한 화면색을 sRGB→선형 변환해 넣는다
  scene.fog = new THREE.FogExp2(new THREE.Color(0x070c09).convertSRGBToLinear(), 0.0075);

  var camera = new THREE.PerspectiveCamera(33, W / H, 0.1, 500);

  var controls = new THREE.OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;
  controls.enablePan = false;
  controls.minDistance = 14;
  controls.maxDistance = 150;
  controls.minPolarAngle = 0.12;
  controls.maxPolarAngle = Math.PI * 0.492;
  controls.rotateSpeed = 0.72;
  controls.zoomSpeed = 0.8;
  controls.autoRotateSpeed = 0.75;
  controls.autoRotate = false;
  controls.target.set(0, 0, 0);

  /* ------------------------------------------------------------- environment */
  function makeEnvTexture() {
    var c = makeCanvas(512, 256);
    var g = c.getContext('2d');
    var grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0.0, '#bbb6a6');
    grd.addColorStop(0.30, '#7c7768');
    grd.addColorStop(0.50, '#4b473c');
    grd.addColorStop(0.62, '#1d1b17');
    grd.addColorStop(1.0, '#050505');
    g.fillStyle = grd; g.fillRect(0, 0, 512, 256);
    // 소프트박스 반사 (금속 하이라이트)
    g.fillStyle = 'rgba(255,255,255,0.95)'; g.fillRect(48, 34, 160, 42);
    g.fillStyle = 'rgba(230,255,200,0.9)'; g.fillRect(250, 22, 84, 26);
    g.fillStyle = 'rgba(166,230,92,0.6)'; g.fillRect(372, 62, 96, 28);
    g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(430, 30, 54, 74);
    var t = new THREE.CanvasTexture(c);
    t.mapping = THREE.EquirectangularReflectionMapping;
    t.encoding = THREE.sRGBEncoding;
    return t;
  }
  scene.environment = makeEnvTexture();

  var hemi = new THREE.HemisphereLight(0xefe9d8, 0x0a0d08, 0.58);
  scene.add(hemi);

  var keyLight = new THREE.DirectionalLight(0xfff8ea, 2.0);
  keyLight.position.set(15, 27, 19);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -24; keyLight.shadow.camera.right = 24;
  keyLight.shadow.camera.top = 24; keyLight.shadow.camera.bottom = -24;
  keyLight.shadow.camera.near = 2; keyLight.shadow.camera.far = 80;
  keyLight.shadow.bias = -0.0009;
  scene.add(keyLight);
  scene.add(keyLight.target);

  var rimLight = new THREE.DirectionalLight(0x9be04a, 0.95);
  rimLight.position.set(-17, 9, -15);
  scene.add(rimLight);

  // 후면 포트 뷰를 위한 웜톤 리어 필
  var rearFill = new THREE.DirectionalLight(0xf2ecdc, 0.95);
  rearFill.position.set(5, 7, -26);
  scene.add(rearFill);

  var coolLight = new THREE.DirectionalLight(0xf0ead8, 0.4);
  coolLight.position.set(-12, 6, 22);
  scene.add(coolLight);

  var backGlow = new THREE.PointLight(0x7c9d3d, 0.9, 90);
  backGlow.position.set(4, 4, -16);
  scene.add(backGlow);

  /* ----------------------------------------------------------------- textures */
  function makeGlowTexture(inner, mid) {
    var c = makeCanvas(128, 128);
    var g = c.getContext('2d');
    var grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, inner);
    grd.addColorStop(0.35, mid);
    grd.addColorStop(1, 'rgba(120,200,40,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    var t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    return t;
  }
  var glowTex = makeGlowTexture('rgba(225,255,175,1)', 'rgba(143,214,58,0.42)');
  var floorGlowTex = makeGlowTexture('rgba(150,220,70,0.30)', 'rgba(90,140,40,0.045)');

  // 전면 사다리꼴 타공 그릴 + 중앙 H3C 양각 — 평면 14.0 × 3.9 cm
  function makeFrontGrilleTexture() {
    var W = 1024, H = 286;
    var c = makeCanvas(W, H);
    var g = c.getContext('2d');
    // 프레임(샴페인 골드) 베이스
    var bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#d3bc85');
    bg.addColorStop(0.28, '#c2a970');
    bg.addColorStop(0.72, '#b0955d');
    bg.addColorStop(1, '#c9b078');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);

    // 외곽 프레임 베벨
    g.strokeStyle = 'rgba(255,244,214,0.55)'; g.lineWidth = 5;
    roundRect(g, 6, 6, W - 12, H - 12, 26); g.stroke();
    g.strokeStyle = 'rgba(70,52,22,0.55)'; g.lineWidth = 4;
    roundRect(g, 12, 12, W - 24, H - 24, 22); g.stroke();

    // 사다리꼴 리세스 (위가 좁고 아래가 넓은 사다리꼴)
    function trapPath(inset) {
      var tX = 138 + inset, tY = 34 + inset * 0.6;
      var bX = 44 + inset, bY = H - 34 - inset * 0.6;
      var r = 26;
      g.beginPath();
      g.moveTo(tX + r, tY);
      g.lineTo(W - tX - r, tY);
      g.quadraticCurveTo(W - tX, tY, W - tX + 2, tY + r);
      g.lineTo(W - bX + 2, bY - r);
      g.quadraticCurveTo(W - bX + 2, bY, W - bX - r + 4, bY);
      g.lineTo(bX + r, bY);
      g.quadraticCurveTo(bX, bY, bX - 2, bY - r);
      g.lineTo(tX - 2, tY + r);
      g.quadraticCurveTo(tX, tY, tX + r, tY);
      g.closePath();
    }
    g.save();
    trapPath(0);
    g.shadowColor = 'rgba(40,26,6,0.55)'; g.shadowBlur = 14; g.shadowOffsetY = 4;
    g.fillStyle = '#8f7747'; g.fill();
    g.restore();
    g.save();
    trapPath(6);
    g.fillStyle = '#211a10'; g.fill();
    g.restore();

    // 타공 구멍 (클리핑: 사다리꼴 내부)
    g.save();
    trapPath(14);
    g.clip();
    var gbg = g.createLinearGradient(0, 40, 0, H - 40);
    gbg.addColorStop(0, '#2b2216'); gbg.addColorStop(0.5, '#1b150d'); gbg.addColorStop(1, '#241c10');
    g.fillStyle = gbg; g.fillRect(0, 0, W, H);

    var pitchX = 13.2, pitchY = 11.4, R = 4.1;
    var rows = Math.ceil(H / pitchY) + 2;
    var cols = Math.ceil(W / pitchX) + 2;
    for (var row = 0; row < rows; row++) {
      var cy = 26 + row * pitchY;
      var off = (row % 2) ? pitchX / 2 : 0;
      for (var col = -1; col < cols; col++) {
        var cx = col * pitchX + off;
        var hg = g.createRadialGradient(cx - 0.8, cy - 0.8, 0.4, cx, cy, R);
        hg.addColorStop(0, '#030202'); hg.addColorStop(0.75, '#0a0806'); hg.addColorStop(1, '#1a140c');
        g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fillStyle = hg; g.fill();
        g.beginPath(); g.arc(cx, cy, R + 0.4, Math.PI * 0.15, Math.PI * 0.85);
        g.strokeStyle = 'rgba(240,214,150,0.32)'; g.lineWidth = 1; g.stroke();
      }
    }
    // 중앙 H3C 플레이트 + 양각 H3C
    var pw = 168, ph = 62, px0 = W / 2 - pw / 2, py0 = H / 2 - ph / 2 + 2;
    g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 8; g.shadowOffsetY = 2;
    var pg = g.createLinearGradient(0, py0, 0, py0 + ph);
    pg.addColorStop(0, '#d9c188'); pg.addColorStop(0.5, '#c4aa70'); pg.addColorStop(1, '#9f8550');
    g.fillStyle = pg;
    roundRect(g, px0, py0, pw, ph, 8); g.fill();
    g.shadowColor = 'transparent';
    g.strokeStyle = 'rgba(70,52,22,0.5)'; g.lineWidth = 2;
    roundRect(g, px0, py0, pw, ph, 8); g.stroke();

    g.font = '900 44px "Pretendard Variable", Pretendard, "Arial Black", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(255,246,215,0.7)';
    g.fillText('H3C', W / 2 + 1.5, py0 + ph / 2 + 2.5);
    g.fillStyle = '#5c4923';
    g.fillText('H3C', W / 2, py0 + ph / 2 + 1);
    g.restore();

    g.save();
    trapPath(0);
    g.strokeStyle = 'rgba(255,240,205,0.55)'; g.lineWidth = 2.5; g.stroke();
    g.restore();

    var t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = MAX_ANISO;
    return t;
  }

  function makeTextPlateTexture(text, opts) {
    opts = opts || {};
    var w = opts.w || 1024, h = opts.h || 128;
    var c = makeCanvas(w, h);
    var g = c.getContext('2d');
    if (opts.bg) { g.fillStyle = opts.bg; g.fillRect(0, 0, w, h); } else { g.clearRect(0, 0, w, h); }
    g.font = (opts.weight || 700) + ' ' + (opts.size || 44) + 'px "Pretendard Variable", Pretendard, "Noto Sans KR", sans-serif';
    g.fillStyle = opts.color || '#aab4b8';
    g.textAlign = opts.align === 'left' ? 'left' : 'center';
    g.textBaseline = 'middle';
    if (opts.align === 'left') {
      g.fillText(text, opts.padX || 6, h / 2 + 2);
    } else if (opts.spacing) {
      // 자간을 살짝 벌려 브랜드 각인 느낌
      var total = 0, i;
      for (i = 0; i < text.length; i++) total += g.measureText(text[i]).width + opts.spacing;
      total -= opts.spacing;
      var x = (w - total) / 2;
      for (i = 0; i < text.length; i++) {
        var cw = g.measureText(text[i]).width;
        g.fillText(text[i], x + cw / 2, h / 2 + 2);
        x += cw + opts.spacing;
      }
    } else {
      g.fillText(text, w / 2, h / 2 + 2);
    }
    var t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = MAX_ANISO;
    return t;
  }

  // 후면 패널 텍스처 — 평면 14.4 × 4.6 cm (중심 0, 반폭 7.2 / 반높이 2.3)
  // 실사 사진(38625) 기준: 상단 전체 폭 수직 루버, 하단 라벨(⏻ · ⚡ · USB 20G · DP · HDMI · 10G · QSFP)
  function makeRearPanelTexture() {
    var W = 1024, H = 328;
    var c = makeCanvas(W, H);
    var g = c.getContext('2d');
    function u(cm) { return (cm + 7.2) / 14.4 * W; }
    function v(cm) { return (1 - (cm + 2.3) / 4.6) * H; }

    var bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#c8b078');
    bg.addColorStop(0.30, '#b79c63');
    bg.addColorStop(0.72, '#a98e57');
    bg.addColorStop(1, '#8f7645');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);

    var seed = 11;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < 260; i++) {
      var yy = rnd() * H;
      g.strokeStyle = 'rgba(255,245,220,' + (0.02 + rnd() * 0.05) + ')';
      g.lineWidth = 1;
      g.beginPath(); g.moveTo(0, yy); g.lineTo(W, yy); g.stroke();
    }

    // 상단 수직 루버 통풍구 (y = +2.12 → -0.12 cm)
    var lvTop = v(2.12), lvBot = v(-0.12), lvH = lvBot - lvTop;
    g.fillStyle = 'rgba(70,52,22,0.35)';
    roundRect(g, u(-7.05), lvTop - 4, u(7.05) - u(-7.05), lvH + 8, 8); g.fill();
    var slotN = 38;
    var x0 = u(-6.95), x1 = u(6.95);
    var pitch = (x1 - x0) / slotN;
    for (var s = 0; s < slotN; s++) {
      var sx = x0 + s * pitch + pitch * 0.22;
      var sw = pitch * 0.56;
      var sg = g.createLinearGradient(0, lvTop, 0, lvBot);
      sg.addColorStop(0, '#070605'); sg.addColorStop(0.55, '#12100c'); sg.addColorStop(1, '#1c1710');
      g.fillStyle = sg;
      roundRect(g, sx, lvTop, sw, lvH, Math.min(5, sw / 2)); g.fill();
      g.fillStyle = 'rgba(255,238,200,0.22)';
      roundRect(g, sx + sw - 1.4, lvTop + 2, 1.4, lvH - 4, 1); g.fill();
      g.fillStyle = 'rgba(0,0,0,0.45)';
      g.fillRect(sx, lvTop, sw, 3);
    }
    g.fillStyle = 'rgba(255,244,214,0.55)';
    g.fillRect(u(-7.05), lvTop - 5, u(7.05) - u(-7.05), 2);

    // 하단 포트 패널 (살짝 어두운 리세스)
    var pTop = v(-0.30);
    var pg = g.createLinearGradient(0, pTop, 0, H);
    pg.addColorStop(0, 'rgba(120,100,60,0.55)'); pg.addColorStop(0.2, 'rgba(168,144,89,0.25)'); pg.addColorStop(1, 'rgba(110,90,50,0.55)');
    g.fillStyle = pg; g.fillRect(0, pTop, W, H - pTop);
    g.fillStyle = 'rgba(60,44,18,0.55)'; g.fillRect(0, pTop, W, 2.5);
    g.fillStyle = 'rgba(255,244,214,0.35)'; g.fillRect(0, pTop + 2.5, W, 1.5);

    function label(text, cm, ycm, size) {
      g.font = '700 ' + (size || 15) + 'px "Pretendard Variable", Pretendard, Arial, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = 'rgba(30,22,8,0.55)';
      g.fillText(text, u(cm) + 1, v(ycm) + 1.2);
      g.fillStyle = 'rgba(248,240,216,0.95)';
      g.fillText(text, u(cm), v(ycm));
    }
    function line(x1c, y1c, x2c, y2c) {
      g.strokeStyle = 'rgba(248,240,216,0.85)'; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(u(x1c), v(y1c)); g.lineTo(u(x2c), v(y2c)); g.stroke();
    }

    // ⏻ 전원 버튼 기호 (px = -5.65)
    (function () {
      var cx = u(-5.65), cy = v(-0.42), r = 5.2;
      g.strokeStyle = 'rgba(248,240,216,0.9)'; g.lineWidth = 1.6;
      g.beginPath(); g.arc(cx, cy, r, -Math.PI * 0.32, Math.PI * 1.32); g.stroke();
      g.beginPath(); g.moveTo(cx, cy - r - 2.5); g.lineTo(cx, cy + 1); g.stroke();
    })();

    // ⚡ 전원 Type-C 기호 (px = -4.91)
    (function () {
      var cx = u(-4.91), cy = v(-0.42);
      g.fillStyle = 'rgba(248,240,216,0.92)';
      g.beginPath();
      g.moveTo(cx + 1.5, cy - 6.5); g.lineTo(cx - 4, cy + 0.6); g.lineTo(cx - 0.4, cy + 0.6);
      g.lineTo(cx - 1.8, cy + 6.5); g.lineTo(cx + 4.2, cy - 1.2); g.lineTo(cx + 0.4, cy - 1.2);
      g.closePath(); g.fill();
    })();

    // USB 20G 브래킷 (px = -4.42 ~ -2.44, 위쪽) · DP 브래킷 (아래쪽)
    line(-4.42, -0.58, -4.42, -0.42); line(-4.42, -0.42, -4.00, -0.42);
    line(-2.44, -0.58, -2.44, -0.42); line(-2.44, -0.42, -2.86, -0.42);
    label('USB 20G', -3.43, -0.42, 14);
    line(-4.42, -1.40, -4.42, -1.66); line(-4.42, -1.66, -4.00, -1.66);
    line(-2.44, -1.40, -2.44, -1.66); line(-2.44, -1.66, -2.86, -1.66);
    label('DP', -3.43, -1.76, 14);

    label('HDMI', -1.13, -0.42, 14);
    label('10G', 0.65, -0.42, 14);
    label('QSFP', 4.12, -0.42, 14);

    g.fillStyle = 'rgba(255,244,214,0.35)'; g.fillRect(0, H - 3, W, 2);

    var t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = MAX_ANISO;
    return t;
  }

  function makeGB10Texture() {
    var c = makeCanvas(1024, 1024);
    var g = c.getContext('2d');
    g.fillStyle = '#0b0f13'; g.fillRect(0, 0, 1024, 1024);
    // 미세 그리드
    g.strokeStyle = 'rgba(255,255,255,0.035)'; g.lineWidth = 1;
    for (var i = 0; i <= 1024; i += 32) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 1024); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(1024, i); g.stroke();
    }
    // 외곽 테두리 + 모서리 마커
    g.strokeStyle = 'rgba(166,230,92,0.6)'; g.lineWidth = 4;
    roundRect(g, 22, 22, 980, 980, 28); g.stroke();
    g.strokeStyle = 'rgba(166,230,92,0.25)'; g.lineWidth = 2;
    roundRect(g, 36, 36, 952, 952, 20); g.stroke();

    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillStyle = '#ffffff';
    g.font = '800 54px "Pretendard Variable", Pretendard, sans-serif';
    g.fillText('NVIDIA GB10', 64, 112);
    g.fillStyle = '#a6e65c';
    g.font = '700 24px "Pretendard Variable", Pretendard, sans-serif';
    g.fillText('GRACE BLACKWELL SUPERCHIP', 64, 150);

    // CPU | GPU 구분선
    var dl = g.createLinearGradient(0, 190, 0, 900);
    dl.addColorStop(0, 'rgba(166,230,92,0)'); dl.addColorStop(0.2, 'rgba(166,230,92,0.75)');
    dl.addColorStop(0.8, 'rgba(166,230,92,0.75)'); dl.addColorStop(1, 'rgba(166,230,92,0)');
    g.strokeStyle = dl; g.lineWidth = 4;
    g.beginPath(); g.moveTo(512, 190); g.lineTo(512, 900); g.stroke();

    // 왼쪽: GRACE CPU
    g.fillStyle = '#a6e65c'; g.font = '800 42px "Pretendard Variable", Pretendard, sans-serif';
    g.fillText('GRACE CPU', 64, 300);
    g.fillStyle = '#f2f8ee'; g.font = '800 38px "Pretendard Variable", Pretendard, sans-serif';
    g.fillText('20-core Arm', 64, 352);
    g.fillStyle = '#a9bba9'; g.font = '600 30px "Pretendard Variable", Pretendard, sans-serif';
    g.fillText('10× Cortex-X925', 64, 404);
    g.fillText('10× Cortex-A725', 64, 446);

    // 오른쪽: BLACKWELL GPU
    g.fillStyle = '#a6e65c'; g.font = '800 42px "Pretendard Variable", Pretendard, sans-serif';
    g.fillText('BLACKWELL GPU', 552, 300);
    g.fillStyle = '#f2f8ee'; g.font = '800 38px "Pretendard Variable", Pretendard, sans-serif';
    g.fillText('6,144 CUDA cores', 552, 352);
    g.fillStyle = '#a9bba9'; g.font = '600 30px "Pretendard Variable", Pretendard, sans-serif';
    g.fillText('5th Gen Tensor Core', 552, 404);
    g.fillText('4th Gen RT Core', 552, 446);

    // NVLink-C2C 배지
    g.fillStyle = '#0b1a0c';
    roundRect(g, 272, 560, 480, 76, 38); g.fill();
    g.strokeStyle = 'rgba(166,230,92,0.8)'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#d3ff9e'; g.textAlign = 'center';
    g.font = '800 40px "Pretendard Variable", Pretendard, sans-serif';
    g.fillText('NVLink-C2C', 512, 612);

    g.fillStyle = '#8fa391'; g.font = '600 26px "Pretendard Variable", Pretendard, sans-serif';
    g.fillText('PCIe 5.0 대비 최대 5× 대역폭', 512, 690);

    // 하단 요약
    g.fillStyle = 'rgba(166,230,92,0.12)';
    roundRect(g, 64, 860, 896, 100, 18); g.fill();
    g.fillStyle = '#dff3cf'; g.font = '700 28px "Pretendard Variable", Pretendard, sans-serif';
    g.fillText('1 PFLOP FP4  ·  64GB/128GB LPDDR5x  ·  273 GB/s', 512, 922);

    var t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = MAX_ANISO;
    return t;
  }

  function makePcbTexture() {
    var c = makeCanvas(1024, 1024);
    var g = c.getContext('2d');
    g.fillStyle = '#0a120d'; g.fillRect(0, 0, 1024, 1024);
    var seed = 42;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    // 배선 트레이스
    for (var i = 0; i < 150; i++) {
      var x = Math.floor(rnd() * 64) * 16, y = Math.floor(rnd() * 64) * 16;
      var len = 32 + Math.floor(rnd() * 6) * 16;
      var dir = rnd() > 0.5 ? 1 : 0;
      g.strokeStyle = rnd() > 0.75 ? 'rgba(72,130,84,0.5)' : 'rgba(40,82,52,0.55)';
      g.lineWidth = rnd() > 0.8 ? 3 : 1.6;
      g.beginPath(); g.moveTo(x, y);
      if (dir) { g.lineTo(x + len, y); g.lineTo(x + len + 16, y + 16); }
      else { g.lineTo(x, y + len); g.lineTo(x + 16, y + len + 16); }
      g.stroke();
      g.fillStyle = 'rgba(120,180,120,0.35)';
      g.beginPath(); g.arc(x + (dir ? len + 16 : 16), y + (dir ? 16 : len + 16), 2.6, 0, 6.3); g.fill();
    }
    // 반도체 패드 그룹
    for (var k = 0; k < 26; k++) {
      g.fillStyle = 'rgba(170,200,170,0.25)';
      g.fillRect(Math.floor(rnd() * 60) * 16 + 4, Math.floor(rnd() * 60) * 16 + 4, 10, 6);
    }
    var t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = MAX_ANISO;
    return t;
  }

  /* ------------------------------------------------------------------ lighting rig helpers */
  var world = new THREE.Group();
  scene.add(world);

  // 바닥
  var floorMesh = new THREE.Mesh(
    new THREE.CircleGeometry(120, 64),
    // Lambert(스펙큘러 없음) — 어두운 무대 바닥 + 그림자 수신
    new THREE.MeshLambertMaterial({ color: new THREE.Color(0x111811).convertSRGBToLinear() })
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = FLOOR_Y;
  floorMesh.receiveShadow = true;
  world.add(floorMesh);

  var grid = new THREE.GridHelper(180, 90, 0x7c9d3d, 0x23301d);
  grid.material.transparent = true;
  grid.material.opacity = 0.34;
  grid.material.depthWrite = false;
  grid.position.y = FLOOR_Y + 0.012;
  world.add(grid);

  var floorGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(32, 32),
    new THREE.MeshBasicMaterial({ map: floorGlowTex, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
  );
  floorGlow.rotation.x = -Math.PI / 2;
  floorGlow.position.y = FLOOR_Y + 0.03;
  world.add(floorGlow);

  var stageRing = new THREE.Mesh(
    new THREE.RingGeometry(11.4, 11.56, 96),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0x9be04a).convertSRGBToLinear(), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })
  );
  stageRing.rotation.x = -Math.PI / 2;
  stageRing.position.y = FLOOR_Y + 0.04;
  world.add(stageRing);

  /* ------------------------------------------------------------------ unit builder */
  var hitMeshes = [];
  var portLocal = {};   // id -> THREE.Vector3 (unit local)
  PORTS.forEach(function (p) {
    portLocal[p.id] = new THREE.Vector3(-p.px, p.y, -(DIM.d / 2) - 0.58);
  });

  var shellMats = [];   // 내부 아키텍처 프리셋에서 고스팅할 외부 셸 재질
  var texts = {};       // 공유 텍스처

  function buildUnit() {
    var unit = new THREE.Group();
    var shell = new THREE.Group();
    unit.add(shell);

    // 샴페인 골드 아노다이징 알루미늄 (실사 사진 38624·38625 색상 기준)
    var mats = {
      chassis: new THREE.MeshStandardMaterial({ color: 0xb89d64, metalness: 0.86, roughness: 0.37, envMapIntensity: 1.15 }),
      plate: new THREE.MeshStandardMaterial({ color: 0xc2a970, metalness: 0.88, roughness: 0.30, envMapIntensity: 1.2 }),
      portMetal: new THREE.MeshStandardMaterial({ color: 0xc3bca8, metalness: 1.0, roughness: 0.30, envMapIntensity: 1.1 }),
      portDark: new THREE.MeshStandardMaterial({ color: 0x050505, metalness: 0.25, roughness: 0.85 }),
      buttonDark: new THREE.MeshStandardMaterial({ color: 0x050505, metalness: 0.05, roughness: 0.9, envMapIntensity: 0.3 }),
      foot: new THREE.MeshStandardMaterial({ color: 0x0a0c0d, metalness: 0.1, roughness: 0.85 }),
      goldPin: new THREE.MeshStandardMaterial({ color: 0xd9b45c, metalness: 1.0, roughness: 0.32 }),
      grille: new THREE.MeshStandardMaterial({ map: texts.grille, metalness: 0.62, roughness: 0.42, envMapIntensity: 1.05 }),
      rearPanel: new THREE.MeshStandardMaterial({ map: texts.rearPanel, metalness: 0.66, roughness: 0.42, envMapIntensity: 1.0 }),
      labelTop: new THREE.MeshStandardMaterial({ map: texts.topLabel, transparent: true, metalness: 0.35, roughness: 0.55, depthWrite: false })
    };

    /* --- 섀시 (라운드 사각주를 압출 후 정확히 15 × 5.05 × 15 로 정규화) --- */
    var bt = 0.26;
    var shape = roundedRectShape(DIM.w - bt * 2.4, DIM.d - bt * 2.4, 1.05);
    var chassisGeo = new THREE.ExtrudeGeometry(shape, {
      depth: DIM.h - bt * 2, bevelEnabled: true, bevelThickness: bt, bevelSize: bt, bevelSegments: 4, curveSegments: 10, steps: 1
    });
    chassisGeo.rotateX(-Math.PI / 2);
    chassisGeo.computeBoundingBox();
    var bb = chassisGeo.boundingBox;
    chassisGeo.scale(DIM.w / (bb.max.x - bb.min.x), DIM.h / (bb.max.y - bb.min.y), DIM.d / (bb.max.z - bb.min.z));
    chassisGeo.center();
    var chassis = new THREE.Mesh(chassisGeo, mats.chassis);
    chassis.castShadow = true; chassis.receiveShadow = true;
    shell.add(chassis);

    // 하단 고무 패드 4개
    var footGeo = new THREE.CylinderGeometry(0.46, 0.5, 0.2, 20);
    [[-5.9, -5.9], [5.9, -5.9], [-5.9, 5.9], [5.9, 5.9]].forEach(function (p) {
      var f = new THREE.Mesh(footGeo, mats.foot);
      f.position.set(p[0], -(DIM.h / 2) - 0.09, p[1]);
      f.castShadow = true;
      shell.add(f);
    });

    /* --- 전면: 사다리꼴 타공 그릴 + 중앙 H3C 양각 (실사 38624) --- */
    var grille = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 3.91), mats.grille);
    grille.position.set(0, -0.05, DIM.d / 2 + 0.012);
    shell.add(grille);

    /* --- 상단: 좌측 'LinSeer MegaCube' 각인 (실사 38624) --- */
    var topLabel = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 0.55), mats.labelTop);
    topLabel.rotation.x = -Math.PI / 2;
    topLabel.position.set(-3.4, DIM.h / 2 + 0.02, 6.2);
    shell.add(topLabel);

    /* --- 후면 패널 (실사 38625: 상단 루버 + 하단 라벨) --- */
    var rearPanel = new THREE.Mesh(new THREE.PlaneGeometry(14.4, 4.6), mats.rearPanel);
    rearPanel.rotation.y = Math.PI;
    rearPanel.position.set(0, 0, -(DIM.d / 2) - 0.012);
    shell.add(rearPanel);

    // 후면 하단 플랜지(받침 립) — 실사 사진의 돌출된 하단 골드 립
    var lip = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.16, 0.55), mats.plate);
    lip.position.set(0, -(DIM.h / 2) - 0.06, -(DIM.d / 2) - 0.18);
    lip.receiveShadow = true;
    shell.add(lip);

    /* --- 후면 포트 (실사 38625 좌→우: 전원 버튼 · ⚡ Type-C · USB 20G/DP Type-C ×3 · HDMI · 10G RJ45 · QSFP ×2) ---
       unit local: x = -px → 뒤에서 볼 때 오른쪽이 +px */
    var PORT_Y = -1.05;
    function box(w, h, d, mat, x, y, z) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.castShadow = false;
      shell.add(m);
      return m;
    }
    var zb = -(DIM.d / 2);
    function qsfp(px) {
      var x = -px;
      box(1.82, 0.90, 0.52, mats.portMetal, x, PORT_Y, zb - 0.20);
      box(1.58, 0.68, 0.56, mats.portDark, x, PORT_Y, zb - 0.24);
      box(1.66, 0.06, 0.56, mats.portMetal, x, PORT_Y + 0.44, zb - 0.22);
      box(1.66, 0.05, 0.58, mats.portMetal, x, PORT_Y - 0.44, zb - 0.22);
    }
    qsfp(3.19); qsfp(5.04);

    // RJ-45 10GbE (금색 핀 8개)
    box(1.02, 0.78, 0.30, mats.portMetal, -0.65, PORT_Y, zb - 0.14);
    box(0.78, 0.56, 0.34, mats.portDark, -0.65, PORT_Y, zb - 0.16);
    for (var pin = 0; pin < 8; pin++) {
      box(0.045, 0.20, 0.05, mats.goldPin, -0.65 - 0.28 + pin * 0.08, PORT_Y - 0.10, zb - 0.32);
    }

    // HDMI
    box(1.30, 0.46, 0.22, mats.portMetal, 1.13, PORT_Y, zb - 0.10);
    box(1.06, 0.26, 0.26, mats.portDark, 1.13, PORT_Y, zb - 0.12);

    // Type-C 세로 포트 (실사: 세로 방향 타원형) — 전원(⚡) 1개 + USB 20G/DP 3개
    function typeC(px) {
      var x = -px;
      box(0.34, 0.90, 0.14, mats.portMetal, x, PORT_Y, zb - 0.06);
      box(0.18, 0.70, 0.18, mats.portDark, x, PORT_Y, zb - 0.08);
    }
    typeC(-4.91); typeC(-4.17); typeC(-3.43); typeC(-2.69);

    // 전원 버튼 (검은 캡슐형, 실사 좌측 끝 · px = -5.65 → world x = -px = +5.65)
    // 뒤에서 볼 때 화면 왼쪽 = world +x, 오른쪽 = world -x
    box(0.60, 1.10, 0.08, mats.portMetal, 5.65, PORT_Y, zb - 0.02);
    box(0.52, 1.02, 0.16, mats.buttonDark, 5.65, PORT_Y, zb - 0.06);

    /* --- 히트 박스 (레이캐스트 전용, 클론 제외) --- */
    var hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
    var hitBoxes = [];
    PORTS.forEach(function (p) {
      var hb = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.36, p.h + 0.36, 0.9), hitMat);
      hb.position.set(-p.px, p.y, zb - 0.38);
      hb.userData.portId = p.id;
      hb.userData.noClone = true;
      hb.userData.isHit = true;
      shell.add(hb);
      hitBoxes.push(hb);
    });
    unit.userData.hitBoxes = hitBoxes;

    // 셸 재질 목록 수집 (고스팅 대상)
    var seen = [];
    shell.traverse(function (o) {
      if (!o.isMesh && !o.isSprite) return;
      var list = Array.isArray(o.material) ? o.material : [o.material];
      list.forEach(function (m) { if (m && seen.indexOf(m) === -1 && m !== hitMat) seen.push(m); });
    });
    unit.userData.shellMats = seen;

    return unit;
  }

  function buildTextures() {
    texts.grille = makeFrontGrilleTexture();
    texts.rearPanel = makeRearPanelTexture();
    texts.gb10 = makeGB10Texture();
    texts.pcb = makePcbTexture();
    // 상단 좌측 각인 — 실사 사진처럼 왼쪽 정렬, 진한 브론즈 톤
    texts.topLabel = makeTextPlateTexture('LinSeer MegaCube', { w: 1024, h: 102, size: 92, color: 'rgba(74,60,30,0.96)', weight: 600, align: 'left', padX: 8 });
    texts.cx7 = makeTextPlateTexture('ConnectX-7', { w: 512, h: 192, size: 84, color: '#d7e8cf', weight: 800 });
    texts.lp = makeTextPlateTexture('LPDDR5x', { w: 512, h: 160, size: 92, color: 'rgba(190,215,190,0.8)', weight: 700 });
  }

  buildTextures();

  /* ------------------------------------------------------------- unit A + clone B */
  var unitA = buildUnit();
  unitA.position.set(0, 0, 0);
  world.add(unitA);
  hitMeshes = unitA.userData.hitBoxes;
  shellMats = unitA.userData.shellMats;
  var ledGlowA = unitA.userData.ledGlow;

  var unitB = unitA.clone(true);
  (function removeNoClone(root) {
    var rem = [];
    root.traverse(function (o) { if (o.userData && o.userData.noClone) rem.push(o); });
    rem.forEach(function (o) { if (o.parent) o.parent.remove(o); });
  })(unitB);
  unitB.position.set(-UNIT_X_DUAL, 0, 0);
  unitB.visible = false;
  world.add(unitB);

  // 후면 포트 하이라이트 프레임 (unit A 전용)
  var highlightMat = new THREE.LineBasicMaterial({ color: 0xd6ff9a, transparent: true, opacity: 0.95 });
  var highlight = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), highlightMat);
  highlight.visible = false;
  highlight.userData.noClone = true;
  unitA.add(highlight);

  /* ------------------------------------------------------------- 내부 아키텍처 */
  var innerGroup = new THREE.Group();
  innerGroup.visible = false;

  (function buildInner() {
    var matPcb = new THREE.MeshStandardMaterial({ map: texts.pcb, metalness: 0.35, roughness: 0.62 });
    var matChip = new THREE.MeshStandardMaterial({ color: 0x14181c, metalness: 0.55, roughness: 0.42 });
    var matChipEdge = new THREE.MeshStandardMaterial({ color: 0x2a3035, metalness: 0.8, roughness: 0.35 });

    // PCB
    var pcb = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.14, 12.4), matPcb);
    pcb.position.set(0, -1.52, 0);
    pcb.receiveShadow = true;
    innerGroup.add(pcb);

    // GB10 패키지 베이스 + 상면 라벨
    var pkg = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.46, 5.9), matChipEdge);
    pkg.position.set(0, -1.06, 0);
    pkg.castShadow = true; pkg.receiveShadow = true;
    innerGroup.add(pkg);
    var die = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.1, 5.5), matChip);
    die.position.set(0, -0.8, 0);
    innerGroup.add(die);
    var dieFace = new THREE.Mesh(
      new THREE.PlaneGeometry(5.3, 5.3),
      new THREE.MeshStandardMaterial({ map: texts.gb10, metalness: 0.35, roughness: 0.5, emissive: 0xffffff, emissiveMap: texts.gb10, emissiveIntensity: 0.22 })
    );
    dieFace.rotation.x = -Math.PI / 2;
    dieFace.position.set(0, -0.742, 0);
    innerGroup.add(dieFace);

    // LPDDR5x 칩 8개 (좌우 각 4개)
    var lpTop = new THREE.MeshStandardMaterial({ map: texts.lp, transparent: true, metalness: 0.3, roughness: 0.5, depthWrite: false });
    var chipGeo = new THREE.BoxGeometry(1.5, 0.24, 2.3);
    var lpGeo = new THREE.PlaneGeometry(1.34, 0.42);
    [-5.3, -3.74, 3.74, 5.3].forEach(function (x) {
      [-2.15, 2.15].forEach(function (z) {
        var chip = new THREE.Mesh(chipGeo, matChip);
        chip.position.set(x, -1.3, z);
        chip.castShadow = true;
        innerGroup.add(chip);
        var lp = new THREE.Mesh(lpGeo, lpTop);
        lp.rotation.x = -Math.PI / 2;
        lp.position.set(x, -1.172, z);
        innerGroup.add(lp);
        // 칩 핀 라인 (장식)
        var edge = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.03, 2.34), new THREE.MeshStandardMaterial({ color: 0x3b5a2c, metalness: 0.6, roughness: 0.4 }));
        edge.position.set(x, -1.44, z);
        innerGroup.add(edge);
      });
    });

    // ConnectX-7 (후면 쪽)
    var cxBase = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.24, 2.1), matChipEdge);
    cxBase.position.set(0, -1.3, -5.0);
    cxBase.castShadow = true;
    innerGroup.add(cxBase);
    var cxTop = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 1.1),
      new THREE.MeshStandardMaterial({ map: texts.cx7, transparent: true, metalness: 0.3, roughness: 0.5, depthWrite: false })
    );
    cxTop.rotation.x = -Math.PI / 2;
    cxTop.position.set(0, -1.172, -5.0);
    innerGroup.add(cxTop);

    // NVLink-C2C 데이터 흐름 펄스
    var pulseMat = new THREE.MeshBasicMaterial({ color: 0xd6ff9a, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    var pulse = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 1.5), pulseMat);
    pulse.position.set(0, -0.71, 0);
    pulse.name = 'nvlinkPulse';
    innerGroup.add(pulse);

    // 소형 부품(무표기 장식)
    [[-5.6, -5.3], [5.6, -5.3], [-5.6, 5.0], [5.6, 5.0]].forEach(function (p) {
      var s = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.2, 0.6), matChip);
      s.position.set(p[0], -1.35, p[1]);
      innerGroup.add(s);
    });
  })();
  unitA.add(innerGroup);
  var nvlinkPulse = innerGroup.getObjectByName('nvlinkPulse');

  /* ------------------------------------------------------------- 듀얼 200G 클러스터 */
  var dualGroup = new THREE.Group();
  dualGroup.visible = false;
  world.add(dualGroup);
  var packets = [];

  (function buildDual() {
    function qLocal(id) {
      var p = null;
      for (var i = 0; i < PORTS.length; i++) if (PORTS[i].id === id) p = PORTS[i];
      return new THREE.Vector3(-p.px, p.y, -(DIM.d / 2) - 0.9);
    }
    var q1 = qLocal('qsfp1'), q2 = qLocal('qsfp2');
    var a1 = q1.clone().add(new THREE.Vector3(UNIT_X_DUAL, 0, 0));
    var b1 = q1.clone().add(new THREE.Vector3(-UNIT_X_DUAL, 0, 0));
    var a2 = q2.clone().add(new THREE.Vector3(UNIT_X_DUAL, 0, 0));
    var b2 = q2.clone().add(new THREE.Vector3(-UNIT_X_DUAL, 0, 0));

    var cableMat = new THREE.MeshStandardMaterial({ color: 0x1c2417, metalness: 0.35, roughness: 0.42, emissive: 0x4f6b1c, emissiveIntensity: 0.5 });
    var packetGeo = new THREE.SphereGeometry(0.16, 12, 10);
    var packetMat = new THREE.MeshBasicMaterial({ color: 0xe4ffb0, fog: false });

    function addCable(a, b, depth, lift, phase) {
      var midX = (a.x + b.x) / 2;
      var pts = [
        a.clone(),
        new THREE.Vector3(lerp(a.x, midX, 0.25), a.y + lift * 0.75, a.z - depth * 0.42),
        new THREE.Vector3(midX, a.y + lift, a.z - depth),
        new THREE.Vector3(lerp(b.x, midX, 0.25), b.y + lift * 0.75, b.z - depth * 0.42),
        b.clone()
      ];
      var curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
      var tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, 0.12, 8, false), cableMat);
      tube.castShadow = true;
      dualGroup.add(tube);

      // 커넥터 캡 (포트 쪽)
      [a, b].forEach(function (pt) {
        var cap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.82, 0.7), new THREE.MeshStandardMaterial({ color: 0x9aa1a6, metalness: 0.95, roughness: 0.3 }));
        cap.position.set(pt.x, pt.y, pt.z + 0.05);
        dualGroup.add(cap);
        var latch = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.12, 0.5), new THREE.MeshBasicMaterial({ color: 0xa6e65c }));
        latch.position.set(pt.x, pt.y + 0.42, pt.z + 0.05);
        dualGroup.add(latch);
      });

      // 패킷
      for (var k = 0; k < 3; k++) {
        var mesh = new THREE.Mesh(packetGeo, packetMat);
        var spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xd6ff9a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
        spr.scale.set(1.6, 1.6, 1);
        dualGroup.add(mesh); dualGroup.add(spr);
        packets.push({ curve: curve, mesh: mesh, spr: spr, offset: phase + k / 3, speed: 0.16 + phase * 0.02 });
      }
    }
    // 포트 ① ↔ 포트 ①, 포트 ② ↔ 포트 ② (바깥쪽 케이블이 더 뒤로)
    addCable(a1, b1, 6.4, 2.4, 0.0);
    addCable(a2, b2, 4.6, 1.5, 0.45);

    // 클러스터 중앙 라벨용 기준점
    var anchor = new THREE.Object3D();
    anchor.position.set(0, 2.2, -13.4);
    dualGroup.add(anchor);
  })();

  /* ------------------------------------------------------------- callouts (HTML anchor labels) */
  var CALLOUTS = [
    // 내부 아키텍처 (개념도) — 다이 상단 가장자리 위로 띄워 칩 표기를 가리지 않게 배치
    { group: 'inner', pos: new THREE.Vector3(-3.0, -0.7, -3.35), text: 'Grace CPU', sub: '20코어 Arm (X925 + A725)' },
    { group: 'inner', pos: new THREE.Vector3(3.0, -0.7, -3.35), text: 'Blackwell GPU', sub: '6,144 CUDA · 5세대 Tensor' },
    { group: 'inner', pos: new THREE.Vector3(0, -0.72, 5.3), text: 'NVLink-C2C', sub: 'PCIe 5.0 대비 최대 5× 대역폭', muted: true },
    { group: 'inner', pos: new THREE.Vector3(4.9, -1.12, 3.3), text: '64GB / 128GB LPDDR5x 통합 메모리', sub: '256-bit · 273 GB/s · 옵션 2가지 (단일 최대 200B 추론은 128GB 기준)' },
    { group: 'inner', pos: new THREE.Vector3(0, -1.1, -6.1), text: 'ConnectX-7 Smart NIC', sub: '2× 200G QSFP · RoCE · 듀얼 최대 405B(128GB×2)', muted: true },
    // 듀얼 200G 클러스터
    { group: 'dual', pos: new THREE.Vector3(UNIT_X_DUAL, 3.4, 0.6), text: 'MegaCube #1', sub: '128GB 옵션 · 단일 최대 200B 추론' },
    { group: 'dual', pos: new THREE.Vector3(-UNIT_X_DUAL, 3.4, 0.6), text: 'MegaCube #2', sub: '128GB 옵션 · 단일 최대 200B 추론' },
    { group: 'dual', pos: new THREE.Vector3(0, 9.6, -12.6), text: '200G ×2 캐스케이드', sub: 'ConnectX-7 · RoCE · 최대 405B 추론(128GB×2)', strong: true }
  ];

  (function buildCalloutEls() {
    var wrap = document.getElementById('callouts');
    if (!wrap) return;
    CALLOUTS.forEach(function (c) {
      var el = document.createElement('div');
      el.className = 'callout' + (c.muted ? ' is-muted' : '');
      var b = document.createElement('b'); b.textContent = c.text;
      var i = document.createElement('i'); i.textContent = c.sub;
      el.appendChild(b); el.appendChild(i);
      wrap.appendChild(el);
      c.el = el;
    });
  })();

  /* ------------------------------------------------------------- state / UI refs */
  var tip = document.getElementById('portTip');
  var ptName = document.getElementById('ptName');
  var ptChip = document.getElementById('ptChip');
  var ptDesc = document.getElementById('ptDesc');
  var ptNote = document.getElementById('ptNote');

  var PRESETS = {
    hero: { dir: [10.5, 7.6, 20.5], target: [0, -0.1, 0], fitW: 33.5, fitH: 21.5, mScale: 0.64 },
    front: { dir: [0.8, 2.4, 26], target: [0, 0, 0], fitW: 30.0, fitH: 18.0, mScale: 0.68 },
    rear: { dir: [7.2, 4.6, -22.5], target: [0, 0.15, -0.9], fitW: 31.5, fitH: 19.5, mScale: 0.72 },
    top: { dir: [0.3, 26, 10], target: [0, 0, 0.4], fitW: 26.0, fitH: 28.5, mScale: 0.74 },
    inner: { dir: [0, 21, 13.5], target: [0, -0.55, 0], fitW: 21.5, fitH: 24.0, mScale: 0.8 },
    dual: { dir: [1.5, 15, -41], target: [0, 0.2, -4.4], fitW: 50.0, fitH: 28.0, mScale: 0.86 }
  };

  var currentPreset = 'hero';
  var tween = null;
  var dualTween = null;
  var dualMix = 0;
  var autoRotate = true;
  var userDown = false;
  var visible = true;
  var isFallback = false;
  var pinnedId = null;
  var hoverId = null;
  var tipId = null;
  var reducedMotion = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (reducedMotion) autoRotate = false;

  var raycaster = new THREE.Raycaster();
  var ndc = new THREE.Vector2();
  var tmpV = new THREE.Vector3();

  function portById(id) {
    for (var i = 0; i < PORTS.length; i++) if (PORTS[i].id === id) return PORTS[i];
    return null;
  }

  function cameraAspect() { return W / H; }

  function poseFor(name) {
    var p = PRESETS[name] || PRESETS.hero;
    var narrow = (window.innerWidth <= 900);
    var fitW = p.fitW * (narrow ? (p.mScale || 0.75) : 1);
    var fitH = p.fitH * (narrow ? 0.86 : 1);
    var dir = new THREE.Vector3(p.dir[0], p.dir[1], p.dir[2]).normalize();
    var target = new THREE.Vector3(p.target[0], p.target[1], p.target[2]);
    var vFov = THREE.MathUtils.degToRad(camera.fov);
    var tanV = Math.tan(vFov / 2);
    var tanH = tanV * cameraAspect();
    var dW = (fitW / 2) / tanH * 1.06;
    var dH = (fitH / 2) / tanV * 1.06;
    var dist = Math.max(dW, dH);
    return { pos: target.clone().add(dir.multiplyScalar(dist)), target: target };
  }

  /* ------------------------------------------------------------- ghost (내부 아키텍처) */
  function setGhost(on) {
    shellMats.forEach(function (m) {
      if (!m.userData._orig) {
        m.userData._orig = { opacity: m.opacity, transparent: m.transparent, depthWrite: m.depthWrite };
      }
      var o = m.userData._orig;
      if (on) {
        m.transparent = true;
        m.opacity = Math.min(o.opacity, 0.09);
        m.depthWrite = false;
      } else {
        m.transparent = o.transparent;
        m.opacity = o.opacity;
        m.depthWrite = o.depthWrite;
      }
      m.needsUpdate = true;
    });
  }

  /* ------------------------------------------------------------- dual mix */
  function applyDualMix(m) {
    dualMix = m;
    unitA.position.x = UNIT_X_DUAL * m;
    unitB.position.x = -UNIT_X_DUAL;
    unitB.visible = m > 0.002;
    dualGroup.visible = m > 0.97;
  }

  /* ------------------------------------------------------------- presets */
  function setPreset(name, instant) {
    if (!PRESETS[name]) name = 'hero';
    var prev = currentPreset;
    currentPreset = name;
    hero3d.setAttribute('data-preset', name);

    var pose = poseFor(name);
    if (instant || reducedMotion) {
      camera.position.copy(pose.pos);
      controls.target.copy(pose.target);
      tween = null;
      controls.update();
    } else {
      tween = {
        t0: performance.now(), dur: 1000,
        fromPos: camera.position.clone(), toPos: pose.pos,
        fromTarget: controls.target.clone(), toTarget: pose.target
      };
    }

    // 내부 아키텍처 모드
    if (name === 'inner') {
      if (prev !== 'inner') setGhost(true);
    } else if (prev === 'inner') {
      setGhost(false);
    }
    innerGroup.visible = (name === 'inner');

    // 듀얼 모드
    var wantDual = (name === 'dual') ? 1 : 0;
    if (instant || reducedMotion) {
      dualTween = null;
      applyDualMix(wantDual);
    } else if (dualMix !== wantDual) {
      dualTween = { t0: performance.now(), dur: 850, from: dualMix, to: wantDual };
    }

    // 포트 상호작용은 후면 프리셋에서만
    if (name !== 'rear') {
      setPinned(null, true);
      hoverId = null;
      canvas.classList.remove('is-hover');
      highlight.visible = false;
      hideTip();
    }

    syncPresetButtons();
    window.dispatchEvent(new CustomEvent('mc3d:preset', { detail: { preset: name } }));
  }

  function syncPresetButtons() {
    var btns = document.querySelectorAll('#presetBar .preset[data-preset]');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-preset') === currentPreset;
      btns[i].classList.toggle('is-active', on);
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }

  function setAutoRotate(on) {
    autoRotate = !!on;
    controls.autoRotate = autoRotate && currentPreset === 'hero';
    window.dispatchEvent(new CustomEvent('mc3d:auto', { detail: { on: autoRotate } }));
  }

  /* ------------------------------------------------------------- port tooltip */
  function placeTip() {
    if (!tip || !tipId) return;
    var pl = portLocal[tipId];
    if (!pl) return;
    tmpV.copy(pl);
    unitA.localToWorld(tmpV);
    tmpV.project(camera);
    var x = (tmpV.x * 0.5 + 0.5) * W;
    var y = (-tmpV.y * 0.5 + 0.5) * H;
    var half = (tip.offsetWidth || 300) / 2;
    x = clamp(x, half + 10, W - half - 10);
    var ty = y - 10;
    var minTop = (tip.offsetHeight || 180) + 40;
    if (ty < minTop) ty = Math.min(H - 20, y + (tip.offsetHeight || 180) + 90);
    tip.style.left = x.toFixed(1) + 'px';
    tip.style.top = ty.toFixed(1) + 'px';
  }

  function showTip(id, pinned) {
    var p = portById(id);
    if (!p || !tip) return;
    tipId = id;
    ptName.textContent = p.name;
    ptChip.textContent = p.chip;
    ptDesc.textContent = p.desc;
    ptNote.textContent = p.note || '';
    ptNote.style.display = p.note ? '' : 'none';
    tip.classList.toggle('is-pinned', !!pinned);
    tip.classList.add('is-on');
    // 하이라이트 프레임
    highlight.visible = true;
    highlight.position.set(-p.px, p.y, -(DIM.d / 2) - 0.62);
    highlight.scale.set(p.w + 0.34, p.h + 0.34, 0.28);
    placeTip();
  }

  function hideTip() {
    tipId = null;
    if (tip) { tip.classList.remove('is-on'); tip.classList.remove('is-pinned'); }
    highlight.visible = false;
  }

  function setPinned(id, silent) {
    var prev = pinnedId;
    pinnedId = id || null;
    if (!silent) {
      if (pinnedId) showTip(pinnedId, true);
      else if (hoverId) showTip(hoverId, false);
      else hideTip();
    }
    if (prev !== pinnedId) {
      window.dispatchEvent(new CustomEvent('mc3d:port', { detail: { id: pinnedId } }));
    }
  }

  /* ------------------------------------------------------------- pointer events */
  function setNdcFromEvent(ev) {
    var r = canvas.getBoundingClientRect();
    ndc.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
    ndc.y = -((ev.clientY - r.top) / r.height) * 2 + 1;
  }
  function pickPort(ev) {
    if (currentPreset !== 'rear' || isFallback) return null;
    setNdcFromEvent(ev);
    raycaster.setFromCamera(ndc, camera);
    var hits = raycaster.intersectObjects(hitMeshes, false);
    if (hits && hits.length) return hits[0].object.userData.portId;
    return null;
  }

  var downPos = null;
  canvas.addEventListener('pointerdown', function (ev) {
    downPos = { x: ev.clientX, y: ev.clientY };
  });
  canvas.addEventListener('pointermove', function (ev) {
    if (currentPreset !== 'rear') return;
    var id = pickPort(ev);
    if (id !== hoverId) {
      hoverId = id;
      canvas.classList.toggle('is-hover', !!id);
      if (pinnedId) { /* 고정 중에는 호버로 바꾸지 않음 */ }
      else if (id) showTip(id, false);
      else hideTip();
    } else if (id && !pinnedId) {
      placeTip();
    }
  });
  canvas.addEventListener('pointerleave', function () {
    hoverId = null;
    canvas.classList.remove('is-hover');
    if (!pinnedId) hideTip();
  });
  canvas.addEventListener('pointerup', function (ev) {
    if (currentPreset !== 'rear') return;
    if (downPos && (Math.abs(ev.clientX - downPos.x) > 7 || Math.abs(ev.clientY - downPos.y) > 7)) return; // 드래그
    var id = pickPort(ev);
    if (id) {
      setPinned(pinnedId === id ? null : id);
    } else if (pinnedId) {
      setPinned(null);
    }
  });

  controls.addEventListener('start', function () {
    tween = null;
    userDown = true;
    if (autoRotate && currentPreset === 'hero') setAutoRotate(false);
    canvas.classList.add('is-dragging');
  });
  controls.addEventListener('end', function () {
    userDown = false;
    canvas.classList.remove('is-dragging');
  });

  /* ------------------------------------------------------------- resize */
  function resize() {
    var w = hero3d.clientWidth, h = hero3d.clientHeight;
    if (w < 10 || h < 10) return;
    W = w; H = h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    if (tween) {
      var pose = poseFor(currentPreset);
      tween.toPos = pose.pos;
      tween.toTarget = pose.target;
    } else if (!userDown) {
      var s = poseFor(currentPreset);
      camera.position.copy(s.pos);
      controls.target.copy(s.target);
      controls.update();
    }
  }
  if (window.ResizeObserver) {
    new ResizeObserver(function () { resize(); }).observe(hero3d);
  }
  window.addEventListener('resize', resize);

  if (window.IntersectionObserver) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
    }, { threshold: 0.02 }).observe(hero3d);
  }

  /* ------------------------------------------------------------- overlays per frame */
  function updateCallouts() {
    for (var i = 0; i < CALLOUTS.length; i++) {
      var c = CALLOUTS[i];
      if (!c.el) continue;
      var on = false;
      if (c.group === 'inner') on = (currentPreset === 'inner');
      else if (c.group === 'dual') on = (currentPreset === 'dual' && dualMix > 0.97);
      if (!on) { if (c.el.classList.contains('is-on')) c.el.classList.remove('is-on'); continue; }
      tmpV.copy(c.pos).project(camera);
      var sx = (tmpV.x * 0.5 + 0.5) * W;
      var sy = (-tmpV.y * 0.5 + 0.5) * H;
      if (tmpV.z > 1) { c.el.classList.remove('is-on'); continue; }
      var padX = Math.min(110, W * 0.18);
      c.el.style.left = clamp(sx, padX, W - padX).toFixed(1) + 'px';
      c.el.style.top = clamp(sy, 64, H - 96).toFixed(1) + 'px';
      if (!c.el.classList.contains('is-on')) c.el.classList.add('is-on');
    }
  }

  /* ------------------------------------------------------------- main loop */
  var lastNow = performance.now();
  var started = false;

  function tick(now) {
    requestAnimationFrame(tick);
    var dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;
    // 히어로가 실사 쇼케이스 모드면 렌더를 멈춘다(첫 프레임은 준비 표시를 위해 1회 렌더).
    if (hero3d.getAttribute('data-mode') === 'photo' && started) return;
    if (!visible && !tween && !dualTween) return;

    // 카메라 트윈
    if (tween) {
      var k = clamp((now - tween.t0) / tween.dur, 0, 1);
      var e = easeInOut(k);
      camera.position.lerpVectors(tween.fromPos, tween.toPos, e);
      controls.target.lerpVectors(tween.fromTarget, tween.toTarget, e);
      if (k >= 1) tween = null;
    }
    // 듀얼 믹스 트윈
    if (dualTween) {
      var k2 = clamp((now - dualTween.t0) / dualTween.dur, 0, 1);
      applyDualMix(lerp(dualTween.from, dualTween.to, easeInOut(k2)));
      if (k2 >= 1) dualTween = null;
    }

    controls.autoRotate = autoRotate && currentPreset === 'hero' && !tween && !userDown;
    controls.update();

    // 패킷 이동
    var t = now / 1000;
    for (var i = 0; i < packets.length; i++) {
      var pk = packets[i];
      var u = (t * pk.speed + pk.offset) % 1;
      var pt = pk.curve.getPointAt(u);
      pk.mesh.position.copy(pt);
      pk.spr.position.copy(pt);
    }
    // 내부 NVLink 펄스
    if (nvlinkPulse && innerGroup.visible) {
      nvlinkPulse.position.z = Math.sin(t * 1.7) * 1.15;
      nvlinkPulse.material.opacity = 0.55 + 0.4 * Math.sin(t * 5.2);
    }
    // LED / 포트 하이라이트 미세 펄스
    highlightMat.opacity = 0.7 + 0.3 * Math.sin(t * 5);
    if (ledGlowA && ledGlowA.material) ledGlowA.material.opacity = 0.68 + 0.24 * Math.sin(t * 2.1);

    renderer.render(scene, camera);
    updateCallouts();
    if (tipId) placeTip();

    if (!started) {
      started = true;
      docEl.setAttribute('data-mc3d', 'ready');
      window.dispatchEvent(new CustomEvent('mc3d:ready'));
    }
  }

  /* ------------------------------------------------------------- public API */
  api.setPreset = function (name) { setPreset(name, false); };
  api.setPresetInstant = function (name) { setPreset(name, true); };
  api.pauseAutoRotate = function () { setAutoRotate(false); };
  api.setAutoRotate = function (on) { setAutoRotate(on); };
  api.selectPort = function (id) {
    if (id && !portById(id)) return;
    setPinned(id || null);
  };
  api.getPortScreenPos = function (id) {
    if (!portLocal[id]) return null;
    tmpV.copy(portLocal[id]);
    unitA.localToWorld(tmpV);
    tmpV.project(camera);
    var x = (tmpV.x * 0.5 + 0.5) * W;
    var y = (-tmpV.y * 0.5 + 0.5) * H;
    var r = canvas.getBoundingClientRect();
    return { x: r.left + x, y: r.top + y, localX: x, localY: y, w: W, h: H, inView: x >= 0 && x <= W && y >= 0 && y <= H };
  };
  api.getState = function () {
    return {
      ready: started,
      fallback: isFallback,
      preset: currentPreset,
      autoRotate: autoRotate && currentPreset === 'hero',
      autoPref: autoRotate,
      dualMix: Number(dualMix.toFixed(3)),
      innerVisible: innerGroup.visible,
      pinnedPort: pinnedId,
      hoverPort: hoverId,
      tipVisible: !!(tip && tip.classList.contains('is-on')),
      tipTitle: ptName ? ptName.textContent : '',
      canvas: { w: W, h: H },
      camera: { x: Number(camera.position.x.toFixed(2)), y: Number(camera.position.y.toFixed(2)), z: Number(camera.position.z.toFixed(2)) },
      target: { x: Number(controls.target.x.toFixed(2)), y: Number(controls.target.y.toFixed(2)), z: Number(controls.target.z.toFixed(2)) },
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles
    };
  };
  api.worldToClient = function (nx, ny, nz) {
    tmpV.set(nx, ny, nz).project(camera);
    var r = canvas.getBoundingClientRect();
    return { x: r.left + (tmpV.x * 0.5 + 0.5) * W, y: r.top + (-tmpV.y * 0.5 + 0.5) * H };
  };
  api._debug = { scene: scene, renderer: renderer, camera: camera, floorMesh: floorMesh, floorGlow: floorGlow, grid: grid, stageRing: stageRing, unitA: unitA };

  /* ------------------------------------------------------------- boot */
  resize();
  setPreset('hero', true);
  requestAnimationFrame(function (now) { lastNow = now; tick(now); });
})();
