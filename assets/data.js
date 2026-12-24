/* ============================================================================
   H3C LinSeer MegaCube — 페이지 데이터 (v1 · 2026-12-23)
   · 모든 스펙은 아래 공식 출처 2곳을 교차 확인해 기재 (2026-12-23 확인)
       1) H3C 글로벌(EN): http://www.h3c.com/en/Products_and_Solutions/IntelligentTerminalProducts/MegaCube/
       2) H3C 중국 공식 미니사이트(CN): https://www.h3c.com/cn/pub/minisite/202606/MegaCube/megacube/
   · 영문/중문 표기가 다른 항목은 각주로 병기한다. 임의 가격·미확인 수치는 넣지 않는다.
   · ports[].px : 후면 패널을 뒤에서 바라볼 때 "화면 오른쪽" 방향(+px) 기준 cm 위치.
     (150mm = 15cm, 1 unit = 1cm)
   ========================================================================== */
window.MC_DATA = {
  meta: {
    product: 'H3C LinSeer MegaCube',
    checked: '2026-12-23',
    sources: [
      { label: 'H3C 영문 공식 제품 페이지', url: 'http://www.h3c.com/en/Products_and_Solutions/IntelligentTerminalProducts/MegaCube/' },
      { label: 'H3C 중국 공식 미니사이트', url: 'https://www.h3c.com/cn/pub/minisite/202606/MegaCube/megacube/' }
    ]
  },

  /* ------------------------------ 후면 포트 (3D) ------------------------------ */
  ports: [
    {
      id: 'qsfp1', px: -4.75, y: 0.42, w: 2.5, h: 1.15,
      name: 'QSFP 200G 포트 ①',
      chip: 'ConnectX-7 · 2×200G QSFP · RoCE',
      desc: 'ConnectX-7 스마트 NIC의 200G QSFP 포트입니다. 두 대의 MegaCube를 200G로 직결(캐스케이드)하면 최대 405B 파라미터 모델(Llama 3.1 405B 등) 추론까지 확장합니다.',
      note: '케이블·트랜시버 등 캐스케이드 구성품은 견적 상담에서 확인해 드립니다.'
    },
    {
      id: 'qsfp2', px: -1.95, y: 0.42, w: 2.5, h: 1.15,
      name: 'QSFP 200G 포트 ②',
      chip: 'ConnectX-7 · 2×200G QSFP · RoCE',
      desc: '두 번째 200G QSFP 포트입니다. 2×200G 링크로 두 대를 나란히 연결해 하나의 듀얼 구성으로 사용합니다. RoCE(RDMA over Converged Ethernet)를 지원합니다.',
      note: '듀얼 캐스케이드 시 1·2번 포트를 두 대에 각각 연결합니다.'
    },
    {
      id: 'rj45', px: 0.45, y: 0.42, w: 1.72, h: 1.45,
      name: 'RJ-45 10GbE',
      chip: '1× RJ-45 · 10GbE',
      desc: '10GbE 유선 이더넷 포트입니다. 사내 스위치·NAS에 연결해 128GB 통합 메모리 기반의 로컬 추론 서버를 네트워크에 바로 붙일 수 있습니다.',
      note: ''
    },
    {
      id: 'hdmi', px: 2.05, y: 0.42, w: 1.45, h: 0.66,
      name: 'HDMI 2.1a',
      chip: '1× HDMI 2.1a',
      desc: '영상 출력용 HDMI 2.1a 포트입니다. NVIDIA DGX OS 데스크톱 환경을 모니터에 직접 연결해 개발·검증에 사용합니다.',
      note: ''
    },
    {
      id: 'usbc', px: 3.9, y: 0.42, w: 1.62, h: 0.95,
      name: 'USB Type-C ×4',
      chip: '4× USB Type-C · 최대 40Gb/s',
      desc: '총 4개의 USB Type-C 포트입니다. 고속 외장 스토리지·주변기기를 연결합니다.',
      note: '규격 표기 차이 — 영문 페이지 "USB 4 Type-C", 중국 스펙 표 "USB 3.2 Type-C(최대 40Gb/s)". 출하 사양 확인이 필요한 항목입니다. (각주 ①)'
    },
    {
      id: 'power', px: 5.62, y: 0.42, w: 0.95, h: 0.95,
      name: '전원 입력',
      chip: '전원 어댑터 입력',
      desc: '표준 전원 어댑터를 연결합니다. 별도 랙·데이터센터 없이 책상에서 바로 켤 수 있습니다.',
      note: '소비전력 표기 차이 — 영문 페이지 170W, 중국 미니사이트 240W. 출하 모델·전원 어댑터 기준 확인이 필요합니다. (각주 ③)'
    }
  ],

  /* ------------------------------ 스토리지 구성 ------------------------------ */
  storages: [
    { id: '1tb', label: '1TB', desc: 'NVMe M.2 · 자체 암호화(SED) 지원' },
    { id: '2tb', label: '2TB', desc: 'NVMe M.2 · 자체 암호화(SED) 지원' },
    { id: '4tb', label: '4TB', desc: 'NVMe M.2 · 자체 암호화(SED) 지원' }
  ]
};
