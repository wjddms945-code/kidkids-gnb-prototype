/*
 * 통계 집계 규칙 (홈·통계 화면 공통)
 * ----------------------------------
 * 방문·이벤트 단위 데이터 하나를 받아 모든 화면 수치를 계산합니다.
 * 현재 입력은 membership-admin-stats-sample.js의 샘플이며, 실제 이벤트·결제 데이터는 연결되어 있지 않습니다.
 *
 * - 전체 콘텐츠 성과: 방문 × 콘텐츠(클립 ID·링크 ID·메뉴 ID) 중복 제거
 * - 섹션 성과: 방문 × 콘텐츠 × 섹션 중복 제거
 * - 클릭한 카드에 유효 노출 기록이 없어도 해당 섹션의 노출 1회 인정
 * - 콘텐츠 지표(노출·클릭·이용)는 클립과 URL 링크만 대상. 이용은 클립만
 * - 프로그램 원형 메뉴 클릭은 방문 × 메뉴 ID 기준의 별도 이벤트(콘텐츠 지표에서 제외)
 * - 로그인 전 기록은 비회원(브라우저 식별값), 로그인 후 기록은 회원 ID. 두 기록은 자동 통합하지 않음
 * - 방문 시작 회원등급: 사용자별 조회 기간 내 최초 방문 시점의 등급을 모든 지표에 적용
 */
(function (root) {
  "use strict";

  const DAY = 86400000;
  const PAID_TIERS = ["multi", "regular"];
  const TIERS = ["multi", "regular", "normal", "guest"];
  const CONTRIBUTION_WINDOW = 7 * DAY;

  const ratio = (part, whole) => whole ? `${(part / whole * 100).toFixed(1)}%` : "-";

  /*
   * 방문을 식별 구간으로 나눕니다.
   * visit: { browserId, memberId|null, memberTier, loginAt|null(방문 중 로그인 시각), at, pageViews, pageViewsBeforeLogin, events }
   * - 로그인 전: 비회원(브라우저 식별값) / 로그인 후: 회원 ID와 로그인 시점의 등급
   * - 방문 중복 제거는 식별 구간 단위입니다. 방문 중 로그인하면 전·후가 각각 집계될 수 있습니다.
   */
  function prepare(dataset) {
    const segments = [];
    dataset.visits.forEach((visit, visitId) => {
      const guest = (at, pageViews, events) => ({ visitId, userKey: `browser:${visit.browserId}`, tier: "guest", at, pageViews, events });
      const member = (at, pageViews, events) => ({ visitId, userKey: visit.memberId, tier: visit.memberTier, at, pageViews, events });
      if (!visit.memberId) segments.push(guest(visit.at, visit.pageViews, visit.events));
      else if (!visit.loginAt) segments.push(member(visit.at, visit.pageViews, visit.events));
      else {
        segments.push(guest(visit.at, visit.pageViewsBeforeLogin, visit.events.filter(event => event.at < visit.loginAt)));
        segments.push(member(visit.loginAt, visit.pageViews - visit.pageViewsBeforeLogin, visit.events.filter(event => event.at >= visit.loginAt)));
      }
    });
    return segments.sort((a, b) => a.at - b.at);
  }

  const tierMatches = (tier, filter) => filter === "all" || (filter === "paid" ? PAID_TIERS.includes(tier) : tier === filter);

  /*
   * filter: { start, end (ms, 포함), member, section, type }
   */
  function aggregate(dataset, prepared, filter) {
    const member = filter.member || "all";
    const section = filter.section || "all";
    const type = filter.type || "all";
    const items = dataset.items;

    const period = prepared.filter(visit => visit.at >= filter.start && visit.at <= filter.end);
    const tierByUser = new Map(); // 기간 내 최초 방문 시점의 등급
    period.forEach(visit => { if (!tierByUser.has(visit.userKey)) tierByUser.set(visit.userKey, visit.tier); });
    const visits = period.filter(visit => tierMatches(tierByUser.get(visit.userKey), member));

    const tierCounter = () => Object.fromEntries(TIERS.map(tier => [tier, 0]));
    const byTier = { uv: tierCounter(), pv: tierCounter(), click: tierCounter(), use: tierCounter(), cta: tierCounter(), checkout: tierCounter() };
    const users = new Set();
    const timelines = new Map(); // userKey → { cta: [], checkout: [], clipClicks: [] }
    const total = new Map();     // 방문 × 콘텐츠
    const bySection = new Map(); // 방문 × 콘텐츠 × 섹션
    const matchesContent = event => {
      if (section !== "all" && event.section !== section) return false;
      return type === "all" || (items[event.item].kind === "clip" && items[event.item].type === type);
    };
    const mark = (map, key, base, field) => {
      let row = map.get(key);
      if (!row) { row = { ...base, impression: false, click: false, use: false }; map.set(key, row); }
      row[field] = true;
    };
    let pv = 0, cta = 0, checkout = 0;
    const menuClicks = new Map(); // 방문 × 메뉴 ID → 메뉴 ID

    visits.forEach((visit, index) => {
      const tier = tierByUser.get(visit.userKey);
      if (!users.has(visit.userKey)) { users.add(visit.userKey); byTier.uv[tier] += 1; }
      pv += visit.pageViews;
      byTier.pv[tier] += visit.pageViews;
      let timeline = timelines.get(visit.userKey);
      if (!timeline) { timeline = { cta: [], checkout: [], clipClicks: [] }; timelines.set(visit.userKey, timeline); }

      visit.events.forEach(event => {
        if (event.t === "cta") { cta += 1; byTier.cta[tier] += 1; timeline.cta.push(event.at); return; }
        if (event.t === "checkout") {
          if (!event.viaCta) return; // CTA를 거치지 않은 결제 페이지 조회는 제외
          checkout += 1; byTier.checkout[tier] += 1; timeline.checkout.push(event.at); return;
        }
        const item = items[event.item];
        if (item.kind === "menu") { // 프로그램 원형 메뉴: 콘텐츠 지표와 분리, 섹션·유형 필터 미적용
          if (event.t === "click") menuClicks.set(`${index}|${event.item}`, event.item);
          return;
        }
        if (event.t === "use" && item.kind !== "clip") return;
        if (!matchesContent(event)) return;
        const base = { visit: index, visitId: visit.visitId, item: event.item, section: event.section, tier, userKey: visit.userKey, at: visit.at };
        const fields = event.t === "click" ? ["impression", "click"] : [event.t];
        fields.forEach(field => {
          mark(total, `${index}|${event.item}`, base, field);
          mark(bySection, `${index}|${event.item}|${event.section}`, base, field);
        });
        if (event.t === "click" && item.kind === "clip") timeline.clipClicks.push({ item: event.item, at: event.at });
      });
    });

    const totals = { impression: 0, click: 0, use: 0 };
    const kindClicks = { clip: 0, url: 0 };
    const itemRows = new Map();
    const itemRow = id => {
      let row = itemRows.get(id);
      if (!row) { row = { id, impressions: 0, clicks: 0, uses: 0, sectionClicks: new Map() }; itemRows.set(id, row); }
      return row;
    };
    total.forEach(record => {
      const row = itemRow(record.item);
      if (record.impression) { totals.impression += 1; row.impressions += 1; }
      if (record.click) { totals.click += 1; row.clicks += 1; kindClicks[items[record.item].kind] += 1; byTier.click[record.tier] += 1; }
      if (record.use) { totals.use += 1; row.uses += 1; byTier.use[record.tier] += 1; }
    });

    const sectionRows = new Map(dataset.sections.map(s => [s.id, { id: s.id, name: s.name, users: new Set(), impressions: 0, clicks: 0, uses: 0 }]));
    bySection.forEach(record => {
      const row = sectionRows.get(record.section);
      if (record.impression) { row.impressions += 1; row.users.add(record.userKey); }
      if (record.click) {
        row.clicks += 1;
        const counts = itemRow(record.item).sectionClicks;
        counts.set(record.section, (counts.get(record.section) || 0) + 1);
      }
      if (record.use) row.uses += 1;
    });

    // CTA 경유 구매: 조회 기간 안에 CTA를 클릭한 후 같은 기간 안에 결제를 완료(취소·환불 제외)
    const purchases = dataset.purchases === null ? null
      : dataset.purchases.filter(p => !p.canceled && p.at >= filter.start && p.at <= filter.end);
    let buyers = null;
    if (purchases) {
      buyers = new Map();
      purchases.forEach(purchase => {
        const timeline = timelines.get(purchase.memberId);
        if (!timeline || !timeline.cta.some(at => at <= purchase.at)) return;
        if (!buyers.has(purchase.memberId)) buyers.set(purchase.memberId, []);
        buyers.get(purchase.memberId).push(purchase.at);
      });
    }
    const buyerTiers = tierCounter();
    if (buyers) buyers.forEach((_, key) => { buyerTiers[tierByUser.get(key)] += 1; });

    // 퍼널: 사용자 중복 제거, 이전 단계를 거친 사용자만
    const funnel = { visitors: users.size, cta: 0, checkout: 0, purchase: buyers ? 0 : null };
    const contribution = new Map(); // 클립 → { cta, checkout, buyers }
    timelines.forEach((timeline, userKey) => {
      if (timeline.cta.length) {
        funnel.cta += 1;
        const firstCta = Math.min(...timeline.cta);
        const reached = timeline.checkout.filter(at => at >= firstCta);
        if (reached.length) {
          funnel.checkout += 1;
          const firstCheckout = Math.min(...reached);
          if (buyers && (buyers.get(userKey) || []).some(at => at >= firstCheckout)) funnel.purchase += 1;
        }
      }
      // 기여: 클립 클릭 후 7일 이내. 같은 행동은 클립마다 1번만 반영
      const clicksByClip = new Map();
      timeline.clipClicks.forEach(click => {
        if (!clicksByClip.has(click.item)) clicksByClip.set(click.item, []);
        clicksByClip.get(click.item).push(click.at);
      });
      clicksByClip.forEach((clickTimes, clip) => {
        const within = at => clickTimes.some(c => at >= c && at - c <= CONTRIBUTION_WINDOW);
        const ctaCount = timeline.cta.filter(within).length;
        const checkoutCount = timeline.checkout.filter(within).length;
        // 구매 기여: 클립 클릭 → CTA 클릭 → 결제 완료 순서이며 클릭 후 7일 이내
        const bought = Boolean(buyers) && (buyers.get(userKey) || []).some(paidAt =>
          clickTimes.some(c => paidAt >= c && paidAt - c <= CONTRIBUTION_WINDOW && timeline.cta.some(at => at >= c && at <= paidAt)));
        if (!ctaCount && !checkoutCount && !bought) return;
        const row = contribution.get(clip) || { cta: 0, checkout: 0, buyers: 0 };
        row.cta += ctaCount; row.checkout += checkoutCount; row.buyers += bought ? 1 : 0;
        contribution.set(clip, row);
      });
    });

    // 전체와 섹션 합계의 차이 = 한 방문에서 같은 콘텐츠가 여러 섹션에 반영된 횟수
    const extra = { impression: 0, click: 0, use: 0 };
    const sectionCounts = new Map();
    bySection.forEach(record => {
      const key = `${record.visit}|${record.item}`;
      const count = sectionCounts.get(key) || { impression: 0, click: 0, use: 0 };
      ["impression", "click", "use"].forEach(field => { if (record[field]) count[field] += 1; });
      sectionCounts.set(key, count);
    });
    sectionCounts.forEach(count => ["impression", "click", "use"].forEach(field => { extra[field] += Math.max(0, count[field] - 1); }));

    const byMenu = new Map();
    menuClicks.forEach(id => byMenu.set(id, (byMenu.get(id) || 0) + 1));

    return {
      programMenu: { clicks: menuClicks.size, byMenu },
      uv: users.size, pv, click: totals.click, use: totals.use, impression: totals.impression, cta, checkout,
      purchaseUsers: buyers ? buyers.size : null,
      purchaseConversion: buyers ? ratio(buyers.size, users.size) : null,
      byTier: { ...byTier, purchase: buyers ? buyerTiers : null },
      funnel, kindClicks, extra,
      items: itemRows,
      sections: [...sectionRows.values()].map(row => ({ ...row, users: row.users.size })),
      contribution,
      visits, tierByUser, records: [...total.values()]
    };
  }

  const idNumber = id => Number(String(id).replace(/\D/g, ""));

  // 인기 콘텐츠: 이용 가능한 클립 중 클릭 1건 이상. 클릭 → 이용 → 클립 ID 최신순
  function popular(dataset, result, limit) {
    return [...result.items.values()]
      .filter(row => dataset.items[row.id].kind === "clip" && dataset.items[row.id].available !== false && row.clicks > 0)
      .sort((a, b) => b.clicks - a.clicks || b.uses - a.uses || idNumber(b.id) - idNumber(a.id))
      .slice(0, limit);
  }

  // 기여 콘텐츠: 결제 연동 전에는 CTA 클릭 → 결제 이동 → 클립 ID 최신순
  function contributionRanking(result, limit) {
    const linked = result.purchaseUsers !== null;
    return [...result.contribution.entries()]
      .map(([id, row]) => ({ id, ...row }))
      .filter(row => row.cta > 0)
      .sort((a, b) => (linked ? b.buyers - a.buyers : 0) || b.cta - a.cta || (linked ? 0 : b.checkout - a.checkout) || idNumber(b.id) - idNumber(a.id))
      .slice(0, limit);
  }

  // 일별·월별 추이. 방문자는 구간 안에서 중복 제거
  function trend(dataset, result, buckets, keyOf) {
    const rows = new Map(buckets.map(key => [key, { users: new Set(), clicks: new Set(), uses: new Set() }]));
    result.visits.forEach((visit, index) => {
      const row = rows.get(keyOf(visit.at));
      if (row) row.users.add(visit.userKey);
    });
    const clicks = new Map(buckets.map(key => [key, 0]));
    const uses = new Map(buckets.map(key => [key, 0]));
    result.records.forEach(record => {
      const key = keyOf(record.at);
      if (!clicks.has(key)) return;
      if (record.click) clicks.set(key, clicks.get(key) + 1);
      if (record.use) uses.set(key, uses.get(key) + 1);
    });
    return {
      visitor: buckets.map(key => rows.get(key).users.size),
      click: buckets.map(key => clicks.get(key)),
      use: buckets.map(key => uses.get(key))
    };
  }

  // 증감: (현재값 − 이전값) ÷ 이전값 × 100. 비교할 수 없으면 null
  function changeRate(current, previous) {
    if (previous === null || previous === undefined || previous === 0) return null;
    const value = (current - previous) / previous * 100;
    return `${value > 0 ? "+" : value < 0 ? "−" : ""}${Math.abs(value).toFixed(1)}%`;
  }

  root.MembershipStatsEngine = Object.freeze({ TIERS, PAID_TIERS, ratio, prepare, aggregate, popular, contributionRanking, trend, changeRate });
})(typeof window !== "undefined" ? window : globalThis);
