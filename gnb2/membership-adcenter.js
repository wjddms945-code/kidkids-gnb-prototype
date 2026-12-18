/*
 * 키드키즈몰 광고센터 > 추천 기획전 > 하단 배너 목록 (프로토타입용 샘플 데이터) + 연동 규칙
 *
 * 관리자(membership-admin.js)와 미리보기(membership-admin-preview.js)가 같은 규칙을 쓰도록 공통 모듈로 둡니다.
 * 실제 서비스에서는 이 파일의 SAMPLE과 읽기/쓰기 함수가 광고센터 API 호출로 바뀌고, 아래 규칙(상태 판단, 원본값·개별 수정값 우선순위)만 유지합니다.
 *
 * 연동 대상(광고센터 하단 배너 목록): 배너 고유 ID, 제목, 내용, 배너 이미지, 오픈일, 마감일, 연결 URL, 운영 상태, 갱신일시
 * 연동 제외: 상단 배너 카테고리별 현황, 공급사, 담당 MD, 매출액, 입금일 등 광고센터 내부 관리 항목
 *
 * [프로토타입 전용] 원본 변경 시뮬레이션: 브라우저 콘솔에서 MembershipAdCenter.simulate.change("3409", { title: "새 제목" }) 처럼 호출하면
 * 광고센터 원본이 바뀐 것으로 보고, 연동된 배너가 공통 설정 적용 없이 다음 조회·렌더링부터 자동 반영되는 것을 확인할 수 있습니다.
 *   simulate.change(id, patch) / simulate.end(id) / simulate.remove(id) / simulate.reset()
 */
(function () {
  "use strict";

  const STORAGE_KEY = "kidkids_adcenter_sample_v1";
  const FETCH_DELAY_MS = 320; // 광고센터 조회 지연 시뮬레이션

  // 광고센터 원본 샘플 (운영 상태: 운영중 / 운영종료 / 삭제). 오픈 전·마감 경과는 날짜로 판단합니다.
  const SAMPLE = [
    { id: "1886", title: "만들기&꾸미기 재료", content: "원하는 대로 꾸미고 만드는 우리 반 미술 재료 모음", imageUrl: "이미지/오감퍼포먼스.png", openDate: "2026-01-14", closeDate: "2028-02-29", linkUrl: "/shop/exhibition/1886", status: "운영중", updatedAt: "2026-11-20 10:50:53" },
    { id: "3409", title: "스티커 기획전", content: "붙이고 꾸미는 재미, 스티커 신상품을 한곳에서 만나보세요", imageUrl: "이미지/ChatGPT Image 2026년 9월 9일 오후 03_19_38.png", openDate: "2026-09-29", closeDate: "2026-12-31", linkUrl: "/shop/exhibition/3409", status: "운영중", updatedAt: "2026-10-01 11:41:30" },
    { id: "3511", title: "우리 반 놀이 공간 꾸미기", content: "교실 놀이 코너를 새롭게! 인테리어 교구 특가", imageUrl: "이미지/ChatGPT Image 2026년 9월 9일 오후 03_24_25.png", openDate: "2026-10-13", closeDate: "2027-01-31", linkUrl: "/shop/exhibition/3511", status: "운영중", updatedAt: "2026-10-13 13:50:42" },
    { id: "3621", title: "크리스마스 만들기 모음", content: "트리·리스·카드 만들기 키트를 한 번에 준비하세요", imageUrl: "이미지/ChatGPT Image 2026년 9월 9일 오후 03_17_57.png", openDate: "2026-12-01", closeDate: "2026-12-25", linkUrl: "/shop/exhibition/3621", status: "운영중", updatedAt: "2026-12-01 09:12:08" },
    { id: "3562", title: "겨울방학 교구 특가전", content: "겨울방학 맞이 인기 교구를 특별한 가격으로 만나보세요", imageUrl: "이미지/ChatGPT Image 2026년 9월 9일 오후 03_36_10.png", openDate: "2026-12-20", closeDate: "2027-01-15", linkUrl: "/shop/exhibition/3562", status: "운영중", updatedAt: "2026-12-10 15:30:41" },
    { id: "3598", title: "새 학기 준비 놀이교구전", content: "새 학기 교실 준비, 놀이교구로 한 번에 끝내세요", imageUrl: "이미지/체력 측정 검사.png", openDate: "2027-02-01", closeDate: "2027-03-31", linkUrl: "/shop/exhibition/3598", status: "운영중", updatedAt: "2026-12-12 18:23:10" },
    { id: "3480", title: "핼러윈 파티 꾸미기", content: "교실을 핼러윈 파티장으로! 꾸미기 소품 모음", imageUrl: "이미지/시네마 자동차 극장.png", openDate: "2026-10-15", closeDate: "2026-11-02", linkUrl: "/shop/exhibition/3480", status: "운영종료", updatedAt: "2026-11-03 00:05:12" },
    { id: "3190", title: "가을 운동회 용품전", content: "가을 운동회에 꼭 필요한 용품을 모았어요", imageUrl: "이미지/추석행사 All-in-one.png", openDate: "2026-09-01", closeDate: "2026-10-31", linkUrl: "/shop/exhibition/3190", status: "운영종료", updatedAt: "2026-11-01 00:03:47" },
    { id: "3302", title: "추석 선물 기획전", content: "정성을 전하는 추석 선물 모음", imageUrl: "이미지/달토끼의 떡 방앗간_가로 .png", openDate: "2026-08-20", closeDate: "2026-09-30", linkUrl: "/shop/exhibition/3302", status: "삭제", updatedAt: "2026-09-12 14:20:05" }
  ];

  const STATE_LABEL = { active: "운영중", scheduled: "오픈 예정", ended: "운영 종료", deleted: "삭제" };
  const PERIOD_DEFAULT_START = "00:00";
  const PERIOD_DEFAULT_END = "23:59";

  const clone = value => JSON.parse(JSON.stringify(value));
  const escapeHtml = value => String(value ?? "").replace(/[&<>'"]/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[char]));

  // 한국 시간 기준 "YYYY-MM-DD HH:MM" (문자열 비교로 선후 판단)
  function nowKey() {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date()).reduce((acc, part) => { acc[part.type] = part.value; return acc; }, {});
    return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`;
  }
  function nowStamp() {
    return `${nowKey()}:${String(new Date().getSeconds()).padStart(2, "0")}`;
  }

  // ── 원본 저장소 (localStorage가 막혀 있으면 메모리만 사용) ─────────────────────────
  let memoryStore = null;
  function readStore() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (error) { /* 저장소를 못 읽으면 샘플 사용 */ }
    if (!memoryStore) memoryStore = clone(SAMPLE);
    return memoryStore;
  }
  function writeStore(items) {
    memoryStore = items;
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch (error) { /* 메모리 보관 */ }
    // 같은 화면에서 원본이 바뀐 경우를 알립니다. (다른 탭은 storage 이벤트로 전달)
    try { window.dispatchEvent(new CustomEvent("membership-adcenter-change")); } catch (error) { /* 이벤트 미지원 환경은 다음 렌더링에 반영 */ }
  }

  // ── 조회 ────────────────────────────────────────────────────────────────────
  // 팝업 진입·편집 화면 진입 시 최신 광고센터 데이터를 조회합니다. (응답 시각 fetchedAt 포함)
  function fetchLatest() {
    return new Promise(resolve => {
      setTimeout(() => resolve({ items: clone(readStore()), fetchedAt: nowStamp() }), FETCH_DELAY_MS);
    });
  }
  function list() { return clone(readStore()); }
  function get(id) {
    const found = readStore().find(item => String(item.id) === String(id));
    return found ? clone(found) : null;
  }

  // 운영 상태 판단: 삭제 > 운영 종료(상태값 또는 마감일 경과) > 오픈 예정 > 운영중. 원본이 없으면 삭제로 봅니다.
  function stateOf(item, now = nowKey()) {
    if (!item || item.status === "삭제") return "deleted";
    if (item.status === "운영종료" || now > `${item.closeDate} ${PERIOD_DEFAULT_END}`) return "ended";
    if (now < `${item.openDate} ${PERIOD_DEFAULT_START}`) return "scheduled";
    return "active";
  }
  const sourceState = (id, now) => stateOf(get(id), now);
  // 불러오기 대상: 운영중·오픈 예정만 (운영 종료·삭제 제외)
  const isImportable = (item, now) => ["active", "scheduled"].includes(stateOf(item, now));

  // ── 노출 판단 (관리자 목록·미리보기·Front 공통) ────────────────────────────────────
  // 노출 기간: 직접 등록은 상시/기간 지정, 연동 배너는 원본 기간(source)/기간 지정/상시.
  function scheduleOf(promo) {
    if (promo?.source && promo.displayType === "source") {
      const original = get(promo.source.id);
      return {
        displayType: "period",
        startDate: original?.openDate || "", startTime: original ? PERIOD_DEFAULT_START : "",
        endDate: original?.closeDate || "", endTime: original ? PERIOD_DEFAULT_END : ""
      };
    }
    return promo || {};
  }

  // 노출 조건: ① 노출 ON ② (연동 배너) 원본이 운영 종료·삭제가 아님 ③ 노출 기간 안
  // 노출 OFF는 원본이 바뀌어도 유지되고, 원본 운영 종료·삭제는 개별 노출 기간 설정보다 우선합니다.
  function exposureOf(promo, now = nowKey()) {
    const visible = promo?.common ? promo.common.visible !== false : promo?.visible !== false;
    if (!visible) return { key: "off", label: "비노출", live: false };
    if (promo?.source) {
      const state = sourceState(promo.source.id, now);
      if (state === "deleted") return { key: "ended", label: "원본 삭제", live: false };
      if (state === "ended") return { key: "ended", label: "원본 운영 종료", live: false };
    }
    const schedule = scheduleOf(promo);
    if (schedule.displayType !== "period") return { key: "live", label: "노출 중", live: true };
    if (!schedule.startDate || !schedule.endDate) return { key: "incomplete", label: "기간 미설정", live: false };
    const startAt = `${schedule.startDate} ${schedule.startTime || PERIOD_DEFAULT_START}`;
    const endAt = `${schedule.endDate} ${schedule.endTime || PERIOD_DEFAULT_END}`;
    if (startAt >= endAt) return { key: "incomplete", label: "기간 오류", live: false };
    if (now < startAt) return { key: "scheduled", label: "노출 예정", live: false };
    if (now > endAt) return { key: "ended", label: "종료", live: false };
    return { key: "live", label: "노출 중", live: true };
  }

  // ── 배너 해석: 원본값 + 개별 수정값(overrides) → 화면에 쓰는 값 ─────────────────────────
  // 개별 수정값이 원본값보다 우선이고, 수정하지 않은 항목은 원본을 따라갑니다.
  const OVERRIDE_KEYS = ["title", "content", "imageUrl", "linkUrl"];

  function overriddenKeys(promo) {
    const overrides = promo?.source?.overrides || {};
    return OVERRIDE_KEYS.filter(key => typeof overrides[key] === "string" && overrides[key] !== "");
  }
  // 등록 방식: 직접 등록 / 연동 / 연동·수정 (제목·내용·이미지·URL 수정 또는 노출 기간 직접 지정이 있으면 연동·수정)
  function kindOf(promo) {
    if (!promo?.source) return { key: "direct", label: "직접 등록" };
    const edited = overriddenKeys(promo).length > 0 || promo.displayType !== "source";
    return edited ? { key: "linked-edited", label: "연동·수정" } : { key: "linked", label: "연동" };
  }

  function resolveBanner(promo, now = nowKey()) {
    const common = promo.common || {};
    const kind = kindOf(promo);
    const exposure = exposureOf(promo, now);
    const view = {
      id: promo.id, kind: kind.key, kindLabel: kind.label, exposure,
      openNewWindow: Boolean(common.openNewWindow), visible: common.visible !== false,
      sourceId: "", sourceState: "", sourceStateLabel: "", sourceMissing: false, overridden: {}, original: null
    };
    if (!promo.source) {
      const isImage = promo.bannerType === "image";
      const design = promo.design || {};
      const image = promo.image || {};
      const styles = window.MembershipPromoStyles;
      return Object.assign(view, {
        thumbKind: isImage ? "image" : "gradient",
        imageUrl: isImage ? (image.imageUrl || "") : "",
        gradient: isImage ? "" : (styles ? styles.resolve(design.colorPreset).preset.gradient : "linear-gradient(90deg, #7A3009 0%, #A74706 100%)"),
        badge: isImage ? "" : (design.badge || ""),
        ctaLabel: isImage ? (image.ctaLabel || "") : (design.ctaLabel || ""),
        title: isImage ? (image.title || promo.label || "") : (design.title || ""),
        content: isImage ? (image.subtitle || "") : (design.subtitle || ""),
        linkUrl: common.linkUrl || ""
      });
    }
    const original = get(promo.source.id);
    const overrides = promo.source.overrides || {};
    const pick = key => (typeof overrides[key] === "string" && overrides[key] !== "" ? overrides[key] : (original ? original[key] : ""));
    OVERRIDE_KEYS.forEach(key => { view.overridden[key] = typeof overrides[key] === "string" && overrides[key] !== ""; });
    const state = stateOf(original, now);
    return Object.assign(view, {
      sourceId: String(promo.source.id), sourceState: state, sourceStateLabel: STATE_LABEL[state], sourceMissing: !original, original,
      thumbKind: "image", gradient: "", badge: "", ctaLabel: "",
      title: pick("title") || promo.label || "",
      content: pick("content"),
      imageUrl: pick("imageUrl"),
      linkUrl: pick("linkUrl")
    });
  }

  // ── 카드형 배너 마크업 (관리자 미리보기·미리보기 Front 공통) ───────────────────────────
  // 구성: 썸네일, 제목, 보조문구. tag "a"이면 카드 전체가 연결 URL 링크, "div"이면 이동 없는 미리보기입니다.
  function cardMarkup(view, options = {}) {
    const asLink = options.tag === "a";
    const attrs = asLink ? ` href="${escapeHtml(view.linkUrl || "#")}"${view.openNewWindow ? ' target="_blank" rel="noopener noreferrer"' : ""}` : "";
    const tag = asLink ? "a" : "div";
    const thumb = view.thumbKind === "gradient"
      ? `<div class="promo-card-thumb is-gradient" style="background:${escapeHtml(view.gradient)}">${view.badge ? `<span class="promo-card-badge">${escapeHtml(view.badge)}</span>` : ""}${view.ctaLabel ? `<span class="promo-card-cta">${escapeHtml(view.ctaLabel)} →</span>` : ""}</div>`
      : `<div class="promo-card-thumb">${view.imageUrl ? `<img src="${escapeHtml(view.imageUrl)}" alt="" />` : '<span class="promo-card-empty">이미지 없음</span>'}${view.imageUrl && view.ctaLabel ? `<span class="promo-card-cta is-on-image">${escapeHtml(view.ctaLabel)} →</span>` : ""}</div>`;
    const title = view.title ? escapeHtml(view.title) : '<span class="promo-card-placeholder">제목을 입력해 주세요</span>';
    return `<${tag} class="promo-card"${attrs}>${thumb}<div class="promo-card-body"><strong class="promo-card-title">${title}</strong>${view.content ? `<p class="promo-card-sub">${escapeHtml(view.content)}</p>` : ""}</div></${tag}>`;
  }

  // ── 프로토타입 전용: 원본 변경 시뮬레이션 ───────────────────────────────────────
  const simulate = {
    change(id, patch) {
      const items = clone(readStore());
      const target = items.find(item => String(item.id) === String(id));
      if (!target) return false;
      Object.assign(target, patch || {}, { updatedAt: nowStamp() });
      writeStore(items);
      return true;
    },
    end(id) { return simulate.change(id, { status: "운영종료" }); },
    remove(id) { return simulate.change(id, { status: "삭제" }); },
    reset() { writeStore(clone(SAMPLE)); return true; }
  };

  window.MembershipAdCenter = {
    STORAGE_KEY, STATE_LABEL, OVERRIDE_KEYS, PERIOD_DEFAULT_START, PERIOD_DEFAULT_END,
    fetchLatest, list, get, stateOf, sourceState, isImportable, scheduleOf, exposureOf, overriddenKeys, kindOf, resolveBanner, cardMarkup, nowKey, nowStamp, simulate
  };
})();
