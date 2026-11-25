/*
 * 통계 샘플 데이터(UI 검증용). 실제 방문·결제 기록이 아닙니다.
 * 홈·통계의 모든 수치는 이 방문·이벤트 데이터 하나를 membership-admin-stats-engine.js로 집계한 값입니다.
 * 같은 난수 시드를 사용하며 날짜는 오늘 기준 상대 일자라, 열 때마다 같은 결과가 나옵니다.
 * 결제 데이터는 연결 전이므로 purchases는 null입니다.
 */
(function (root) {
  "use strict";

  const SECTIONS = [
    ["popular", "지금 많이 보는 콘텐츠"], ["autumn", "가을 자연"], ["special-day", "행사"], ["program", "프로그램"],
    ["theme", "추천 테마"], ["outdoor", "바깥놀이"], ["solution", "이달의 놀이"], ["future", "교육부 추천"]
  ].map(([id, name]) => ({ id, name }));

  const clip = (number, name, type, image, sections, appeal) => ({ id: `clip-${number}`, kind: "clip", name, type, image, sections, appeal, available: true });
  const ITEMS = [
    clip(241031, "가을 낙엽 놀이", "material", "이미지/추석행사 All-in-one.png", ["autumn", "popular"], 0.27),
    clip(241044, "추석 행사 All-in-one", "material", "이미지/추석행사 All-in-one.png", ["special-day", "popular"], 0.25),
    clip(241052, "달토끼의 떡 방앗간", "video", "이미지/달토끼의 떡 방앗간_가로 .png", ["theme", "popular"], 0.23),
    clip(241063, "오감 퍼포먼스", "program", "이미지/오감퍼포먼스.png", ["program"], 0.28),
    clip(241078, "우리 반 가을 미술관", "material", "이미지/ChatGPT Image 2026년 9월 9일 오후 03_19_38.png", ["theme"], 0.24),
    clip(241086, "신체 측정 놀이", "program", "이미지/체력 측정 검사.png", ["program", "outdoor"], 0.19),
    clip(241094, "시네마 자동차 극장", "video", "이미지/시네마 자동차 극장.png", ["solution"], 0.22),
    clip(241101, "가을 자연물 수놀이", "material", "이미지/ChatGPT Image 2026년 9월 9일 오후 03_17_57.png", ["autumn"], 0.18),
    clip(241116, "우리 동네 소리 산책", "material", "이미지/ChatGPT Image 2026년 9월 9일 오후 03_36_10.png", ["outdoor"], 0.17),
    clip(241128, "디지털 미래교실", "video", "이미지/ChatGPT Image 2026년 9월 9일 오후 03_24_25.png", ["future"], 0.16),
    clip(241135, "가을 곤충 관찰", "material", "이미지/ChatGPT Image 2026년 9월 9일 오후 03_17_57.png", ["future"], 0.09),
    clip(241142, "낙엽 왕관 만들기", "material", "이미지/ChatGPT Image 2026년 9월 9일 오후 03_19_38.png", ["solution"], 0.08),
    { id: "url-guide", kind: "url", name: "멤버십 이용 안내", sections: ["popular"], appeal: 0.08 },
    { id: "menu-magic-tv", kind: "menu", name: "매직TV", sections: ["program"], appeal: 0.12 },
    { id: "menu-exercise", kind: "menu", name: "튼튼쑥쑥", sections: ["program"], appeal: 0.09 },
    { id: "menu-magic-eye", kind: "menu", name: "매직아이", sections: ["program"], appeal: 0.07 }
  ];
  const SECTION_REACH = { popular: 0.34, autumn: 0.27, "special-day": 0.24, program: 0.22, theme: 0.2, outdoor: 0.17, solution: 0.16, future: 0.13 };

  const DAYS = 90;
  const USERS = 6000;
  const SEED = 20261125;

  function random(seed) {
    let state = seed >>> 0;
    return () => {
      state = (state + 0x6D2B79F5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function create(today = new Date()) {
    const next = random(SEED);
    const nextLogin = random(SEED + 1); // 방문 중 로그인 여부(다른 샘플 값에 영향을 주지 않도록 분리)
    const midnight = offset => new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset).getTime();
    const visits = [];
    for (let user = 0; user < USERS; user++) {
      const roll = next();
      const tier = roll < 0.31 ? "multi" : roll < 0.71 ? "regular" : roll < 0.89 ? "normal" : "guest";
      const visitRoll = next();
      const visitCount = visitRoll < 0.45 ? 1 : visitRoll < 0.75 ? 2 : visitRoll < 0.92 ? 3 : 4;
      for (let n = 0; n < visitCount; n++) {
        const offset = Math.floor(DAYS * Math.pow(next(), 1.12));
        // 모든 샘플 방문은 해당 일자의 첫 1시간 안(오늘은 첫 1분 안)에 두어 조회 시각과 무관하게 집계됩니다.
        const start = midnight(offset) + Math.floor(next() * (offset === 0 ? 40000 : 3000000));
        let clock = start;
        const events = [];
        const push = (t, extra) => { clock += 100; events.push({ t, at: clock, ...extra }); };
        ITEMS.forEach(item => {
          item.sections.forEach(section => {
            const seen = next() < SECTION_REACH[section];
            if (seen) {
              push("impression", { item: item.id, section });
              if (next() < 0.18) push("impression", { item: item.id, section }); // 같은 방문의 재노출
            }
            // 일부 클릭은 유효 노출 기준(50%·1초)을 채우기 전에 발생
            if ((seen && next() < item.appeal) || (!seen && next() < 0.004)) {
              push("click", { item: item.id, section });
              if (next() < 0.12) push("click", { item: item.id, section }); // 같은 방문의 재클릭
              if (item.kind === "clip" && next() < 0.66) {
                push("use", { item: item.id, section });
                if (next() < 0.2) push("use", { item: item.id, section }); // 재생 후 다운로드 등
              }
            }
          });
        });
        if (next() < (tier === "guest" ? 0.1 : tier === "normal" ? 0.12 : 0.035)) {
          push("cta", {});
          if (next() < 0.22) push("cta", {}); // 반복 클릭
          if (next() < 0.46) {
            push("checkout", { viaCta: true });
            if (next() < 0.17) push("checkout", { viaCta: true }); // 반복 진입
          }
        }
        if (next() < 0.015) push("checkout", { viaCta: false }); // CTA를 거치지 않은 결제 페이지 조회
        const visit = {
          browserId: `browser-${user}`,
          memberId: tier === "guest" ? null : `member-${user}`,
          memberTier: tier === "guest" ? null : tier,
          loginAt: null, pageViewsBeforeLogin: 0,
          at: start,
          pageViews: 1 + Math.floor(next() * next() * 6),
          events
        };
        // 회원 방문의 일부는 비로그인으로 시작해 방문 중에 로그인
        if (visit.memberId && events.length > 1 && nextLogin() < 0.07) {
          const split = 1 + Math.floor(nextLogin() * (events.length - 1));
          visit.loginAt = events[split].at;
          visit.pageViews += 1;
          visit.pageViewsBeforeLogin = 1;
        }
        visits.push(visit);
      }
    }
    return {
      source: "prototype-mock",
      firstDay: midnight(DAYS - 1),
      sections: SECTIONS,
      items: Object.fromEntries(ITEMS.map(item => [item.id, item])),
      visits,
      purchases: null
    };
  }

  root.MembershipStatsSample = Object.freeze({ create });
})(typeof window !== "undefined" ? window : globalThis);
