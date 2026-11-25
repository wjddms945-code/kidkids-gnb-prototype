(function () {
  "use strict";

  /*
   * Statistics prototype data boundary
   * ----------------------------------
   * This file contains UI-validation mock data only. It is not connected to
   * production analytics, member identity, orders, or payment completion.
   * Purchase counts and conversion rates intentionally remain unavailable.
   */
  const DATA_SOURCE = "prototype-mock";
  const PAYMENT_CONNECTION = "not-connected";
  const EVENT_SCHEMA = Object.freeze({
    eventNames: [
      "page_view", "content_impression", "content_click", "content_use",
      "video_play", "download_click", "program_click",
      "membership_cta_click", "checkout_view", "membership_purchase"
    ],
    fields: [
      "userKey", "sessionId", "contentId", "clipId", "sectionId",
      "contentType", "membershipStatus", "eventName", "eventAt", "source"
    ],
    notes: "userKey must follow the existing privacy and identity policy before connection."
  });

  /*
   * 지표 정의의 단일 원본: i 팝업과 화면설계서(통계·홈)가 이 문구를 그대로 사용합니다.
   * 표시 순서: 정의 → 산출식 → 집계 기준 → 활용
   * 이벤트 수집·결제 API 연동 전이므로 실제 집계 로직은 아직 구현되어 있지 않습니다.
   */
  // METRIC_INFO:START
  const SCOPE = "선택 기간 적용. 방문 시작 회원등급(조회 기간 내 최초 방문 시점의 등급) 필터 적용";
  const SPLIT = "방문 중 로그인하면 로그인 전·후를 구분해 적용";
  const VISIT_TOTAL = "방문(30분 이상 활동이 없으면 종료) × 클립 기준으로 중복 제거. 같은 클립이 한 방문의 여러 섹션에서 발생해도 1회";
  const VISIT_CLIP = `${VISIT_TOTAL}. ${SPLIT}`;
  const VISIT_SECTION = "방문 × 콘텐츠 × 섹션 기준으로 중복 제거. 같은 콘텐츠가 여러 섹션에서 발생하면 섹션별로 각각 반영. 방문 중 로그인하면 로그인 전·후를 구분해 적용";
  const FORCED = "클릭한 카드가 유효 노출 기준에 못 미쳐도 해당 섹션의 노출 1회 인정";
  const USE_RULE = "영상 재생·자료 다운로드·자료 열람·프로그램 이동의 시작을 이용으로 인정(프로그램 이동은 클립 ID가 연결된 프로그램 콘텐츠). 일반 URL 링크 클릭과 클립 ID가 없는 프로그램 원형 메뉴 이동은 제외";
  const CTA_PURCHASE = "CTA 경유 구매(조회 기간 안에 같은 회원 ID로 전용관 CTA를 클릭하고, 그 이후 같은 기간 안에 결제 완료). 로그인 전 CTA 클릭은 연결하지 않음";
  const CREDIT = "7일 안에 여러 클립을 클릭했으면 조건을 만족하는 클립마다 1명씩 중복 인정(분할·마지막 클릭 우선 없음). 같은 클립의 반복 클릭이나 여러 건 구매는 클립당 1명";
  const metric = (title, definition, formula, basis, usage) => Object.freeze({ title, definition, formula, basis: `${basis}. ${SCOPE}`, usage });
  const METRIC_INFO = Object.freeze({
    uv: metric("방문자 수 (UV)", "선택 기간에 멤버십전용관을 방문한 사용자 수", "방문 기록의 사용자 식별값(회원 ID 또는 브라우저 식별값)을 중복 제거한 수", "같은 사용자 식별값은 여러 번 방문해도 1명. 로그인 전 기록(브라우저 식별값)과 로그인 후 기록(회원 ID)은 별도 사용자", "실제 서비스 유입 규모 확인"),
    pv: metric("페이지 조회수 (PV)", "멤버십전용관 페이지가 조회된 총 횟수", "전용관 페이지 조회 기록 건수의 합", "중복 제거 없음. 재방문·새로고침도 각각 1회", "방문자 대비 반복 조회 정도 확인"),
    contentClick: metric("콘텐츠 클릭수", "클립·URL 콘텐츠를 눌러 상세 또는 연결 페이지로 이동한 횟수", "클립(방문 × 클립)과 URL 링크(방문 × 링크 ID)의 중복 제거 클릭 수 합", `같은 콘텐츠를 한 방문의 여러 섹션에서 클릭해도 1회. ${SPLIT}. 섹션 필터를 선택하면 해당 섹션의 클릭만 집계. URL 링크는 콘텐츠 유형 '전체'에서만 포함. 프로그램 원형 메뉴 클릭은 제외(프로그램 메뉴 클릭수로 별도 관리)`, "콘텐츠 관심과 탐색 규모 확인"),
    contentUse: metric("콘텐츠 이용수", "클립의 이용을 시작한 횟수", "이용이 시작된 (방문 × 클립) 조합 수", `${USE_RULE}. ${VISIT_CLIP}. 섹션·콘텐츠 유형 필터 적용`, "클릭 이후 실제 이용 규모 확인"),
    ctaClick: metric("멤버십 CTA 클릭수", "전용관의 멤버십 가입·구매 CTA를 클릭한 발생 횟수", "CTA 클릭 기록 건수의 합", "발생 횟수 기준. 같은 사용자의 반복 클릭도 각각 1회. 전환 퍼널은 사용자 수(중복 제거)", "콘텐츠 이용이 가입·구매 관심으로 이어지는지 확인"),
    checkoutView: metric("결제 페이지 이동수", "전용관 CTA를 통해 결제 페이지에 진입한 발생 횟수", "CTA를 통한 결제 페이지 진입 기록 건수의 합", "발생 횟수 기준. 반복 진입도 각각 1회. CTA를 거치지 않은 결제 페이지 조회는 제외. 전환 퍼널은 사용자 수(중복 제거)", "구매 의도가 결제 단계까지 이어진 규모 확인"),
    purchase: metric("멤버십 구매 완료수", "CTA 경유 구매를 완료한 사용자 수", "CTA 경유 구매를 완료한 회원 ID를 중복 제거한 수", `${CTA_PURCHASE}. 구매가 여러 건이어도 1명. 주문·결제 시스템의 완료 상태 기준이며 조회 시점의 취소·환불 건 제외`, "실제 구매 전환 규모 확인"),
    purchaseConversion: metric("방문 대비 구매 전환율", "방문자 중 멤버십 구매를 완료한 사용자의 비율", "멤버십 구매 완료 사용자 수 ÷ 방문자 수(UV) × 100", "분자는 멤버십 구매 완료수와 같은 CTA 경유 구매 회원 ID. 분자·분모에 같은 조회 기간·방문 시작 회원등급 적용. 취소·환불 제외. 로그인 전 비회원 기록은 회원 ID가 없어 분자에 포함되지 않음. 방문자 수가 0이면 \"-\"", "방문이 실제 구매까지 이어진 정도 확인"),
    impression: metric("노출수", "클립의 콘텐츠 카드가 사용자 화면에 노출된 횟수", "해당 클립이 노출된 (방문 × 클립) 조합 수", `카드 면적의 50% 이상이 1초 이상 보이면 유효 노출. ${FORCED}. ${VISIT_CLIP}`, "클릭의 배경이 되는 노출 규모와 편성 도달 정도 확인"),
    clipClick: metric("클릭수", "클립의 콘텐츠 카드를 눌러 상세로 이동한 횟수", "해당 클립을 클릭한 (방문 × 클립) 조합 수", VISIT_CLIP, "관심이 많은 콘텐츠 확인"),
    ctr: metric("클립별 CTR", "클립 노출 중 클릭으로 이어진 비율", "해당 클립의 클릭수 ÷ 해당 클립의 노출수 × 100", "분자·분모 모두 방문 × 클립 기준. 노출수가 0이면 \"-\"", "노출량과 관계없이 클립의 상대적 관심도 비교"),
    clipUse: metric("이용수", "클립의 이용을 시작한 횟수", "해당 클립의 이용이 시작된 (방문 × 클립) 조합 수", `${USE_RULE}. ${VISIT_CLIP}`, "클릭 이후 실제 이용으로 이어진 콘텐츠 판단"),
    sectionUsers: metric("노출 사용자", "해당 섹션의 콘텐츠를 1개 이상 본 사용자 수", "해당 섹션 노출 기록의 사용자 식별값을 중복 제거한 수", "섹션 안에서 중복 제거. 프로그램 원형 메뉴만 본 사용자는 제외. 여러 섹션을 본 사용자는 각각 포함해 합계가 UV보다 클 수 있음", "섹션이 도달한 사용자 범위 확인"),
    sectionImpression: metric("섹션 콘텐츠 노출수", "섹션의 클립·URL 콘텐츠 카드가 노출된 횟수", "해당 섹션에서 노출된 (방문 × 콘텐츠 × 섹션) 조합 수", `클립·URL 링크 포함, 프로그램 원형 메뉴 제외. ${VISIT_SECTION}. ${FORCED}. 섹션 합계는 전체보다 클 수 있음`, "섹션별 노출 규모 비교"),
    sectionClick: metric("섹션 콘텐츠 클릭수", "섹션의 클립·URL 콘텐츠를 클릭한 횟수", "해당 섹션에서 클릭된 (방문 × 콘텐츠 × 섹션) 조합 수", `클립·URL 링크 포함, 프로그램 원형 메뉴 제외. ${VISIT_SECTION}. 섹션 합계는 콘텐츠 클릭수보다 클 수 있음`, "섹션별 관심 규모 비교"),
    sectionCtr: metric("섹션별 CTR", "섹션의 콘텐츠 노출 중 클릭으로 이어진 비율", "섹션 콘텐츠 클릭수 ÷ 섹션 콘텐츠 노출수 × 100", "클립별 CTR의 평균이 아닌 섹션 합계 기준. 분자·분모 모두 방문 × 콘텐츠 × 섹션 기준. 노출수가 0이면 \"-\"", "노출량이 다른 섹션의 상대적 관심도 비교"),
    sectionUse: metric("섹션 콘텐츠 이용수", "섹션의 카드에서 클립 이용을 시작한 횟수", "해당 섹션에서 이용이 시작된 (방문 × 클립 × 섹션) 조합 수", `${USE_RULE}. 이용은 진입한 카드의 섹션에 반영. ${VISIT_SECTION}`, "실제 이용으로 이어지는 섹션 확인"),
    stageConversion: metric("단계별 전환율", "전환 퍼널의 바로 이전 단계에서 다음 단계로 이동한 사용자 비율", "현재 단계 사용자 수 ÷ 이전 단계 사용자 수 × 100", "각 단계는 사용자 중복 제거이며 이전 단계를 거친 사용자만 순서대로 집계. 지표 카드는 발생 횟수라 값이 다름. 분모가 0이면 \"-\"", "이탈이 크게 발생하는 전환 단계 확인"),
    contribCta: metric("CTA 클릭 (콘텐츠 기여)", "클립 클릭 후 이어진 CTA 클릭의 발생 횟수", "해당 클립 클릭 후 7일 이내에 발생한 CTA 클릭 기록 건수의 합", "같은 사용자 식별값의 조회 기간 안 기록만 연결. 반복 클릭도 각각 1회. 앞서 여러 클립을 클릭했으면 각 클립에 반영해 합계가 멤버십 CTA 클릭수와 다를 수 있음", "가입 관심으로 이어진 콘텐츠 확인"),
    contribCheckout: metric("결제 페이지 이동 (콘텐츠 기여)", "클립 클릭 후 CTA를 통해 결제 페이지에 진입한 발생 횟수", "해당 클립 클릭 후 7일 이내에 발생한 CTA 경유 결제 페이지 진입 기록 건수의 합", "같은 사용자 식별값의 조회 기간 안 기록만 연결. 반복 진입도 각각 1회. CTA를 거치지 않은 조회는 제외. 여러 클립에 중복 반영", "결제 단계까지 이어진 콘텐츠 확인"),
    contribPurchase: metric("구매 완료 (콘텐츠 기여)", "클립을 거쳐 CTA 경유 구매를 완료한 사용자 수", "CTA 경유 구매 중 같은 회원 ID로 클립 클릭 → CTA 클릭 → 결제 완료 순서이고 클립 클릭 후 7일(168시간) 이내에 결제한 회원 ID를 중복 제거한 수", `${CTA_PURCHASE}. 로그인 전 클립 클릭도 연결하지 않음. 취소·환불 제외. ${CREDIT}`, "구매까지 이어진 콘텐츠 확인"),
    contributionRate: metric("구매 전환 기여율", "CTA 경유 구매 완료 사용자 중 해당 클립을 거친 사용자의 비율", "해당 클립의 CTA 경유 기여 구매 사용자 수 ÷ 전체 CTA 경유 구매 완료 사용자 수 × 100", `분자·분모에 같은 조회 기간·방문 시작 회원등급 적용. ${CREDIT}. 따라서 클립별 기여율 합계가 100%를 넘을 수 있음. 분모가 0이면 "-"`, "구매 원인으로 단정하지 않고 구매 흐름에 영향을 준 콘텐츠 비교")
  });
  // METRIC_INFO:END

  const $ = selector => document.querySelector(selector);
  const $$ = selector => Array.from(document.querySelectorAll(selector));
  const number = value => new Intl.NumberFormat("ko-KR").format(value);
  const safe = value => String(value ?? "").replace(/[&<>'"]/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[char]);
  const percent = (value, total) => total ? `${(value / total * 100).toFixed(1)}%` : "-";
  let metricTooltip = null;
  let pinnedInfoButton = null;

  const Engine = window.MembershipStatsEngine;
  const dataset = window.MembershipStatsSample.create();
  const prepared = Engine.prepare(dataset);
  const KPI_DEFINITIONS = Object.freeze([
    { key: "uv", infoKey: "uv", label: "방문자 수 (UV)", unit: "명", subject: "방문자" },
    { key: "pv", infoKey: "pv", label: "페이지 조회수 (PV)", unit: "회", subject: "페이지 조회" },
    { key: "click", infoKey: "contentClick", label: "콘텐츠 클릭수", unit: "회", subject: "콘텐츠 클릭" },
    { key: "use", infoKey: "contentUse", label: "콘텐츠 이용수", unit: "회", subject: "콘텐츠 이용" },
    { key: "cta", infoKey: "ctaClick", label: "멤버십 CTA 클릭수", unit: "회", subject: "CTA 클릭" },
    { key: "checkout", infoKey: "checkoutView", label: "결제 페이지 이동수", unit: "회", subject: "결제 페이지 이동" },
    { key: "purchase", infoKey: "purchase", label: "멤버십 구매 완료수", unit: "명", subject: "구매 완료 사용자" },
    { key: "conversion", infoKey: "purchaseConversion", label: "방문 대비 구매 전환율", unit: "%" }
  ]);
  let view = null; // 현재 적용된 조회 결과

  const dayStart = text => new Date(`${text}T00:00:00`).getTime();
  const shiftDays = (time, days) => { const date = new Date(time); date.setDate(date.getDate() + days); return date.getTime(); };

  // 조회 기간: 시작일 00:00 ~ 종료일 23:59(오늘이면 조회 시점까지)
  function periodOf(startText, endText) {
    return { start: dayStart(startText), end: Math.min(shiftDays(dayStart(endText), 1) - 1, Date.now()), days: Math.round((dayStart(endText) - dayStart(startText)) / 86400000) + 1 };
  }

  // selected: 방문 시작 회원등급 적용 / all: 등급 분포용(회원등급만 전체) / previous: 직전 같은 일수
  function query(filter) {
    const selected = Engine.aggregate(dataset, prepared, filter);
    const all = filter.member === "all" ? selected : Engine.aggregate(dataset, prepared, { ...filter, member: "all" });
    const previousStart = shiftDays(filter.start, -filter.days);
    const previous = previousStart < dataset.firstDay ? null
      : Engine.aggregate(dataset, prepared, { ...filter, start: previousStart, end: shiftDays(filter.end, -filter.days) });
    return { query: filter, selected, all, previous };
  }

  function currentQuery() {
    return {
      ...periodOf($("#statsStartDate").value, $("#statsEndDate").value),
      member: $("#statsMemberFilter").value, section: $("#statsSectionFilter").value, type: $("#statsTypeFilter").value
    };
  }

  /*
   * 회원등급 구분. 통계 화면 전체에서 같은 key/색상(CSS .tier-<key>)을 씁니다.
   * 비회원 구분 수치도 프로토타입 샘플이며, 실제 구분은 이벤트·회원 식별 연동이 필요합니다.
   */
  const MEMBER_TIERS = Object.freeze([
    { key: "multi", label: "멀티회원", short: "멀티" },
    { key: "regular", label: "정회원", short: "정회원" },
    { key: "normal", label: "일반회원", short: "일반" },
    { key: "guest", label: "비회원", short: "비회원" }
  ]);
  const PAID_TIER_KEYS = Object.freeze(["multi", "regular"]);
  const TIER_DATA_IS_SAMPLE = DATA_SOURCE === "prototype-mock";
  let tierTooltip = null;

  const tierMeta = key => MEMBER_TIERS.find(tier => tier.key === key);
  const sumOf = values => values.reduce((total, value) => total + value, 0);

  const availableTierKeys = () => MEMBER_TIERS.map(tier => tier.key);

  function selectedTierKeys(filter) {
    if (filter === "paid") return [...PAID_TIER_KEYS];
    return availableTierKeys().includes(filter) ? [filter] : availableTierKeys();
  }

  function populateMemberFilter() {
    const available = availableTierKeys();
    const options = [{ value: "all", label: "전체" }, ...available.map(key => ({ value: key, label: tierMeta(key).label }))];
    if (PAID_TIER_KEYS.every(key => available.includes(key))) options.push({ value: "paid", label: "유료회원 (멀티·정회원)" });
    $("#statsMemberFilter").innerHTML = options.map(option => `<option value="${safe(option.value)}">${safe(option.label)}</option>`).join("");
  }

  function renderTierLegend() {
    const legend = $("#statsTierLegend");
    const available = availableTierKeys();
    legend.hidden = !available.length;
    if (!available.length) return;
    legend.innerHTML = `<strong>회원등급 분포</strong>${available.map(key => `<span class="stats-tier-legend-item tier-${safe(key)}"><i></i>${safe(tierMeta(key).label)}</span>`).join("")}${TIER_DATA_IS_SAMPLE ? '<em>등급별 수치는 프로토타입 샘플입니다.</em>' : ""}`;
  }

  // 정수 % 표기가 합계 100이 되도록 보정(최대잉여법). 막대 너비는 실제 비율을 그대로 사용합니다.
  function wholePercents(counts) {
    const total = sumOf(counts);
    if (!total) return counts.map(() => 0);
    const raw = counts.map(count => count / total * 100);
    const floors = raw.map(Math.floor);
    let rest = 100 - sumOf(floors);
    raw.map((value, index) => [value - floors[index], index]).sort((a, b) => b[0] - a[0]).forEach(([, index]) => {
      if (rest > 0) { floors[index] += 1; rest -= 1; }
    });
    return floors;
  }

  function tierMarkup(item, selectedKeys, availableKeys) {
    const complete = item.byTier && availableKeys.length && sumOf(availableKeys.map(key => item.byTier[key])) === item.value;
    if (!complete) return { value: number(item.value), html: '<div class="stats-tier-note">회원등급별 데이터 연결 전</div>' };
    const parts = selectedKeys.map(key => ({ key, count: item.byTier[key] }));
    const selectedTotal = sumOf(parts.map(part => part.count));
    if (!selectedTotal) return { value: number(0), html: '<div class="stats-tier-note">해당 회원등급의 데이터가 없습니다</div>' };
    const percents = wholePercents(parts.map(part => part.count));
    const segments = parts.map((part, index) => {
      const tier = tierMeta(part.key);
      const share = (part.count / item.value * 100).toFixed(1);
      const countText = `${number(part.count)}${item.unit}`;
      const shareText = `전체 ${item.subject}의 ${share}%`;
      return `<span class="stats-tier-seg tier-${safe(part.key)}" style="flex-grow:${part.count}" tabindex="0" role="img" aria-label="${safe(`${tier.label} ${countText}, ${shareText}`)}" data-tier-name="${safe(tier.label)}" data-tier-count="${safe(countText)}" data-tier-share="${safe(shareText)}">${percents[index] >= 28 ? `<b>${safe(tier.short)} ${percents[index]}%</b>` : percents[index] >= 10 ? `<b>${percents[index]}%</b>` : ""}</span>`;
    }).join("");
    const values = parts.map(part => `<span>${safe(tierMeta(part.key).short)} <b>${number(part.count)}</b></span>`).join("");
    return { value: number(selectedTotal), html: `<div class="stats-tier"><div class="stats-tier-bar">${segments}</div><div class="stats-tier-values">${values}</div></div>` };
  }

  const kpiValue = (result, key) => key === "conversion" ? result.purchaseConversion : key === "purchase" ? result.purchaseUsers : result[key];

  // 증감: 횟수·사용자 수는 증감률, 전환율은 %p
  function changeText(key) {
    const none = "비교 데이터 없음";
    if (!view.previous) return none;
    if (key === "conversion") {
      const current = view.selected, previous = view.previous;
      if (!previous.uv || !current.uv) return none;
      const difference = (current.purchaseUsers / current.uv - previous.purchaseUsers / previous.uv) * 100;
      return `이전 기간 대비 ${difference > 0 ? "+" : difference < 0 ? "−" : ""}${Math.abs(difference).toFixed(1)}%p`;
    }
    const rate = Engine.changeRate(kpiValue(view.selected, key), kpiValue(view.previous, key));
    return rate === null ? none : `이전 기간 대비 ${rate}`;
  }

  function renderKpis() {
    const availableKeys = availableTierKeys();
    const selectedKeys = selectedTierKeys(view.query.member);
    const head = item => `<div class="stats-kpi-card-head"><span>${safe(item.label)}</span><button class="metric-info-button" type="button" data-metric-info="${safe(item.infoKey)}" aria-label="${safe(item.label)} 설명">i</button></div>`;
    $("#statsKpiGrid").innerHTML = KPI_DEFINITIONS.map(definition => {
      const value = kpiValue(view.selected, definition.key);
      if (value === null) {
        return `<article class="stats-kpi-card pending">${head(definition)}<strong class="stats-kpi-value">연동 준비</strong><div class="stats-tier-note">회원등급별 분석은 결제 데이터 연동 후 제공</div><em class="stats-no-compare">결제 데이터 연결 후 제공</em></article>`;
      }
      if (definition.key === "conversion") {
        return `<article class="stats-kpi-card">${head(definition)}<strong class="stats-kpi-value">${value}</strong><em class="stats-no-compare">${changeText(definition.key)}</em></article>`;
      }
      const tier = tierMarkup({ ...definition, value: kpiValue(view.all, definition.key), byTier: view.all.byTier[definition.key] }, selectedKeys, availableKeys);
      return `<article class="stats-kpi-card">${head(definition)}<strong class="stats-kpi-value">${tier.value}<small>${definition.unit}</small></strong>${tier.html}<em class="stats-no-compare">${changeText(definition.key)}</em></article>`;
    }).join("");
  }

  function createTierTooltip() {
    tierTooltip = document.createElement("div");
    tierTooltip.id = "tierInfoTooltip";
    tierTooltip.className = "tier-info-tooltip";
    tierTooltip.setAttribute("role", "tooltip");
    tierTooltip.hidden = true;
    document.body.appendChild(tierTooltip);
  }

  function showTierTooltip(segment) {
    if (!tierTooltip) return;
    tierTooltip.innerHTML = `<strong>${safe(segment.dataset.tierName)}</strong><span>${safe(segment.dataset.tierCount)}</span><em>${safe(segment.dataset.tierShare)}</em>`;
    tierTooltip.hidden = false;
    tierTooltip.style.visibility = "hidden";
    const rect = segment.getBoundingClientRect();
    const width = tierTooltip.offsetWidth;
    const height = tierTooltip.offsetHeight;
    const left = Math.min(Math.max(12, rect.left + rect.width / 2 - width / 2), window.innerWidth - width - 12);
    const above = rect.top - height - 10;
    tierTooltip.style.left = `${left}px`;
    tierTooltip.style.top = `${above >= 12 ? above : rect.bottom + 10}px`;
    tierTooltip.style.visibility = "visible";
  }

  function hideTierTooltip() {
    if (tierTooltip) tierTooltip.hidden = true;
  }

  const TYPE_LABELS = Object.freeze({ video: "영상", material: "자료", program: "프로그램" });
  const sectionName = id => dataset.sections.find(section => section.id === id)?.name || "-";

  // 클릭이 가장 많은 섹션명 + "외 n" (동률이면 Front 섹션 순서)
  function sectionLabel(row) {
    const counts = row ? [...row.sectionClicks.entries()] : [];
    if (!counts.length) return "-";
    const order = id => dataset.sections.findIndex(section => section.id === id);
    counts.sort((a, b) => b[1] - a[1] || order(a[0]) - order(b[0]));
    return counts.length > 1 ? `${sectionName(counts[0][0])} 외 ${counts.length - 1}` : sectionName(counts[0][0]);
  }

  function contentRow(id) {
    const item = dataset.items[id];
    const row = view.selected.items.get(id);
    const contrib = view.selected.contribution.get(id) || { cta: 0, checkout: 0, buyers: 0 };
    return {
      id, name: item.name, image: item.image, type: TYPE_LABELS[item.type] || "-", section: sectionLabel(row),
      impressions: row?.impressions || 0, clicks: row?.clicks || 0, uses: row?.uses || 0,
      cta: contrib.cta, checkout: contrib.checkout, buyers: contrib.buyers
    };
  }

  const contentLink = item => `<button class="stats-content-link" type="button" data-stats-content="${safe(item.id)}"><img src="${safe(item.image)}" alt="" /><strong>${safe(item.name)}</strong></button>`;
  const emptyRow = (columns, message) => `<tr><td colspan="${columns}" class="empty-state"><strong>${message}</strong></td></tr>`;

  function renderPopular() {
    const rows = Engine.popular(dataset, view.selected, 10).map(row => contentRow(row.id));
    $("#statsPopularBody").innerHTML = rows.length ? rows.map((item, index) => `
      <tr>
        <td><span class="stats-rank ${index < 3 ? "top" : ""}">${index + 1}</span></td>
        <td>${contentLink(item)}</td>
        <td>${safe(item.id)}</td><td>${safe(item.section)}</td><td><span class="stats-type-chip">${safe(item.type)}</span></td>
        <td>${number(item.impressions)}</td><td>${number(item.clicks)}</td><td><span class="stats-ctr">${percent(item.clicks, item.impressions)}</span></td><td>${number(item.uses)}</td>
      </tr>`).join("") : emptyRow(9, "표시할 인기 콘텐츠가 없습니다.");
  }

  function renderSections() {
    const rows = view.selected.sections.filter(row => view.query.section === "all" || row.id === view.query.section);
    $("#statsSectionBody").innerHTML = rows.map(row => `
      <tr><td><strong>${safe(row.name)}</strong></td><td>${number(row.users)}</td><td>${number(row.impressions)}</td><td>${number(row.clicks)}</td><td><span class="stats-ctr">${percent(row.clicks, row.impressions)}</span></td><td>${number(row.uses)}</td></tr>`).join("");
  }

  function renderContribution() {
    const linked = view.selected.purchaseUsers !== null;
    const rows = Engine.contributionRanking(view.selected, 10).map(row => contentRow(row.id));
    $("#statsContributionBody").innerHTML = rows.length ? rows.map(item => `
      <tr><td>${contentLink(item)}</td><td>${safe(item.section)}</td><td>${number(item.cta)}</td><td>${number(item.checkout)}</td><td>${linked ? number(item.buyers) : '<span class="stats-pending-cell">연동 준비</span>'}</td><td>${linked ? percent(item.buyers, view.selected.purchaseUsers) : '<span class="stats-pending-cell">연동 후 제공</span>'}</td></tr>`).join("") : emptyRow(6, "표시할 기여 콘텐츠가 없습니다.");
  }

  function renderFunnel() {
    const funnel = view.selected.funnel;
    const stages = [
      { label: "멤버십전용관 방문", value: funnel.visitors, rate: "기준 단계" },
      { label: "멤버십 CTA 클릭", value: funnel.cta, rate: percent(funnel.cta, funnel.visitors) },
      { label: "결제 페이지 이동", value: funnel.checkout, rate: percent(funnel.checkout, funnel.cta) },
      { label: "멤버십 구매 완료", value: funnel.purchase, rate: funnel.purchase === null ? "결제 연동 후 제공" : percent(funnel.purchase, funnel.checkout), pending: funnel.purchase === null }
    ];
    $("#statsMembershipFunnel").innerHTML = stages.map((stage, index) => `
      <div class="stats-funnel-step ${stage.pending ? "pending" : ""}"><div class="stats-funnel-main"><span>${stage.label}</span><strong>${stage.value === null ? "연동 준비" : `${number(stage.value)}명`}</strong></div><span class="stats-funnel-arrow">${index === stages.length - 1 ? "" : "↓"}</span><span class="stats-funnel-rate">${index === 0 ? stage.rate : `이전 단계 대비 ${stage.rate}`}</span></div>`).join("");
  }

  function points(values, maxValue, width, height, left, top) {
    const innerWidth = width - left - 20;
    const innerHeight = height - top - 34;
    return values.map((value, index) => {
      const x = left + (values.length === 1 ? 0 : innerWidth * index / (values.length - 1));
      const y = top + innerHeight - (value / maxValue * innerHeight);
      return [x, y];
    });
  }

  function pathFor(coords) {
    return coords.map((point, index) => `${index ? "L" : "M"}${point[0].toFixed(1)},${point[1].toFixed(1)}`).join(" ");
  }

  // 선택 기간의 모든 일자 또는 월
  function trendData(granularity) {
    const keyOf = at => {
      const text = localDateString(new Date(at));
      return granularity === "month" ? text.slice(0, 7) : text;
    };
    const buckets = [];
    for (const day = new Date(view.query.start); day.getTime() <= view.query.end; day.setDate(day.getDate() + 1)) {
      const key = keyOf(day.getTime());
      if (!buckets.includes(key)) buckets.push(key);
    }
    const labels = buckets.map(key => granularity === "month" ? `${Number(key.slice(5, 7))}월` : key.slice(5).replace("-", "/"));
    return { buckets, labels, ...Engine.trend(dataset, view.selected, buckets, keyOf) };
  }

  function renderTrend(granularity = "day") {
    const data = trendData(granularity);
    const width = 1000;
    const height = 270;
    const left = 56;
    const top = 18;
    const peak = Math.max(0, ...data.visitor, ...data.click, ...data.use);
    if (!peak) {
      $("#statsTrendChart").innerHTML = '<div class="stats-tier-note">데이터가 없습니다.</div>';
      return;
    }
    const step = Math.max(1, Math.pow(10, Math.floor(Math.log10(peak))) / 2);
    const maximum = Math.max(4, Math.ceil(peak / step) * step);
    const series = [
      ["visitor", data.visitor, "#316be8"],
      ["click", data.click, "#28a08b"],
      ["use", data.use, "#8a5de8"]
    ];
    const grid = Array.from({ length: 5 }, (_, index) => {
      const y = top + (height - top - 34) * index / 4;
      const value = Math.round(maximum * (1 - index / 4));
      return `<line class="stats-chart-grid" x1="${left}" y1="${y}" x2="980" y2="${y}"/><text class="stats-chart-label" x="46" y="${y + 3}" text-anchor="end">${number(value)}</text>`;
    }).join("");
    const every = Math.max(1, Math.ceil(data.labels.length / 10));
    const labelMarkup = data.labels.map((label, index) => {
      const last = index === data.labels.length - 1;
      if (!last && (index % every || data.labels.length - 1 - index < every)) return "";
      const x = left + (924 * index / Math.max(1, data.labels.length - 1));
      return `<text class="stats-chart-label" x="${x}" y="258" text-anchor="middle">${safe(label)}</text>`;
    }).join("");
    const seriesMarkup = series.map(([key, values, color]) => {
      const coords = points(values, maximum, width, height, left, top);
      const line = pathFor(coords);
      const area = `${line} L${coords[coords.length - 1][0]},236 L${coords[0][0]},236 Z`;
      const dots = coords.length > 45 ? "" : coords.map(point => `<circle class="stats-chart-point" cx="${point[0]}" cy="${point[1]}" r="4" fill="${color}"/>`).join("");
      return `<path class="stats-chart-area" d="${area}" fill="${color}"/><path class="stats-chart-line" d="${line}" stroke="${color}" data-series="${key}"/>${dots}`;
    }).join("");
    $("#statsTrendChart").innerHTML = `<svg viewBox="0 0 ${width} ${height}" aria-hidden="true">${grid}${labelMarkup}${seriesMarkup}</svg>`;
  }

  function openDetail(item) {
    if (!item) return;
    const linked = view.selected.purchaseUsers !== null;
    $("#statsDetailThumb").src = item.image;
    $("#statsDetailThumb").alt = `${item.name} 썸네일`;
    $("#statsDetailSection").textContent = `${item.section} · ${item.type}`;
    $("#statsDetailName").textContent = item.name;
    $("#statsDetailClip").textContent = item.id;
    const buyers = linked ? number(item.buyers) : "연동 준비";
    const metrics = [
      ["노출수", number(item.impressions)], ["클릭수", number(item.clicks)], ["CTR", percent(item.clicks, item.impressions)], ["이용수", number(item.uses)],
      ["CTA 클릭", number(item.cta)], ["결제 페이지 이동", number(item.checkout)], ["구매 완료", buyers, !linked], ["구매 전환 기여율", linked ? percent(item.buyers, view.selected.purchaseUsers) : "연동 후 제공", !linked]
    ];
    $("#statsDetailMetrics").innerHTML = metrics.map(([label, value, pending]) => `<div class="stats-detail-metric ${pending ? "pending" : ""}"><span>${label}</span><strong>${value}</strong></div>`).join("");
    const stages = [["노출수", number(item.impressions)], ["클릭수", number(item.clicks)], ["이용수", number(item.uses)], ["CTA 클릭", number(item.cta)], ["결제 페이지 이동", number(item.checkout)], ["구매 완료", buyers, !linked]];
    $("#statsDetailFunnel").innerHTML = stages.map(([label, value, pending]) => `<div class="${pending ? "pending" : ""}"><span>${label}</span><strong>${value}</strong></div>`).join("");
    const backdrop = $("#statsDetailBackdrop");
    backdrop.classList.add("open");
    backdrop.setAttribute("aria-hidden", "false");
  }

  function closeDetail() {
    const backdrop = $("#statsDetailBackdrop");
    backdrop.classList.remove("open");
    backdrop.setAttribute("aria-hidden", "true");
  }

  function localDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function setRange(type) {
    const end = new Date();
    const start = new Date(end);
    if (type === "7d") start.setDate(end.getDate() - 6);
    if (type === "30d") start.setDate(end.getDate() - 29);
    if (type === "month") start.setDate(1);
    if (type === "previous-month") {
      start.setMonth(end.getMonth() - 1, 1);
      end.setDate(0);
    }
    $("#statsStartDate").value = localDateString(start);
    $("#statsEndDate").value = localDateString(end);
    $$('[data-stats-range]').forEach(button => button.classList.toggle("active", button.dataset.statsRange === type));
  }

  // 조회 기간은 최대 1년(종료일의 1년 전 다음 날부터)
  function earliestStart(end) {
    const date = new Date(`${end}T00:00:00`);
    date.setFullYear(date.getFullYear() - 1);
    date.setDate(date.getDate() + 1);
    return localDateString(date);
  }

  function renderAll(granularity) {
    renderKpis();
    renderTrend(granularity || $("[data-stats-granularity].active")?.dataset.statsGranularity || "day");
    renderPopular();
    renderSections();
    renderFunnel();
    renderContribution();
  }

  function resetStatsView() {
    setRange("30d");
    ["#statsMemberFilter", "#statsSectionFilter", "#statsTypeFilter"].forEach(selector => { $(selector).value = "all"; });
    $("#statsResultRange").textContent = "최근 30일";
    $("#statsResultFilter").textContent = "전체 회원 · 전체 섹션 · 전체 유형";
    $$('[data-stats-granularity]').forEach(item => item.classList.toggle("active", item.dataset.statsGranularity === "day"));
    view = query(currentQuery());
    renderAll("day");
  }

  function selectedText(selector) {
    const select = $(selector);
    return select.options[select.selectedIndex].textContent;
  }

  function showPrototypeToast(message) {
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    $("#toastStack").appendChild(toast);
    window.setTimeout(() => toast.remove(), 2600);
  }

  function createMetricTooltip() {
    metricTooltip = document.createElement("div");
    metricTooltip.id = "metricInfoTooltip";
    metricTooltip.className = "metric-info-tooltip";
    metricTooltip.setAttribute("role", "tooltip");
    metricTooltip.hidden = true;
    document.body.appendChild(metricTooltip);
  }

  function positionMetricTooltip(button) {
    const rect = button.getBoundingClientRect();
    const width = metricTooltip.offsetWidth;
    const height = metricTooltip.offsetHeight;
    const gap = 9;
    const left = Math.min(Math.max(12, rect.left + rect.width / 2 - width / 2), window.innerWidth - width - 12);
    const fitsBelow = rect.bottom + gap + height <= window.innerHeight - 12;
    const top = fitsBelow ? rect.bottom + gap : Math.max(12, rect.top - height - gap);
    metricTooltip.style.left = `${left}px`;
    metricTooltip.style.top = `${top}px`;
    metricTooltip.dataset.placement = fitsBelow ? "bottom" : "top";
  }

  function showMetricTooltip(button, pin = false) {
    const info = METRIC_INFO[button.dataset.metricInfo];
    if (!info || !metricTooltip) return;
    if (pin) pinnedInfoButton = button;
    $$(".metric-info-button.is-active").forEach(item => {
      if (item !== button) {
        item.classList.remove("is-active");
        item.setAttribute("aria-expanded", "false");
        item.removeAttribute("aria-describedby");
      }
    });
    const rows = [["정의", info.definition], ["산출식", info.formula], ["집계 기준", info.basis], ["활용", info.usage]];
    metricTooltip.innerHTML = `<strong>${safe(info.title)}</strong><dl>${rows.map(([label, text]) => `<div><dt>${label}</dt><dd>${safe(text)}</dd></div>`).join("")}</dl>`;
    metricTooltip.hidden = false;
    metricTooltip.style.visibility = "hidden";
    positionMetricTooltip(button);
    metricTooltip.style.visibility = "visible";
    button.classList.add("is-active");
    button.setAttribute("aria-expanded", "true");
    button.setAttribute("aria-describedby", metricTooltip.id);
  }

  function hideMetricTooltip(force = false) {
    if (!metricTooltip || (pinnedInfoButton && !force)) return;
    $$(".metric-info-button.is-active").forEach(item => {
      item.classList.remove("is-active");
      item.setAttribute("aria-expanded", "false");
      item.removeAttribute("aria-describedby");
    });
    metricTooltip.hidden = true;
    if (force) pinnedInfoButton = null;
  }

  function applyFilters() {
    const start = $("#statsStartDate").value;
    const end = $("#statsEndDate").value;
    if (!start || !end || start > end || end > localDateString(new Date()) || start < earliestStart(end)) {
      showPrototypeToast("조회 기간을 확인해주세요.");
      return;
    }
    $("#statsResultRange").textContent = `${start.replaceAll("-", ".")} ~ ${end.replaceAll("-", ".")}`;
    $("#statsResultFilter").textContent = `${selectedText("#statsMemberFilter")} · ${selectedText("#statsSectionFilter")} · ${selectedText("#statsTypeFilter")}`;
    // 모든 영역을 같은 조회 결과로 다시 그립니다.
    view = query(currentQuery());
    renderAll();
    showPrototypeToast("샘플 데이터에 조회 조건을 적용했습니다. 실제 데이터 조회는 API 연동 후 동작합니다.");
  }

  function bindEvents() {
    $$('[data-stats-range]').forEach(button => button.addEventListener("click", () => setRange(button.dataset.statsRange)));
    $("#statsSearchBtn").addEventListener("click", applyFilters);
    ["#statsStartDate", "#statsEndDate"].forEach(selector => {
      $(selector).max = localDateString(new Date());
      $(selector).addEventListener("change", () => $$('[data-stats-range]').forEach(button => button.classList.remove("active")));
    });
    // 통계 메뉴에 다시 들어오면 기본 조회 조건 적용
    const statsView = $("#statsManagementView");
    let statsWasHidden = statsView.hidden;
    new MutationObserver(() => {
      if (statsWasHidden && !statsView.hidden) resetStatsView();
      statsWasHidden = statsView.hidden;
    }).observe(statsView, { attributes: true, attributeFilter: ["hidden"] });
    $$('[data-stats-granularity]').forEach(button => button.addEventListener("click", () => {
      $$('[data-stats-granularity]').forEach(item => item.classList.toggle("active", item === button));
      renderTrend(button.dataset.statsGranularity);
    }));
    document.addEventListener("mouseover", event => {
      const tierSegment = event.target.closest?.("[data-tier-name]");
      if (tierSegment) showTierTooltip(tierSegment);
    });
    document.addEventListener("mouseout", event => {
      const tierSegment = event.target.closest?.("[data-tier-name]");
      if (tierSegment && !tierSegment.contains(event.relatedTarget)) hideTierTooltip();
    });
    document.addEventListener("focusin", event => {
      const tierSegment = event.target.closest?.("[data-tier-name]");
      if (tierSegment) showTierTooltip(tierSegment);
    });
    document.addEventListener("focusout", event => {
      if (event.target.closest?.("[data-tier-name]")) hideTierTooltip();
    });
    document.addEventListener("mouseover", event => {
      const infoButton = event.target.closest?.("[data-metric-info]");
      if (infoButton && !pinnedInfoButton) showMetricTooltip(infoButton);
    });
    document.addEventListener("mouseout", event => {
      const infoButton = event.target.closest?.("[data-metric-info]");
      if (infoButton && !pinnedInfoButton && !infoButton.contains(event.relatedTarget)) hideMetricTooltip();
    });
    document.addEventListener("focusin", event => {
      const infoButton = event.target.closest?.("[data-metric-info]");
      if (infoButton && !pinnedInfoButton) showMetricTooltip(infoButton);
    });
    document.addEventListener("focusout", event => {
      const infoButton = event.target.closest?.("[data-metric-info]");
      if (infoButton && !pinnedInfoButton) hideMetricTooltip();
    });
    document.addEventListener("click", event => {
      const infoButton = event.target.closest?.("[data-metric-info]");
      if (infoButton) {
        event.preventDefault();
        if (pinnedInfoButton === infoButton) hideMetricTooltip(true);
        else showMetricTooltip(infoButton, true);
        return;
      }
      if (pinnedInfoButton) hideMetricTooltip(true);
      const contentButton = event.target.closest("[data-stats-content]");
      if (contentButton) openDetail(contentRow(contentButton.dataset.statsContent));
    });
    $("#statsDetailClose").addEventListener("click", closeDetail);
    $("#statsDetailConfirm").addEventListener("click", closeDetail);
    $("#statsDetailBackdrop").addEventListener("click", event => { if (event.target.id === "statsDetailBackdrop") closeDetail(); });
    $("#statsDataInfoBtn").addEventListener("click", () => {
      $$('[data-stats-anchor]').forEach(item => item.classList.toggle("active", item.dataset.statsAnchor === "statsConversion"));
      $("#statsConversion").scrollIntoView({ behavior: "smooth", block: "start" });
    });
    $$('[data-stats-anchor]').forEach(button => button.addEventListener("click", () => {
      $$('[data-stats-anchor]').forEach(item => item.classList.toggle("active", item === button));
      $(`#${button.dataset.statsAnchor}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }));
    window.addEventListener("keydown", event => {
      if (event.key !== "Escape") return;
      if (pinnedInfoButton) hideMetricTooltip(true);
      if ($("#statsDetailBackdrop").classList.contains("open")) closeDetail();
    });
    window.addEventListener("resize", () => { hideMetricTooltip(true); hideTierTooltip(); });
    window.addEventListener("scroll", () => { hideMetricTooltip(true); hideTierTooltip(); }, { passive: true });
  }

  function init() {
    createMetricTooltip();
    createTierTooltip();
    populateMemberFilter();
    renderTierLegend();
    resetStatsView();
    bindEvents();
  }

  // 홈은 통계의 기본 조회 조건(최근 30일·전체)과 같은 결과를 사용합니다.
  function homeSummary() {
    const summary = view;
    const items = [
      ["cta", "멤버십 CTA 클릭수", "회"], ["checkout", "결제 페이지 이동수", "회"],
      ["purchase", "멤버십 구매 완료수", "명"], ["conversion", "방문 대비 구매 전환율", ""]
    ].map(([key, label, unit]) => {
      const value = kpiValue(summary.selected, key);
      const change = changeText(key);
      return Object.freeze({
        key, label, unit,
        value: key === "conversion" && value !== null ? Number.parseFloat(value) : value,
        pending: value === null,
        changeLabel: value === null ? "" : change === "비교 데이터 없음" ? "이전 기간 비교 데이터 없음" : change
      });
    });
    return Object.freeze({
      isSample: DATA_SOURCE === "prototype-mock",
      paymentConnected: PAYMENT_CONNECTION === "connected",
      conversion: Object.freeze(items),
      popular: Object.freeze(Engine.popular(dataset, summary.selected, 5).map(row => contentRow(row.id)))
    });
  }

  init();
  const initialHomeSummary = homeSummary();

  window.MEMBERSHIP_STATS_PROTOTYPE = Object.freeze({
    dataSource: DATA_SOURCE,
    paymentConnection: PAYMENT_CONNECTION,
    eventSchema: EVENT_SCHEMA,
    metricInfo: METRIC_INFO,
    homeSummary: initialHomeSummary,
    dataset
  });

  window.dispatchEvent(new CustomEvent("membership-stats-ready"));
})();
