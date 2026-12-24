/* ============================================================================
   H3C LinSeer MegaCube — 페이지 인터랙션 (v1)
   · 헤더 스크롤 상태 · 3D 프리셋 버튼/힌트 · 후면 포트 목록 · 구성 비교 탭
   · 모델 규모 시뮬레이터 · 스토리지 선택기 → 견적 메일(mailto) 자동 구성
   · 스크롤 리빌 · 이메일 복사
   ========================================================================== */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var DATA = window.MC_DATA || { ports: [], storages: [] };
  var MC3D = window.MC3D || {};

  /* ------------------------------------------------------------ header scroll */
  var header = document.querySelector('.site-header');
  function onScroll() {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 12);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ------------------------------------------------------------ 3D preset buttons */
  var HINTS = {
    hero: '드래그로 회전 · 휠/핀치로 확대 · 후면 포트 뷰에서 포트를 클릭하면 상세 설명이 열립니다',
    front: '정면 뷰 — 벌집 통풍 그릴과 전면 LED. 드래그로 자유롭게 회전할 수 있습니다',
    rear: '후면 포트 뷰 — 포트를 클릭하거나 오른쪽 목록에서 선택해 사양을 확인하세요',
    top: '상단/측면 뷰 — 150 × 150 × 50.5 mm, 두께 50.5 mm의 알루미늄 섀시',
    inner: '내부 아키텍처(개념도) — GB10·통합 메모리·ConnectX-7. 실제 회로 배치와 다른 자체 제작 도식입니다',
    dual: '듀얼 200G 클러스터 — 2대를 200G QSFP로 연결(캐스케이드). 이동하는 점은 2×200G 링크의 데이터 패킷을 표현합니다'
  };
  var hintEl = $('#hudHint');
  if (document.documentElement.classList.contains('no-webgl') && hintEl) {
    hintEl.textContent = '이 브라우저에서는 3D 뷰어(WebGL)를 표시할 수 없어 정적 일러스트로 대신합니다';
  }
  var presetBtns = $$('#presetBar .preset[data-preset]');

  presetBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var name = btn.getAttribute('data-preset');
      if (MC3D.setPreset) MC3D.setPreset(name);
      syncPresetUI(name);
    });
  });

  function syncPresetUI(name) {
    presetBtns.forEach(function (b) {
      var on = b.getAttribute('data-preset') === name;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (hintEl && HINTS[name]) hintEl.textContent = HINTS[name];
  }

  window.addEventListener('mc3d:preset', function (e) {
    if (e.detail && e.detail.preset) syncPresetUI(e.detail.preset);
  });

  // 자동 회전 토글
  var autoBtn = $('#autoRotateBtn');
  function syncAutoUI(on) {
    if (!autoBtn) return;
    autoBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    autoBtn.classList.toggle('is-active', !!on);
    var b = autoBtn.querySelector('b');
    if (b) b.textContent = on ? 'ON' : 'OFF';
  }
  if (autoBtn) {
    autoBtn.addEventListener('click', function () {
      var next = autoBtn.getAttribute('aria-pressed') !== 'true';
      if (MC3D.setAutoRotate) MC3D.setAutoRotate(next);
      syncAutoUI(next);
    });
  }
  window.addEventListener('mc3d:auto', function (e) {
    if (e.detail) syncAutoUI(!!e.detail.on);
  });
  // 초기 상태(모션 최소화 환경이면 OFF)
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  syncAutoUI(!reduce);

  // 아키텍처 카드 → 3D 프리셋으로 이동
  var hero3d = $('#hero3d');
  $$('.arch-view').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var name = btn.getAttribute('data-goto-preset');
      if (MC3D.setPreset) MC3D.setPreset(name);
      syncPresetUI(name);
      var target = hero3d || $('#hero');
      if (target && target.scrollIntoView) {
        target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      }
    });
  });

  /* ------------------------------------------------------------ rear port list */
  var portList = $('#portList');
  var portBtns = [];
  function buildPortList() {
    if (!portList) return;
    (DATA.ports || []).forEach(function (p) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'port-btn';
      b.setAttribute('data-port', p.id);
      var label = document.createElement('strong');
      label.textContent = p.name.replace(' 포트 ①', ' ①').replace(' 포트 ②', ' ②');
      var meta = document.createElement('span');
      meta.textContent = p.id === 'qsfp1' || p.id === 'qsfp2' ? '200G' : p.id === 'usbc' ? '4×' : p.id === 'power' ? 'DC' : p.id === 'hdmi' ? '2.1a' : '10G';
      b.appendChild(label); b.appendChild(meta);
      b.addEventListener('click', function () {
        if (MC3D.selectPort) MC3D.selectPort(p.id);
      });
      portList.appendChild(b);
      portBtns.push(b);
    });
  }
  buildPortList();

  window.addEventListener('mc3d:port', function (e) {
    var id = e.detail ? e.detail.id : null;
    portBtns.forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-port') === id);
    });
  });

  /* ------------------------------------------------------------ compare tabs */
  var mode = 'single';
  var tabBtns = $$('.cmp-tab');
  var panels = $$('.cmp-panel');
  var modeNote = $('#cmpModeNote');
  var NOTES = {
    single: '선택: 단일 1대 — 최대 200B 추론 · 128GB 통합 메모리',
    dual: '선택: 듀얼 캐스케이드 2대 — 최대 405B 추론 · 통합 메모리 256GB(128GB × 2)'
  };
  function setMode(m) {
    mode = (m === 'dual') ? 'dual' : 'single';
    tabBtns.forEach(function (t) {
      var on = t.getAttribute('data-mode') === mode;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.setAttribute('tabindex', on ? '0' : '-1');
    });
    panels.forEach(function (p) {
      p.classList.toggle('is-active', p.getAttribute('data-panel') === mode);
    });
    if (modeNote) modeNote.textContent = NOTES[mode];
    updateQuote();
  }
  tabBtns.forEach(function (t) {
    t.addEventListener('click', function () { setMode(t.getAttribute('data-mode')); });
    t.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
        ev.preventDefault();
        setMode(mode === 'single' ? 'dual' : 'single');
        var active = $('.cmp-tab[aria-selected="true"]');
        if (active) active.focus();
      }
    });
  });

  /* ------------------------------------------------------------ model size simulator */
  var slider = $('#modelSize');
  var sizeOut = $('#modelSizeOut');
  var simResult = $('#simResult');
  var simVerdict = $('#simVerdict');
  var simTitle = $('#simTitle');
  var simDesc = $('#simDesc');
  var SIM = [
    {
      max: 70, cls: '', verdict: '단일 기기 가능', title: '단일 MegaCube 1대 구성',
      desc: '단일 기기 최대 200B 추론 범위 안이며, 파인튜닝도 공식 최대 70B 범위에 들어 한 대로 가능한 구간입니다.'
    },
    {
      max: 200, cls: '', verdict: '단일 기기 가능', title: '단일 MegaCube 1대 구성',
      desc: '공식 최대 200B 추론 범위 안입니다. 다만 70B를 넘는 모델의 파인튜닝은 공식 지원 범위(최대 70B)를 넘어섭니다.'
    },
    {
      max: 405, cls: 'is-dual', verdict: '듀얼 캐스케이드 필요', title: 'MegaCube 2대 · 200G 캐스케이드',
      desc: '단일 한계(200B)를 넘어 2대 캐스케이드 구성이 필요합니다. ConnectX-7 200G ×2로 연결해 최대 405B(Llama 3.1 405B 등)까지 공식 지원합니다.'
    },
    {
      max: 500, cls: 'is-over', verdict: '공식 지원 범위 초과', title: '양자화 · 분산 구성 상담 필요',
      desc: 'H3C 공식 최대 지원(405B)을 넘는 규모입니다. 양자화(FP4/FP8 등)·컨텍스트 길이에 따른 구성은 견적 상담에서 확인해 주세요.'
    }
  ];
  function updateSim() {
    if (!slider) return;
    var v = parseInt(slider.value, 10) || 0;
    if (sizeOut) sizeOut.textContent = v + 'B';
    var fill = ((v - 7) / (500 - 7)) * 100;
    slider.style.setProperty('--fill', fill.toFixed(1) + '%');
    var rule = SIM[SIM.length - 1];
    for (var i = 0; i < SIM.length; i++) { if (v <= SIM[i].max) { rule = SIM[i]; break; } }
    simResult.className = 'sim-result ' + rule.cls;
    simVerdict.textContent = rule.verdict;
    simTitle.textContent = rule.title;
    simDesc.textContent = rule.desc;
  }
  if (slider) slider.addEventListener('input', updateSim);

  /* ------------------------------------------------------------ storage configurator + quote mailto */
  var storage = '4TB';
  var storageBtns = $$('.storage-option');
  var quoteSummary = $('#quoteSummary');
  var quoteMailto = $('#quoteMailto');
  var contactMailto = $('#contactMailto');

  function buildMailto() {
    var modeTxt = mode === 'dual' ? '듀얼 캐스케이드 2대 (+ 200G 케이블·트랜시버)' : '단일 1대';
    var subject = '[견적 문의] H3C LinSeer MegaCube 도입 (' + storage + ' NVMe · ' + (mode === 'dual' ? '듀얼 2대' : '단일 1대') + ')';
    var body = [
      '안녕하세요.',
      'H3C LinSeer MegaCube 도입과 견적을 문의드립니다.',
      '',
      '- 희망 구성: H3C LinSeer MegaCube / 스토리지 ' + storage + ' NVMe M.2',
      '- 수량: ' + modeTxt,
      '- 활용 목적: ',
      '- 도입 시기: ',
      '- 설치 장소: ',
      '- 회사/기관: ',
      '- 담당자 연락처: ',
      '',
      '감사합니다.'
    ].join('\n');
    return 'mailto:bw.lee@wasabiot.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }

  function updateQuote() {
    if (quoteSummary) {
      quoteSummary.innerHTML = 'H3C LinSeer MegaCube · <em>' + storage + ' NVMe M.2</em> · <em>' + (mode === 'dual' ? '듀얼 캐스케이드 2대' : '단일 1대') + '</em>';
    }
    var href = buildMailto();
    if (quoteMailto) quoteMailto.setAttribute('href', href);
    if (contactMailto) contactMailto.setAttribute('href', href);
  }

  storageBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      storage = b.getAttribute('data-storage') || storage;
      storageBtns.forEach(function (x) {
        x.setAttribute('aria-checked', x === b ? 'true' : 'false');
      });
      updateQuote();
    });
  });

  /* ------------------------------------------------------------ copy email */
  $$('.copy-mini').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy') || '';
      var done = function () {
        var old = btn.textContent;
        btn.textContent = '복사됨';
        setTimeout(function () { btn.textContent = old; }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done); });
      } else {
        fallbackCopy(text, done);
      }
    });
  });
  function fallbackCopy(text, cb) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      if (cb) cb();
    } catch (e) { /* 무시 */ }
  }

  /* ------------------------------------------------------------ reveal on scroll */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ------------------------------------------------------------ init */
  updateSim();
  setMode('single');
})();
