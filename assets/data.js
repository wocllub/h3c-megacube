/* ============================================================================
   H3C LinSeer MegaCube — 페이지 데이터 (v2 · 2026-12-24 실사 반영)
   · 스펙 출처 (교차 확인)
       1) H3C 글로벌(EN): http://www.h3c.com/en/Products_and_Solutions/IntelligentTerminalProducts/MegaCube/
       2) H3C 중국 공식 미니사이트(CN): https://www.h3c.com/cn/pub/minisite/202606/MegaCube/megacube/
       3) H3C Intelligent Terminals 공식 사이트(PINVOU): https://pinvou.com/en/megacube.html · https://pinvou.com/en/specs.html
          — 64GB / 128GB LPDDR5x 통합 메모리 옵션(두 옵션 모두 동일 피크 연산 1 PFLOPS FP4 sparsity · 273 GB/s)
   · 후면 포트 배치·라벨은 2026-12-24 직접 촬영한 실물 사진(38625) 기준.
   · 영문/중문 표기가 다른 항목은 각주로 병기한다. 임의 가격·미확인 수치는 넣지 않는다.
   · ports[].px : 후면 패널을 뒤에서 바라볼 때 "화면 오른쪽" 방향(+px) 기준 cm 위치.
     (150mm = 15cm, 1 unit = 1cm) · y : 패널 중심 기준 위(+)/아래(-) cm · 실사 기준 y = -1.05
   ========================================================================== */
window.MC_DATA = {
  meta: {
    product: 'H3C LinSeer MegaCube',
    checked: '2026-12-24',
    sources: [
      { label: 'H3C 영문 공식 제품 페이지', url: 'http://www.h3c.com/en/Products_and_Solutions/IntelligentTerminalProducts/MegaCube/' },
      { label: 'H3C 중국 공식 미니사이트', url: 'https://www.h3c.com/cn/pub/minisite/202606/MegaCube/megacube/' },
      { label: 'H3C Intelligent Terminals (PINVOU) MegaCube', url: 'https://pinvou.com/en/megacube.html' },
      { label: 'H3C Intelligent Terminals (PINVOU) Technical Specifications', url: 'https://pinvou.com/en/specs.html' }
    ]
  },

  /* ------------------------------ 후면 포트 (실사 38625 좌→우) ------------------------------ */
  ports: [
    {
      id: 'qsfp1', px: 3.19, y: -1.05, w: 1.82, h: 0.92, short: '200G',
      name: 'QSFP 200G 포트 ①',
      chip: 'ConnectX-7 · 2×200G QSFP · RoCE',
      desc: 'ConnectX-7 스마트 NIC의 200G QSFP 포트입니다. 두 대의 MegaCube를 200G로 직결(캐스케이드)하면 128GB 옵션 2대 기준 최대 405B 파라미터 모델(Llama 3.1 405B 등) 추론까지 확장합니다.',
      note: '케이블·트랜시버 등 캐스케이드 구성품은 견적 상담에서 확인해 드립니다.'
    },
    {
      id: 'qsfp2', px: 5.04, y: -1.05, w: 1.82, h: 0.92, short: '200G',
      name: 'QSFP 200G 포트 ②',
      chip: 'ConnectX-7 · 2×200G QSFP · RoCE',
      desc: '두 번째 200G QSFP 포트입니다. 실물 후면 오른쪽 끝에 두 개의 케이지가 나란히 배치되어 있으며, 2×200G 링크로 두 대를 연결해 하나의 듀얼 구성으로 사용합니다. RoCE(RDMA over Converged Ethernet)를 지원합니다.',
      note: '듀얼 캐스케이드 시 1·2번 포트를 두 대에 각각 연결합니다.'
    },
    {
      id: 'rj45', px: 0.65, y: -1.05, w: 1.06, h: 0.82, short: '10G',
      name: 'RJ-45 10GbE',
      chip: '1× RJ-45 · 10GbE',
      desc: '실물 라벨 "10G"가 각인된 10GbE 유선 이더넷 포트입니다. 사내 스위치·NAS에 연결해 통합 메모리 기반의 로컬 추론 서버를 네트워크에 바로 붙일 수 있습니다.',
      note: ''
    },
    {
      id: 'hdmi', px: -1.13, y: -1.05, w: 1.34, h: 0.50, short: '2.1a',
      name: 'HDMI 2.1a',
      chip: '1× HDMI 2.1a',
      desc: '실물 라벨 "HDMI" 아래에 있는 영상 출력 포트입니다. NVIDIA DGX OS 데스크톱 환경을 모니터에 직접 연결해 개발·검증에 사용합니다.',
      note: ''
    },
    {
      id: 'usbc', px: -3.43, y: -1.05, w: 2.30, h: 0.98, short: 'USB 20G·DP ×3',
      name: 'USB 20G / DP Type-C ×3',
      chip: '실물 라벨 기준 · USB 20G · DP(Type-C)',
      desc: '실물 후면에서 위쪽 "USB 20G"·아래쪽 "DP" 브래킷으로 묶인 Type-C 포트 3개입니다. 고속 외장 스토리지·주변기기 연결과 DisplayPort 영상 출력(DP)에 쓰이는 자리로 표기되어 있습니다.',
      note: '공식 EN 스펙은 "USB 4 Type-C (최대 40Gb/s)", CN 스펙은 "USB 3.2 Type-C(최대 40Gb/s)"로 적고 있습니다. 실사 라벨은 USB 20G·DP이며, 포트별 세부 기능은 출하 사양서로 최종 확인이 필요합니다. (각주 ①)'
    },
    {
      id: 'usbc_pwr', px: -4.91, y: -1.05, w: 0.40, h: 0.98, short: '⚡ 전원',
      name: '전원 입력 Type-C (⚡)',
      chip: '전원 전용 Type-C · 실사 라벨 ⚡',
      desc: '실물 후면에서 번개(⚡) 기호가 각인된 Type-C 포트입니다. 전원 어댑터를 연결하는 전원 입력으로 보이며, USB 데이터 포트가 아닙니다.',
      note: '소비전력 표기 차이 — 영문 페이지 170W, 중국 미니사이트 240W. 출하 모델·전원 어댑터 기준 확인이 필요합니다. (각주 ③)'
    },
    {
      id: 'power_btn', px: -5.65, y: -1.05, w: 0.78, h: 1.16, short: '⏻ 버튼',
      name: '전원 버튼',
      chip: '실물 후면 왼쪽 끝 · ⏻ 표기',
      desc: '실물 후면 왼쪽 끝에 있는 검은 캡슐형 전원 버튼입니다. 위쪽에 전원 기호(⏻)가 각인되어 있습니다.',
      note: ''
    }
  ],

  /* ------------------------------ 통합 메모리 옵션 (PINVOU 공식) ------------------------------ */
  memories: [
    { id: '64gb', label: '64GB', desc: '단일 기기로 로컬 AI 시작 · 64GB 2대 연결 구성 가능' },
    { id: '128gb', label: '128GB', desc: '더 큰 모델·긴 컨텍스트에 여유 · 최대 200B 추론(공식)' }
  ],

  /* ------------------------------ 스토리지 구성 ------------------------------ */
  storages: [
    { id: '1tb', label: '1TB', desc: 'NVMe M.2 · 자체 암호화(SED) 지원' },
    { id: '2tb', label: '2TB', desc: 'NVMe M.2 · 자체 암호화(SED) 지원' },
    { id: '4tb', label: '4TB', desc: 'NVMe M.2 · 자체 암호화(SED) 지원' }
  ]
};
