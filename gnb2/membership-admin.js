(function () {
  "use strict";

  const STORAGE_KEY = "kidkids_membership_curation_v2";
  const LEGACY_STORAGE_KEY = "kidkids_membership_curation_v1";
  const PREVIEW_KEY = "kidkids_membership_preview_v1";
  const URL_EXAMPLE_MIGRATION_KEY = "kidkids_membership_url_example_v1";
  const URL_EXAMPLE_ID = "url-membership-guide";
  const USER_NAME = "김정은";

  const $ = selector => document.querySelector(selector);
  const $$ = selector => Array.from(document.querySelectorAll(selector));
  const clone = value => JSON.parse(JSON.stringify(value));
  const guestService = window.MembershipGuestSettings;

  const layoutThemes = [
    { id: "popular-ranking", label: "인기 순위형", description: "큰 순위 숫자와 가로 영상 카드", cards: 6 },
    { id: "season-masonry", label: "시즌 모자이크형", description: "크기가 다른 이미지 타일 조합", cards: 7 },
    { id: "event-showcase", label: "행사 쇼케이스형", description: "좌측 행사 배너와 우측 6개 카드", cards: 7 },
    { id: "program-circles", label: "프로그램 원형 메뉴형", description: "원형 아이콘 바로가기 메뉴", cards: 9 },
    { id: "art-gallery", label: "명화 갤러리형", description: "가로 이미지 카드 5개 나열", cards: 5 },
    { id: "outdoor-board", label: "바깥놀이 보드형", description: "번호가 있는 텍스트 카드 2단", cards: 8 },
    { id: "monthly-pick", label: "이달 추천 배너형", description: "좌측 CTA 배너와 우측 추천 카드", cards: 5 },
    { id: "future-ranking", label: "미래교육 랭킹형", description: "안내 바와 2열 순위 리스트", cards: 10 }
  ];

  // 하단 프로모션 배경 스타일 11종은 membership-promo-styles.js에서 정의합니다(관리자·전체 미리보기·Front 공통).
  const PromoStyles = window.MembershipPromoStyles;
  const promotionPresets = PromoStyles.presets;
  // 쇼핑몰 광고센터 추천 기획전 연동(샘플 원본 데이터·노출 판단·카드 마크업)은 membership-adcenter.js에서 공통으로 정의합니다.
  const AdCenter = window.MembershipAdCenter;

  const sectionBlueprints = [
    { id: "popular", adminName: "인기 콘텐츠", displayTitle: "지금 많이 보는 콘텐츠", subtitle: "선생님들이 가장 많이 찾는 멤버십 자료예요.", badge: "인기", ctaLabel: "전체 보기", visible: true, layoutTheme: "popular-ranking" },
    { id: "autumn", adminName: "시즌 콘텐츠", displayTitle: "단풍과 은행잎으로 만나는 가을", subtitle: "가을 자연을 활용한 다양한 놀이자료를 만나보세요.", badge: "자료 모음", ctaLabel: "가을 자료 보기", visible: true, layoutTheme: "season-masonry" },
    { id: "special-day", adminName: "행사", displayTitle: "특별한 하루를 만드는 행사", subtitle: "준비는 가볍게, 기억은 오래 남는 행사 자료.", badge: "SPECIAL DAY", ctaLabel: "행사 모음 보기", visible: true, layoutTheme: "event-showcase", featuredTitle: "특별한날-추석", featuredDescription: "명절과 특별한 순간을 다양한 놀이와 활동으로 만나보세요.", featuredCta: "행사 모음 보기", featuredImage: "이미지/추석행사 All-in-one.png" },
    { id: "program", adminName: "프로그램", displayTitle: "프로그램 바로가기", subtitle: "수업에 바로 활용하는 키드키즈 대표 프로그램.", badge: "PROGRAM", ctaLabel: "프로그램 보기", visible: true, layoutTheme: "program-circles" },
    { id: "theme", adminName: "추천 테마", displayTitle: "명화로 즐기는 가을", subtitle: "가을의 색과 자연을 담은 작품을 만나보세요.", badge: "추천 테마", ctaLabel: "테마 더보기", visible: true, layoutTheme: "art-gallery" },
    { id: "outdoor", adminName: "바깥놀이", displayTitle: "오늘 바깥놀이, 뭐 하지?", subtitle: "계절을 느끼며 몸과 마음이 자라는 놀이.", badge: "OUTDOOR", ctaLabel: "놀이 더보기", visible: true, layoutTheme: "outdoor-board" },
    { id: "solution", adminName: "이달의 놀이", displayTitle: "이번 달 놀이 고민, 여기서 끝!", subtitle: "매달 새롭게 만나는 놀이 자료를 확인해보세요.", badge: "MONTHLY PLAY", ctaLabel: "놀이자료 보기", visible: true, layoutTheme: "monthly-pick" },
    { id: "future", adminName: "교육부 추천", displayTitle: "교육부 추천, 미래교육", subtitle: "아이들의 내일을 여는 디지털·AI 교육.", badge: "미래교육", ctaLabel: "추천자료 보기", visible: true, layoutTheme: "future-ranking" }
  ];

  function defaultCategories(monthKey) {
    const seasonName = monthKey === "2026-11" ? "겨울 자연" : "가을 자연";
    return [
      { id: "category-all", label: "전체", targetSectionId: "top", visible: true },
      { id: "category-popular", label: "인기 콘텐츠", targetSectionId: "popular", visible: true },
      { id: "category-season", label: seasonName, targetSectionId: "autumn", visible: true },
      { id: "category-event", label: "행사", targetSectionId: "special-day", visible: true },
      { id: "category-program", label: "프로그램", targetSectionId: "program", visible: true },
      { id: "category-theme", label: "추천 테마", targetSectionId: "theme", visible: true },
      { id: "category-outdoor", label: "바깥놀이", targetSectionId: "outdoor", visible: true },
      { id: "category-monthly", label: "이달의 놀이", targetSectionId: "solution", visible: true },
      { id: "category-future", label: "교육부 추천", targetSectionId: "future", visible: true }
    ];
  }

  function defaultProgramShortcuts() {
    const items = [
      ["매직TV", "NEW", "#bf2d73", "이미지/추석행사 All-in-one.png"],
      ["튼튼쑥쑥", "HOT", "#087b68", "이미지/체력 측정 검사.png"],
      ["매직아이", "", "#6246bd", "이미지/시네마 자동차 극장.png"],
      ["디지털 갤러리", "HOT", "#4057bd", "이미지/ChatGPT Image 2026년 9월 9일 오후 03_19_38.png"],
      ["명화감상", "", "#31589c", "이미지/달토끼의 떡 방앗간_가로 .png"],
      ["유아 인성게임", "NEW", "#dc8f22", "이미지/오감퍼포먼스.png"],
      ["매직TV+", "NEW", "#2c9b98", "이미지/ChatGPT Image 2026년 9월 9일 오후 03_17_57.png"],
      ["신체게임놀이", "", "#7d2e91", "이미지/ChatGPT Image 2026년 9월 9일 오후 03_36_10.png"],
      ["소리펜", "", "#27668d", "이미지/ChatGPT Image 2026년 9월 9일 오후 03_24_25.png"]
    ];
    return items.map(([label, badge, color, icon], index) => ({ id: `program-shortcut-${index + 1}`, label, badge, color, icon, url: `/program/${index + 1}`, visible: true }));
  }

  /*
   * 노출 기간 (히어로 배너·하단 프로모션 공통)
   * - displayType "always": 상시 노출 (시작·종료 일시 없음)
   * - displayType "period": 시작 일시(startDate startTime) ~ 종료 일시(endDate endTime), 한국 시간 기준, 분 단위
   *   종료 시각은 해당 분(예: 18:00)이 끝날 때까지 노출합니다. 종료 시각 기본값 23:59는 종료일 하루 종일 노출입니다.
   * - 시각이 없는 이전 데이터는 시작 00:00 / 종료 23:59로 보아 기존(날짜 기준) 동작과 같습니다.
   * 노출 ON/OFF 토글이 우선합니다. OFF이면 기간과 무관하게 노출하지 않습니다.
   */
  const SCHEDULE_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
  const SCHEDULE_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
  const SCHEDULE_DEFAULT_START_TIME = "00:00";
  const SCHEDULE_DEFAULT_END_TIME = "23:59";

  function normalizeSchedule(item) {
    const isPeriod = item?.displayType === "period";
    return {
      displayType: isPeriod ? "period" : "always",
      startDate: isPeriod && SCHEDULE_DATE_PATTERN.test(item.startDate || "") ? item.startDate : "",
      startTime: isPeriod ? (SCHEDULE_TIME_PATTERN.test(item.startTime || "") ? item.startTime : SCHEDULE_DEFAULT_START_TIME) : "",
      endDate: isPeriod && SCHEDULE_DATE_PATTERN.test(item.endDate || "") ? item.endDate : "",
      endTime: isPeriod ? (SCHEDULE_TIME_PATTERN.test(item.endTime || "") ? item.endTime : SCHEDULE_DEFAULT_END_TIME) : ""
    };
  }

  // 하단 프로모션은 common.visible, 히어로 배너는 visible에 노출 여부를 저장합니다.
  function scheduleVisible(item) {
    return item?.common ? item.common.visible !== false : item?.visible !== false;
  }

  // 현재 한국 시간을 "YYYY-MM-DD HH:MM" 로 반환 (문자열 비교로 선후를 판단)
  function scheduleNowKey() {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
    }).formatToParts(new Date()).reduce((acc, part) => { acc[part.type] = part.value; return acc; }, {});
    return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`;
  }

  function scheduleStatus(item, now = scheduleNowKey()) {
    // 광고센터 연동 배너: 노출 여부 → 원본 운영 종료·삭제 → 노출 기간 순으로 판단합니다(membership-adcenter.js).
    if (item?.source) { const exposure = AdCenter.exposureOf(item, now); return { key: exposure.key, label: exposure.label }; }
    if (!scheduleVisible(item)) return { key: "off", label: "비노출" };
    if (item.displayType !== "period") return { key: "live", label: "노출 중" };
    if (!item.startDate || !item.endDate || !item.startTime || !item.endTime) return { key: "incomplete", label: "기간 미설정" };
    const startAt = `${item.startDate} ${item.startTime}`;
    const endAt = `${item.endDate} ${item.endTime}`;
    if (startAt >= endAt) return { key: "incomplete", label: "기간 오류" };
    if (now < startAt) return { key: "scheduled", label: "노출 예정" };
    if (now > endAt) return { key: "ended", label: "종료" };
    return { key: "live", label: "노출 중" };
  }

  const scheduleDateLabel = value => String(value || "").replace(/-/g, ".");
  const scheduleBoundText = (date, time) => `${scheduleDateLabel(date)} ${time || ""}`.trim();
  const schedulePeriodComplete = item => Boolean(item.startDate && item.endDate && item.startTime && item.endTime);
  const scheduleText = item => {
    const schedule = AdCenter.scheduleOf(item);
    return schedule.displayType === "period"
      ? (schedulePeriodComplete(schedule) ? `${scheduleBoundText(schedule.startDate, schedule.startTime)} ~ ${scheduleBoundText(schedule.endDate, schedule.endTime)}` : "기간 미설정")
      : "상시";
  };

  function defaultHeroBanner(monthKey, index = 0) {
    const winter = monthKey === "2026-11";
    return {
      id: `hero-banner-${index + 1}`,
      label: `히어로 배너 ${index + 1}`,
      title: winter ? "상상력과 배움이 자라는\n11월 멤버십 콘텐츠" : "멤버십 회원만을 위한\n특별한 콘텐츠 공간",
      subtitle: winter ? "깊어가는 가을, 수업과 놀이에 필요한 프리미엄 콘텐츠를 만나보세요." : "수업과 놀이에 필요한 프리미엄 콘텐츠를\n한곳에서 만나보세요.",
      badge: winter ? "NOVEMBER MEMBERSHIP" : "MEMBERS ONLY",
      image: winter ? "1.png" : "이미지/추석행사 All-in-one.png",
      visible: true,
      displayType: "always",
      startDate: "",
      startTime: "",
      endDate: "",
      endTime: ""
    };
  }

  // 광고센터 연동 정보: source = { type, id(원본 배너 ID), linkedAt, overrides(제목·내용·이미지·URL 개별 수정값) }
  function normalizeSource(saved) {
    if (!saved || saved.id === undefined || saved.id === null || saved.id === "") return null;
    const overrides = {};
    AdCenter.OVERRIDE_KEYS.forEach(key => { if (typeof saved.overrides?.[key] === "string" && saved.overrides[key] !== "") overrides[key] = saved.overrides[key]; });
    return { type: "adcenter", id: String(saved.id), linkedAt: saved.linkedAt || "", overrides };
  }

  function defaultPromotion(monthKey) {
    const winter = monthKey === "2026-11";
    return {
      bannerType: "design",
      design: {
        badge: winter ? "겨울 기획전" : "가을 기획전",
        title: winter ? "겨울 준비, 쇼핑몰에서 한 번에" : "가을 준비, 쇼핑몰에서 한 번에",
        subtitle: winter ? "겨울 놀이와 행사에 필요한 상품을 기획전에서 만나보세요." : "가을 놀이와 행사에 필요한 상품을 기획전에서 만나보세요.",
        ctaLabel: winter ? "겨울 기획전 바로가기" : "가을 기획전 바로가기",
        colorPreset: winter ? "navy" : PromoStyles.defaultId
      },
      image: { imageUrl: "", ctaLabel: "바로가기", title: "", subtitle: "" },
      common: { linkUrl: "/shop/exhibition/season", openNewWindow: false, visible: true }
    };
  }

  function normalizePromotion(saved, monthKey) {
    const base = defaultPromotion(monthKey);
    if (!saved) return base;
    if (saved.design || saved.image || saved.common) {
      return {
        bannerType: saved.bannerType === "image" ? "image" : "design",
        design: { ...base.design, ...(saved.design || {}) },
        image: { ...base.image, ...(saved.image || {}) },
        common: { ...base.common, ...(saved.common || {}) }
      };
    }
    return {
      ...base,
      design: {
        ...base.design,
        badge: saved.badge ?? base.design.badge,
        title: saved.title ?? base.design.title,
        subtitle: saved.subtitle ?? base.design.subtitle,
        ctaLabel: saved.ctaLabel ?? base.design.ctaLabel
      },
      common: {
        ...base.common,
        linkUrl: saved.url ?? base.common.linkUrl,
        visible: saved.visible !== false
      }
    };
  }

  /*
   * 하단 프로모션은 히어로 배너처럼 목록(promotions)으로 등록합니다.
   * 이전 버전 호환: 단일 promotion 객체만 저장된 데이터는 목록의 첫 항목으로 옮깁니다.
   * 목록이 빈 배열이면 하단 프로모션을 노출하지 않는 상태로 그대로 유지합니다.
   */
  function normalizePromotions(settings, monthKey, stamp) {
    const source = Array.isArray(settings?.promotions)
      ? settings.promotions
      : [settings?.promotion];
    return source.map((saved, index) => {
      const base = normalizePromotion(saved, monthKey);
      const linked = normalizeSource(saved?.source);
      const schedule = normalizeSchedule(saved);
      if (linked && saved?.displayType === "source") schedule.displayType = "source"; // 원본 기간 연동(연동 배너만)
      return {
        ...base,
        id: saved?.id || `promotion-${index + 1}`,
        label: saved?.label || base.design.badge || `하단 프로모션 ${index + 1}`,
        ...schedule,
        ...(linked ? { source: linked } : {}),
        createdAt: saved?.createdAt || stamp,
        updatedAt: saved?.updatedAt || saved?.createdAt || stamp
      };
    });
  }

  function defaultPageSettings(monthKey) {
    return {
      heroBanners: [defaultHeroBanner(monthKey)],
      categories: defaultCategories(monthKey),
      programShortcuts: defaultProgramShortcuts(),
      promotions: normalizePromotions({ promotion: defaultPromotion(monthKey) }, monthKey, "")
    };
  }

  const clipSeeds = {
    "87021": { id: "87021", title: "가을 낙엽으로 꾸미는 우리 반", displayTitle: "가을 낙엽으로 꾸미는 우리 반", month: 10, topic: "가을", type: "활동지", access: "유료", points: 300, link: "/clip/87021", thumbnail: "이미지/ChatGPT Image 2026년 9월 9일 오후 03_17_57.png", baseThumbnail: "이미지/ChatGPT Image 2026년 9월 9일 오후 03_17_57.png", visible: true, source: "manual" },
    "87022": { id: "87022", title: "숲에서 찾은 가을 색깔", displayTitle: "숲에서 찾은 가을 색깔", month: 10, topic: "가을", type: "영상", access: "무료", points: 0, link: "/clip/87022", thumbnail: "이미지/ChatGPT Image 2026년 9월 9일 오후 03_19_38.png", baseThumbnail: "이미지/ChatGPT Image 2026년 9월 9일 오후 03_19_38.png", visible: true, source: "recommended" },
    "87023": { id: "87023", title: "단풍잎 모양 관찰 카드", displayTitle: "단풍잎 모양 관찰 카드", month: 10, topic: "가을", type: "교수자료", access: "유료", points: 200, link: "/clip/87023", thumbnail: "이미지/ChatGPT Image 2026년 9월 9일 오후 03_24_25.png", baseThumbnail: "이미지/ChatGPT Image 2026년 9월 9일 오후 03_24_25.png", visible: true, source: "manual" },
    "87024": { id: "87024", title: "오늘은 꼬마 숲 탐험대", displayTitle: "오늘은 꼬마 숲 탐험대", month: 10, topic: "자연과 생활", type: "놀이자료", access: "유료", points: 500, link: "/clip/87024", thumbnail: "이미지/ChatGPT Image 2026년 9월 9일 오후 03_36_10.png", baseThumbnail: "이미지/ChatGPT Image 2026년 9월 9일 오후 03_36_10.png", visible: true, source: "recommended" },
    "87025": { id: "87025", title: "달토끼의 떡 방앗간", displayTitle: "달토끼의 떡 방앗간", month: 9, topic: "우리나라", type: "동화", access: "유료", points: 300, link: "/clip/87025", thumbnail: "이미지/달토끼의 떡 방앗간_가로 .png", baseThumbnail: "이미지/달토끼의 떡 방앗간_가로 .png", visible: true, source: "manual" },
    "87026": { id: "87026", title: "추석 행사 All-in-one", displayTitle: "추석 행사 All-in-one", month: 9, topic: "우리나라", type: "행사자료", access: "유료", points: 700, link: "/clip/87026", thumbnail: "이미지/추석행사 All-in-one.png", baseThumbnail: "이미지/추석행사 All-in-one.png", visible: true, source: "recommended" },
    "87027": { id: "87027", title: "오감으로 만나는 가을 열매", displayTitle: "오감으로 만나는 가을 열매", month: 11, topic: "가을", type: "프로그램", access: "무료", points: 0, link: "/clip/87027", thumbnail: "이미지/오감퍼포먼스.png", baseThumbnail: "이미지/오감퍼포먼스.png", visible: true, source: "manual" },
    "87028": { id: "87028", title: "바깥놀이 체력 측정 데이", displayTitle: "바깥놀이 체력 측정 데이", month: 5, topic: "건강과 안전", type: "행사자료", access: "유료", points: 400, link: "/clip/87028", thumbnail: "이미지/체력 측정 검사.png", baseThumbnail: "이미지/체력 측정 검사.png", visible: true, source: "recommended" },
    "87029": { id: "87029", title: "가족과 함께하는 자동차 극장", displayTitle: "가족과 함께하는 자동차 극장", month: 5, topic: "나와 가족", type: "영상", access: "무료", points: 0, link: "/clip/87029", thumbnail: "이미지/시네마 자동차 극장.png", baseThumbnail: "이미지/시네마 자동차 극장.png", visible: false, source: "manual" }
  };
  const clipSeedTaxonomy = {
    "87021": { materialTypeCode: "활동지", materialTypeLabel: "활동지", topicCode: "가을", topicLabel: "가을", memberPolicyCode: "정회원", memberPolicyLabel: "정회원", access: "유료", points: 300 },
    "87022": { materialTypeCode: "활동지", materialTypeLabel: "활동지", topicCode: "가을", topicLabel: "가을", memberPolicyCode: "FREE", memberPolicyLabel: "FREE", access: "무료", points: 0 },
    "87023": { materialTypeCode: "컷&도안", materialTypeLabel: "컷&도안", topicCode: "가을", topicLabel: "가을", memberPolicyCode: "일반(포인트50)", memberPolicyLabel: "일반(포인트50)", access: "포인트", points: 50 },
    "87024": { materialTypeCode: "사진", materialTypeLabel: "사진", topicCode: "동식물과 자연", topicLabel: "동식물과 자연", memberPolicyCode: "멀티회원", memberPolicyLabel: "멀티회원", access: "유료", points: 500 },
    "87025": { materialTypeCode: "애니메이션/동영상", materialTypeLabel: "애니메이션/동영상", topicCode: "우리나라", topicLabel: "우리나라", memberPolicyCode: "정회원", memberPolicyLabel: "정회원", access: "유료", points: 300 },
    "87026": { materialTypeCode: "예문/서식", materialTypeLabel: "예문/서식", topicCode: "우리나라", topicLabel: "우리나라", memberPolicyCode: "멀티회원", memberPolicyLabel: "멀티회원", access: "유료", points: 700 },
    "87027": { materialTypeCode: "오디오클립", materialTypeLabel: "오디오클립", topicCode: "가을", topicLabel: "가을", memberPolicyCode: "FREE", memberPolicyLabel: "FREE", access: "무료", points: 0 },
    "87028": { materialTypeCode: "학습지", materialTypeLabel: "학습지", topicCode: "건강과 안전", topicLabel: "건강과 안전", memberPolicyCode: "정회원", memberPolicyLabel: "정회원", access: "유료", points: 400 },
    "87029": { materialTypeCode: "애니메이션/동영상", materialTypeLabel: "애니메이션/동영상", topicCode: "나와 가족", topicLabel: "나와 가족", memberPolicyCode: "FREE", memberPolicyLabel: "FREE", access: "무료", points: 0 }
  };
  Object.entries(clipSeedTaxonomy).forEach(([id, taxonomy]) => {
    Object.assign(clipSeeds[id], taxonomy, {
      type: taxonomy.materialTypeLabel,
      topic: taxonomy.topicLabel,
      memberPolicy: taxonomy.memberPolicyLabel
    });
  });

  function createUrlLinkExample() {
    const title = "키드키즈 멤버십 이용 안내";
    const thumbnail = defaultLinkThumbnail(title);
    return {
      id: URL_EXAMPLE_ID,
      title,
      displayTitle: title,
      type: "URL 링크",
      access: "바로가기",
      points: 0,
      link: "./kidkidsmembership.html",
      urlThumbnailData: "",
      thumbnail,
      baseThumbnail: thumbnail,
      visible: true,
      openNewWindow: true,
      recommended: false,
      isNew: false,
      source: "url"
    };
  }

  function normalizeContentItem(item) {
    const normalized = { ...clone(clipSeeds[item.id] || {}), ...item };
    normalized.recommended = item.recommended == null ? normalized.source === "recommended" : Boolean(item.recommended);
    normalized.isNew = Boolean(item.isNew);
    return normalized;
  }

  function normalizeThemeItem(item) {
    return normalizeContentItem(item);
  }

  function createThemeGroup(data = {}) {
    const fallbackImage = data.items?.[0]?.thumbnail || "";
    return {
      id: data.id || `theme-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: data.name || "새 놀이 테마",
      image: data.image || fallbackImage,
      subtitle: data.subtitle || "",
      ctaLabel: data.ctaLabel || "테마 전체 보기",
      ctaUrl: data.ctaUrl || "",
      openNewWindow: Boolean(data.openNewWindow),
      visible: data.visible !== false,
      updatedAt: data.updatedAt || nowText(),
      items: (data.items || []).map(normalizeThemeItem)
    };
  }

  function defaultThemeGroups(monthKey, legacyItems = []) {
    const migratedItems = legacyItems.map(normalizeThemeItem);
    const samples = [
      {
        id: `theme-${monthKey}-squirrel`, name: "다람쥐 놀이터", subtitle: "글자·도안·가을 열매",
        ctaLabel: "테마 전체 보기", ctaUrl: "/theme/squirrel-playground", visible: true,
        image: migratedItems[0]?.thumbnail || clipSeeds["87021"].thumbnail,
        items: migratedItems.length ? migratedItems : [clipSeeds["87021"], clipSeeds["87023"], clipSeeds["87024"]]
      },
      {
        id: `theme-${monthKey}-autumn-fruit`, name: "가을 열매 놀이", subtitle: "오감으로 만나는 계절 놀이",
        ctaLabel: "테마 전체 보기", ctaUrl: "/theme/autumn-fruit", visible: true,
        image: clipSeeds["87027"].thumbnail, items: [clipSeeds["87027"], clipSeeds["87022"]]
      },
      {
        id: `theme-${monthKey}-kimchi`, name: "김장 놀이", subtitle: "우리 음식과 문화를 즐기는 놀이",
        ctaLabel: "테마 전체 보기", ctaUrl: "/theme/kimchi-play", visible: true,
        image: clipSeeds["87026"].thumbnail, items: [clipSeeds["87026"], clipSeeds["87025"]]
      }
    ];
    return samples.map((sample, index) => createThemeGroup({ ...sample, updatedAt: index === 0 ? "2026-11-18" : index === 1 ? "2026-11-17" : "2026-11-15" }));
  }

  function seedSections(variant) {
    const sections = sectionBlueprints.map(item => ({ ...clone(item), items: [] }));
    const get = id => sections.find(section => section.id === id);
    const use = ids => ids.map(id => clone(clipSeeds[id]));

    if (variant === "september") {
      get("popular").items = use(["87025", "87026", "87027"]);
      get("special-day").items = use(["87026", "87029"]);
      get("program").items = use(["87027", "87028"]);
      get("theme").items = use(["87025", "87029"]);
    } else if (variant === "october") {
      get("popular").items = [...use(["87021", "87022", "87025", "87027"]), createUrlLinkExample()];
      get("autumn").items = use(["87023", "87024", "87021"]);
      get("special-day").items = use(["87026", "87025", "87029"]);
      get("program").items = use(["87027", "87028"]);
      get("theme").items = use(["87022", "87024", "87026"]);
      get("outdoor").items = use(["87028", "87024"]);
      get("solution").items = use(["87021", "87023"]);
      get("future").items = use(["87022"]);
    } else if (variant === "november") {
      get("autumn").displayTitle = "늦가을 자연이 들려주는 이야기";
      get("autumn").subtitle = "바람과 나뭇잎으로 만나는 11월의 자연 놀이.";
      get("theme").displayTitle = "상상력이 자라는 동화 속 세상";
      get("theme").subtitle = "아이들의 상상을 넓혀주는 이야기 콘텐츠를 만나보세요.";
      get("solution").displayTitle = "11월 놀이 고민, 여기서 끝!";
    }
    return sections;
  }

  function createInitialState() {
    return {
      structureScope: "month",
      months: {
        "2026-09": {
          status: "published",
          pageSettings: defaultPageSettings("2026-09"),
          sections: seedSections("september"),
          modifiedAt: "2026-09-30 17:40",
          modifiedBy: USER_NAME,
          history: [
            { action: "9월 편성 발행", at: "2026-09-30 17:40", by: USER_NAME },
            { action: "콘텐츠 순서 변경", at: "2026-09-30 17:18", by: USER_NAME },
            { action: "추석 행사 자료 추가", at: "2026-09-29 14:06", by: USER_NAME }
          ]
        },
        "2026-10": {
          status: "published",
          pageSettings: defaultPageSettings("2026-10"),
          sections: seedSections("october"),
          modifiedAt: "2026-10-29 16:20",
          modifiedBy: USER_NAME,
          history: [
            { action: "10월 편성 발행", at: "2026-10-29 16:20", by: USER_NAME },
            { action: "‘지금 많이 보는 콘텐츠’ 순서 변경", at: "2026-10-29 16:12", by: USER_NAME },
            { action: "‘숲에서 찾은 가을 색깔’ 썸네일 변경", at: "2026-10-29 15:48", by: USER_NAME }
          ]
        },
        "2026-11": {
          status: "draft",
          pageSettings: defaultPageSettings("2026-11"),
          sections: seedSections("november"),
          modifiedAt: "2026-10-29 16:25",
          modifiedBy: USER_NAME,
          history: [
            { action: "11월 신규 편성 생성", at: "2026-10-29 16:25", by: USER_NAME }
          ]
        }
      }
    };
  }

  const SECTION_BADGES = ["인기", "신규", "추천"];
  const SECTION_BADGE_LIMIT = 2;

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
      if (saved) {
        const normalized = normalizeState(JSON.parse(saved));
        if (!localStorage.getItem(URL_EXAMPLE_MIGRATION_KEY)) {
          const hasUrlItem = Object.values(normalized.months).some(month => month.sections.some(section => section.items.some(item => item.source === "url")));
          const targetMonth = normalized.months["2026-10"] || normalized.months[Object.keys(normalized.months).sort().at(-1)];
          const targetSection = targetMonth?.sections.find(section => section.id === "popular") || targetMonth?.sections[0];
          if (!hasUrlItem && targetSection) {
            targetSection.items.push(createUrlLinkExample());
            localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
          }
          localStorage.setItem(URL_EXAMPLE_MIGRATION_KEY, "1");
        }
        return normalized;
      }
    } catch (error) {
      console.warn("편성 저장 데이터를 불러오지 못했습니다.", error);
    }
    const initialState = normalizeState(createInitialState());
    try { localStorage.setItem(URL_EXAMPLE_MIGRATION_KEY, "1"); } catch (error) { /* 저장소를 사용할 수 없는 환경에서는 기본 예시만 유지 */ }
    return initialState;
  }

  function normalizeCommonSettings(normalized) {
    const monthKeys = Object.keys(normalized.months).sort();
    const referenceMonth = normalized.months["2026-10"] || normalized.months[monthKeys.at(-1)];
    const savedCommon = normalized.commonSettings || {};
    const basePageSettings = clone(savedCommon.pageSettings || referenceMonth.pageSettings);
    const commonModifiedAt = savedCommon.modifiedAt || referenceMonth.modifiedAt || nowText();
    const normalizedHeroBanners = clone(basePageSettings.heroBanners || referenceMonth.pageSettings.heroBanners).map((banner, index) => ({
      ...banner,
      label: banner.label || `히어로 배너 ${index + 1}`,
      ...normalizeSchedule(banner),
      createdAt: banner.createdAt || commonModifiedAt,
      updatedAt: banner.updatedAt || banner.createdAt || commonModifiedAt
    }));
    normalized.commonSettings = {
      pageSettings: {
        ...clone(referenceMonth.pageSettings),
        ...basePageSettings,
        heroBanners: normalizedHeroBanners,
        categories: clone(basePageSettings.categories || referenceMonth.pageSettings.categories),
        programShortcuts: clone(basePageSettings.programShortcuts || referenceMonth.pageSettings.programShortcuts),
        promotions: normalizePromotions(basePageSettings, "2026-10", commonModifiedAt)
      },
      sections: [], // 이전 버전 호환용. 섹션 구성은 각 월의 편성 데이터에 저장
      guest: guestService.normalize(savedCommon.guest),
      modifiedAt: commonModifiedAt,
      modifiedBy: savedCommon.modifiedBy || referenceMonth.modifiedBy || USER_NAME,
      history: Array.isArray(savedCommon.history) ? savedCommon.history : []
    };
    delete normalized.commonSettings.pageSettings.promotion; // 단일 promotion → promotions 목록으로 이전됨
    // Front 노출 요약은 편집 중인 공통 설정이 아니라 마지막으로
    // "공통 설정 적용"한 스냅샷을 기준으로 계산한다.
    normalized.appliedCommonSettings = clone(normalized.appliedCommonSettings || normalized.commonSettings);
    normalized.appliedCommonSettings.sections = [];
  }

  function normalizeState(input) {
    const normalized = input && input.months ? input : createInitialState();
    // 카테고리·섹션 구성이 월별로 바뀌기 전에 저장한 데이터: 기존 공통 카테고리를 각 월의 시작값으로 사용
    if (normalized.structureScope !== "month") {
      const legacyCategories = normalized.commonSettings?.pageSettings?.categories;
      if (legacyCategories) Object.values(normalized.months).forEach(month => { month.pageSettings = { ...(month.pageSettings || {}), categories: clone(legacyCategories) }; });
      normalized.structureScope = "month";
    }
    Object.entries(normalized.months).forEach(([monthKey, month]) => {
      const previousSettings = month.pageSettings || {};
      month.pageSettings = { ...defaultPageSettings(monthKey), ...previousSettings };
      if (!Array.isArray(previousSettings.heroBanners) || !previousSettings.heroBanners.length) {
        const fallback = defaultHeroBanner(monthKey);
        const legacyImage = previousSettings.heroImages?.find(item => item.visible !== false && item.image)?.image;
        month.pageSettings.heroBanners = [{
          ...fallback,
          title: previousSettings.heroTitle || fallback.title,
          subtitle: previousSettings.heroSubtitle || fallback.subtitle,
          badge: previousSettings.heroBadge || fallback.badge,
          image: legacyImage || fallback.image
        }];
      }
      month.pageSettings.heroBanners = month.pageSettings.heroBanners.map((banner, index) => ({
        ...defaultHeroBanner(monthKey, index),
        ...banner,
        id: banner.id || `hero-banner-${index + 1}-${Date.now()}`,
        label: banner.label || `히어로 배너 ${index + 1}`,
        visible: banner.visible !== false,
        ...normalizeSchedule(banner)
      }));
      month.pageSettings.categories = month.pageSettings.categories || defaultCategories(monthKey);
      month.pageSettings.programShortcuts = (month.pageSettings.programShortcuts || defaultProgramShortcuts()).map((item, index) => ({
        id: item.id || `program-shortcut-${index + 1}`,
        label: item.label || `프로그램 ${index + 1}`,
        badge: item.badge || "",
        color: item.color || "#4057bd",
        icon: item.icon || "",
        url: item.url || "#",
        visible: item.visible !== false
      }));
      // 이전 저장본의 단일 promotion은 previousSettings 기준으로 목록(promotions)에 옮깁니다.
      month.pageSettings.promotions = normalizePromotions(previousSettings, monthKey, month.modifiedAt || "");
      delete month.pageSettings.promotion;
      month.sections = (month.sections || []).map((section, index) => {
        const blueprint = sectionBlueprints.find(item => item.id === section.id) || sectionBlueprints[index] || {};
        const normalizedTheme = layoutThemes.some(theme => theme.id === section.layoutTheme)
          ? section.layoutTheme
          : (blueprint.layoutTheme || "popular-ranking");
        const normalizedSection = {
          ...clone(blueprint),
          ...section,
          adminName: section.adminName || blueprint.adminName || section.title || `섹션 ${index + 1}`,
          displayTitle: section.displayTitle || section.title || blueprint.displayTitle || `섹션 ${index + 1}`,
          subtitle: section.subtitle ?? blueprint.subtitle ?? "",
          badge: section.badge ?? blueprint.badge ?? "",
          visible: section.visible !== false,
          layoutTheme: normalizedTheme,
          items: (section.items || []).map(normalizeContentItem)
        };
        if (normalizedSection.id === "solution") {
          normalizedSection.themeGroups = Array.isArray(section.themeGroups)
            ? section.themeGroups.map(createThemeGroup)
            : defaultThemeGroups(monthKey, normalizedSection.items);
          normalizedSection.items = [];
        }
        return normalizedSection;
      });
    });
    normalizeCommonSettings(normalized);
    Object.values(normalized.months).forEach(syncMonthNavigation);
    // 최종 발행본 스냅샷: 발행 후 임시저장·불러오기로 편성이 바뀌어도 발행 원본은 그대로 보관
    Object.values(normalized.months).forEach(month => {
      if (month.published?.sections) { month.status = "published"; return; }
      if (month.status !== "published") { delete month.published; return; }
      const publishEntry = (month.history || []).find(entry => /발행/.test(entry.action || ""));
      month.published = {
        sections: clone(month.sections),
        categories: clone(month.pageSettings.categories),
        publishedAt: publishEntry?.at || month.modifiedAt || "",
        publishedBy: publishEntry?.by || month.modifiedBy || USER_NAME
      };
    });
    // 섹션 배지는 정해진 값 중 최대 2개. 작업본과 발행본을 같은 방식으로 변환
    Object.values(normalized.months).forEach(month => [...(month.sections || []), ...(month.published?.sections || [])].forEach(normalizeSectionBadges));
    // 운영 중인 월은 항상 1개. 저장된 값이 없거나 유효하지 않으면 발행본이 있는 가장 최근 월로 보정
    const publishedKeys = Object.keys(normalized.months).filter(key => normalized.months[key].published?.sections).sort();
    if (!publishedKeys.includes(normalized.liveMonthKey)) normalized.liveMonthKey = publishedKeys.at(-1) || "";
    // 섹션별 저장 버전, 운영 종료 월은 최종 발행본 기준(미발행 작업본은 별도 기록으로 보존)
    Object.entries(normalized.months).forEach(([key, month]) => {
      month.sectionRevs = month.sectionRevs || {};
      if (!month.published?.sections || key === normalized.liveMonthKey) return;
      if (JSON.stringify([month.sections, month.pageSettings.categories]) === JSON.stringify([month.published.sections, month.published.categories])) return;
      month.unpublishedDraft = month.unpublishedDraft || { sections: clone(month.sections), categories: clone(month.pageSettings.categories), savedAt: month.modifiedAt || "", savedBy: month.modifiedBy || "", endedAt: month.modifiedAt || "" };
      month.sections = clone(month.published.sections);
      month.pageSettings.categories = clone(month.published.categories);
    });
    return normalized;
  }

  // 이전 데이터의 자유 입력 배지는 선택 항목과 같은 값만 유지. 섹션 CTA 문구는 사용하지 않음
  function normalizeSectionBadges(section) {
    const source = Array.isArray(section.badges) ? section.badges : [String(section.badge || "").replace("추천 테마", "추천")];
    section.badges = SECTION_BADGES.filter(label => source.includes(label)).slice(0, SECTION_BADGE_LIMIT);
    delete section.badge;
    delete section.ctaLabel;
  }

  function createPublishedSnapshot(month) {
    return {
      sections: clone(month.sections),
      categories: clone(month.pageSettings.categories),
      publishedAt: nowText(),
      publishedBy: USER_NAME
    };
  }

  let state = loadState();
  const calendarParts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit" })
    .formatToParts(new Date()).reduce((acc, part) => { acc[part.type] = part.value; return acc; }, {});
  // 시연용: 주소에 ?today=YYYY-MM 을 붙이면 해당 월을 이번 달로 간주
  const todayOverride = (new URLSearchParams(location.search).get("today") || "").match(/^(\d{4})-(0[1-9]|1[0-2])$/);
  const calendarMonthKey = todayOverride ? todayOverride[0] : `${calendarParts.year}-${calendarParts.month}`;
  let virtualMonthCache = null;
  // 최초 진입 시 현재 연·월 선택(편성이 없어도 선택만 하고 자동 생성하지 않음)
  let currentMonthKey = state.liveMonthKey || calendarMonthKey;
  let monthPickerYear = Number(currentMonthKey.slice(0, 4));
  let currentSectionId = currentMonth().sections[0].id;
  let dirty = false;
  let dragItemId = null;
  let activeClip = null;
  let contentSourceMode = "clip";
  let urlThumbnailData = "";
  let contentDestination = "section";
  let guestClipEdit = null;
  let clipSearchResults = [];
  let selectedClipIds = new Set();
  let clipFilterCatalog = null;
  let editingItemId = null;
  let pendingConfirmResolve = null;
  let recommendationFilter = "전체";
  let recommendations = [];
  let selectedRecommendationIds = new Set();
  let sectionSettingsDraft = [];
  let currentAdminView = "home";
  let homeDashboardYear = Number((state.liveMonthKey || calendarMonthKey).slice(0, 4));
  let activeMainPanelId = "mainHeroSettings";
  let heroManagerMode = "list";
  let heroEditorIsNew = false;
  let activeHeroBannerId = state.commonSettings.pageSettings.heroBanners[0].id;
  let promoManagerMode = "list";
  let promoEditorIsNew = false;
  let activePromotionId = state.commonSettings.pageSettings.promotions[0]?.id || "";
  let categoryDragId = null;
  let layoutDragId = null;
  let layoutPreviewTargetId = null;
  let programDragId = null;
  let programIconTargetId = null;
  let historyViewOpen = false;
  let historyPage = 1;
  let historyResults = [];
  let activeThemeId = null;
  let contentStructureOpen = false; // 콘텐츠 편성관리 > 카테고리·레이아웃 구성 화면 표시 여부
  const HISTORY_PAGE_SIZE = 5;

  function currentMonth() { return state.months[currentMonthKey] || virtualMonth(currentMonthKey); }
  function commonSettings() { return state.commonSettings; }
  function commonPageSettings() { return commonSettings().pageSettings; }
  function monthSections() { return currentMonth().sections; }
  function currentSection() { return currentMonth().sections.find(section => section.id === currentSectionId) || currentMonth().sections[0]; }
  function isThemeGroupSection(section = currentSection()) { return section?.id === "solution"; }
  function currentTheme() {
    const groups = currentSection().themeGroups || [];
    return groups.find(theme => theme.id === activeThemeId) || groups[0] || null;
  }
  function destinationItems() {
    if (contentDestination === "guest") {
      const { items, replacements } = commonSettings().guest;
      return [
        ...items.filter((_, index) => guestClipEdit?.kind !== "pinned" || guestClipEdit.index !== index),
        ...replacements.filter((_, index) => guestClipEdit?.kind !== "replacement" || guestClipEdit.index !== index).map(entry => entry.item)
      ];
    }
    return contentDestination === "theme" ? (currentTheme()?.items || []) : currentSection().items;
  }
  function touchTheme(theme = currentTheme()) {
    if (theme) theme.updatedAt = nowText();
  }
  function currentHeroBanner() {
    const banners = commonPageSettings().heroBanners;
    return banners.find(banner => banner.id === activeHeroBannerId) || banners[0];
  }
  function currentPromotion() {
    const promotions = commonPageSettings().promotions;
    return promotions.find(promotion => promotion.id === activePromotionId) || promotions[0];
  }

  function formatMonth(key) {
    const [year, month] = key.split("-");
    return `${year}년 ${Number(month)}월`;
  }

  function nowText() {
    const date = new Date();
    const parts = new Intl.DateTimeFormat("ko-KR", {
      timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false
    }).formatToParts(date).reduce((acc, part) => { acc[part.type] = part.value; return acc; }, {});
    return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`;
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>'"]/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[char]));
  }

  function saveStateToStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      console.warn("로컬 저장에 실패했습니다.", error);
      return false;
    }
  }

  function inferHistoryArea(action) {
    if (/^비회원/.test(action)) return { key: "guest", label: "공통 설정 > 비회원 화면" };
    if (/히어로/.test(action)) return { key: "hero", label: "공통 설정 > 히어로 배너" };
    if (/카테고리|섹션|레이아웃|대표 카드/.test(action)) return { key: "content", label: "콘텐츠 편성관리" };
    if (/프로그램/.test(action)) return { key: "program", label: "공통 설정 > 프로그램 메뉴" };
    if (/프로모션|하단 배너/.test(action)) return { key: "promotion", label: "공통 설정 > 하단 프로모션" };
    if (/발행/.test(action)) return { key: "publish", label: "발행 관리" };
    return { key: "content", label: "콘텐츠 편성관리" };
  }

  function inferHistoryType(action) {
    if (/발행/.test(action)) return "발행";
    if (/삭제/.test(action)) return "삭제";
    if (/추가|등록|생성/.test(action)) return "등록";
    if (/순서/.test(action)) return "순서 변경";
    if (/노출 기간|상시|기간 지정/.test(action)) return "수정";
    if (/노출|새창 열기/.test(action)) return "노출 ON/OFF";
    if (/이미지|썸네일|아이콘/.test(action)) return "이미지 변경";
    if (/타이틀|문구|메뉴명|설명|배지|CTA/.test(action)) return "문구 수정";
    return "수정";
  }

  function inferHistoryItem(action) {
    if (/메인 타이틀/.test(action)) return "메인 타이틀";
    if (/보조문구/.test(action)) return "보조문구";
    if (/배지/.test(action)) return "배지";
    if (/CTA/.test(action)) return "CTA";
    if (/링크/.test(action)) return "연결 URL";
    if (/순서/.test(action)) return "노출 순서";
    if (/노출 기간|상시|기간 지정/.test(action)) return "노출 기간";
    if (/노출/.test(action)) return "노출 상태";
    if (/이미지|썸네일|아이콘/.test(action)) return "이미지";
    if (/발행/.test(action)) return "멤버십전용관 발행";
    return action.replace(/\s*(수정|변경|등록|삭제|추가|선택)\s*$/, "") || "운영 설정";
  }

  function inferHistoryValues(action, type) {
    const stateMatch = action.match(/(ON|OFF)$/);
    if (stateMatch) return { before: stateMatch[1] === "ON" ? "OFF" : "ON", after: stateMatch[1] };
    if (type === "삭제") return { before: "등록된 상태", after: "삭제됨" };
    if (type === "등록") return { before: "-", after: action };
    if (type === "순서 변경") return { before: "기존 노출 순서", after: "변경된 노출 순서" };
    if (type === "이미지 변경") return { before: "기존 이미지", after: /삭제/.test(action) ? "이미지 없음" : "변경 이미지" };
    if (type === "발행") return { before: "임시저장", after: "발행" };
    return { before: "기록 당시 이전 값 미저장", after: action };
  }

  function normalizeHistoryEntry(item, monthKey, index = 0) {
    const action = item.action || item.detail || "운영 설정 변경";
    const area = item.area && item.areaKey ? { key: item.areaKey, label: item.area } : inferHistoryArea(action);
    const type = item.type || inferHistoryType(action);
    const values = inferHistoryValues(action, type);
    return {
      ...item,
      id: item.id || `${monthKey}-${item.at || "unknown"}-${index}`.replace(/[^a-zA-Z0-9가-힣-]/g, "-"),
      action,
      at: item.at || "-",
      by: item.by || USER_NAME,
      monthKey: item.monthKey || monthKey,
      monthLabel: (item.monthKey || monthKey) === "common" ? "공통 설정" : formatMonth(item.monthKey || monthKey),
      areaKey: (item.areaKey || area.key) === "category" ? "content" : (item.areaKey || area.key),
      area: (item.areaKey || area.key) === "category" ? "콘텐츠 편성관리" : (item.area || area.label),
      type,
      item: item.item || inferHistoryItem(action),
      before: item.before ?? values.before,
      after: item.after ?? values.after
    };
  }

  function buildHistoryEntry(action, details, monthKey) {
    const area = details.area && details.areaKey ? { key: details.areaKey, label: details.area } : inferHistoryArea(action);
    const type = details.type || inferHistoryType(action);
    const values = inferHistoryValues(action, type);
    return {
      id: `history-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      action,
      at: nowText(),
      by: USER_NAME,
      monthKey,
      areaKey: details.areaKey || area.key,
      area: details.area || area.label,
      type,
      item: details.item || inferHistoryItem(action),
      before: details.before ?? values.before,
      after: details.after ?? values.after
    };
  }

  function recordHistory(action, details = {}) {
    const isCommon = currentAdminView === "main";
    const target = isCommon ? commonSettings() : currentMonth();
    target.history = target.history || [];
    target.history.unshift(buildHistoryEntry(action, details, isCommon ? "common" : currentMonthKey));
    target.modifiedAt = target.history[0].at;
    target.modifiedBy = USER_NAME;
  }

  // ───────── 공동 편성 · 저장 ─────────
  // 프로토타입은 브라우저 저장소(localStorage)로 "다른 관리자"를 시뮬레이션한다.
  // 실제 서비스는 서버(DB)에서 섹션 잠금·저장 버전 검사·원자적 저장을 처리해야 한다(화면설계서 '구현 범위' 참고).
  const EDIT_LOCK_KEY = "kidkids_membership_edit_locks_v1";
  const EDIT_LOCK_TTL = 30 * 60 * 1000;
  const STRUCTURE_SCOPE = "__structure";
  const SESSION_ID = (() => {
    try {
      let value = sessionStorage.getItem("kidkids_membership_session_v1");
      if (!value) { value = Math.random().toString(36).slice(2, 10); sessionStorage.setItem("kidkids_membership_session_v1", value); }
      return value;
    } catch (error) { return `s-${Math.random().toString(36).slice(2, 10)}`; }
  })();
  let commonDirty = false;
  const dirtyScopes = new Set();

  function syncDirty() {
    dirty = commonDirty || dirtyScopes.size > 0;
    $("#dirtyAlert").classList.toggle("show", dirty);
  }

  function readEditLocks() {
    try { return JSON.parse(localStorage.getItem(EDIT_LOCK_KEY) || "{}") || {}; } catch (error) { return {}; }
  }
  function writeEditLocks(locks) {
    try { localStorage.setItem(EDIT_LOCK_KEY, JSON.stringify(locks)); } catch (error) { /* 잠금 정보를 저장하지 못해도 편집은 계속 */ }
  }
  // 다른 관리자의 편집(미저장 작업) 잠금. 시연용: 주소에 ?editLock=섹션ID(또는 __structure)를 붙이면 다른 관리자가 편집 중인 상태로 간주
  function otherAdminEditLocks(monthKey) {
    const simulated = new URLSearchParams(location.search).get("editLock");
    const locks = [...(readEditLocks()[monthKey] || []), ...(simulated ? [{ sectionId: simulated, by: "다른 관리자", at: Date.now() }] : [])];
    return locks.filter(lock => lock && lock.by && lock.sid !== SESSION_ID && Date.now() - Number(lock.at || 0) < EDIT_LOCK_TTL);
  }
  function acquireLock(monthKey, scope) {
    const locks = readEditLocks();
    locks[monthKey] = (locks[monthKey] || []).filter(lock => !(lock.sid === SESSION_ID && lock.sectionId === scope) && Date.now() - Number(lock.at || 0) < EDIT_LOCK_TTL);
    locks[monthKey].push({ sectionId: scope, by: USER_NAME, sid: SESSION_ID, at: Date.now() });
    writeEditLocks(locks);
  }
  function releaseLocks(monthKey, scope) {
    const locks = readEditLocks();
    Object.keys(locks).forEach(key => {
      if (monthKey && key !== monthKey) return;
      locks[key] = (locks[key] || []).filter(lock => !(lock.sid === SESSION_ID && (!scope || lock.sectionId === scope)));
      if (!locks[key].length) delete locks[key];
    });
    writeEditLocks(locks);
  }
  // 섹션 편집은 같은 섹션·카테고리 구성 잠금과 충돌, 카테고리·레이아웃 변경은 모든 다른 관리자 작업과 충돌
  function lockBlockFor(scope, monthKey = currentMonthKey) {
    const locks = otherAdminEditLocks(monthKey);
    return scope === STRUCTURE_SCOPE ? (locks[0] || null) : (locks.find(lock => lock.sectionId === scope || lock.sectionId === STRUCTURE_SCOPE) || null);
  }
  function josa(word, withFinal, without) {
    const base = String(word).replace(/\(.*\)$/, "");
    const code = base.charCodeAt(base.length - 1) - 0xAC00;
    return code >= 0 && code <= 11171 && code % 28 !== 0 ? withFinal : without;
  }
  function lockWho(lock) {
    if (lock.by === USER_NAME) return `${lock.by}님(다른 접속)`;
    return /관리자$/.test(lock.by) ? lock.by : `${lock.by}님`;
  }
  function lockScopeLabel(lock, monthKey = currentMonthKey) {
    if (lock.sectionId === STRUCTURE_SCOPE) return "카테고리·레이아웃";
    const section = state.months[monthKey]?.sections?.find(item => item.id === lock.sectionId);
    return `${section?.adminName || lock.sectionId} 섹션`;
  }
  function editLockMessage(lock, scope, monthKey = currentMonthKey) {
    const who = lockWho(lock);
    const subject = `${who}${josa(who, "이", "가")}`;
    if (scope === STRUCTURE_SCOPE) {
      return lock.sectionId === STRUCTURE_SCOPE
        ? `${subject} 카테고리·레이아웃을 변경 중입니다. 변경이 끝난 후 수정할 수 있습니다.`
        : `${subject} ${lockScopeLabel(lock, monthKey)}을 편집 중이어서 카테고리·레이아웃을 수정할 수 없습니다. 편집이 끝난 후 다시 시도해 주세요.`;
    }
    return lock.sectionId === STRUCTURE_SCOPE
      ? `${subject} 카테고리·레이아웃을 변경 중이어서 섹션을 수정할 수 없습니다. 변경이 끝난 후 다시 시도해 주세요.`
      : `${subject} 이 섹션을 편집 중입니다. 편집이 끝난 후 수정할 수 있습니다.`;
  }

  function readStoredState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? normalizeState(JSON.parse(raw)) : null;
    } catch (error) { return null; }
  }

  // 저장 대상 이외의 데이터(다른 섹션·다른 월·공통 설정)는 항상 저장소의 최신 값을 기준으로 유지
  function commitStored(mutator, options = {}) {
    const stored = readStoredState() || normalizeState(clone(state));
    if (mutator(stored) === false) return false;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(stored)); } catch (error) { console.warn("로컬 저장에 실패했습니다.", error); return false; }
    if (options.clearContent) { dirtyScopes.clear(); releaseLocks(); }
    adoptStored(stored);
    syncDirty();
    return true;
  }

  // 저장 후 화면의 데이터를 저장소 기준으로 갱신. 저장하지 않은 작업 중인 월은 작업 중인 섹션만 유지
  function adoptStored(stored) {
    Object.keys(stored.months).forEach(key => {
      const memory = state.months[key];
      const saved = stored.months[key];
      if (key !== currentMonthKey || !dirtyScopes.size || !memory) { state.months[key] = saved; return; }
      const savedRevs = clone(saved.sectionRevs || {});
      if (!dirtyScopes.has(STRUCTURE_SCOPE)) {
        memory.sections = saved.sections.map(section => dirtyScopes.has(section.id) ? (memory.sections.find(item => item.id === section.id) || section) : section);
        memory.pageSettings.categories = clone(saved.pageSettings.categories);
      }
      dirtyScopes.forEach(scope => { savedRevs[scope] = memory.sectionRevs?.[scope] || 0; });
      memory.sectionRevs = savedRevs;
    });
    state.liveMonthKey = stored.liveMonthKey;
    state.appliedCommonSettings = stored.appliedCommonSettings;
    // 저장소 내용이 현재 화면 데이터와 같으면 객체를 유지합니다. (변경 없이 저장해도 이미 그려진 목록의 순서·노출 조작이 계속 반영되도록)
    if (!commonDirty && JSON.stringify(stored.commonSettings) !== JSON.stringify(state.commonSettings)) state.commonSettings = stored.commonSettings;
    virtualMonthCache = null;
  }

  // 내가 편집한 섹션(들)만 저장소의 같은 월에 반영. 충돌이 있으면 저장하지 않고 충돌 정보를 반환
  function applyOwnScopes(stored, key) {
    const memory = state.months[key];
    const saved = stored.months[key];
    if (!saved) { stored.months[key] = clone(memory); return null; }
    saved.sectionRevs = saved.sectionRevs || {};
    const scopes = [...dirtyScopes].sort((a, b) => (a === STRUCTURE_SCOPE ? -1 : b === STRUCTURE_SCOPE ? 1 : 0));
    for (const scope of scopes) {
      if ((memory.sectionRevs?.[scope] || 0) !== (saved.sectionRevs[scope] || 0)) return { scope, kind: "rev" };
      const block = scope === STRUCTURE_SCOPE ? lockBlockFor(scope, key) : otherAdminEditLocks(key).find(lock => lock.sectionId === STRUCTURE_SCOPE);
      if (block) return { scope, kind: "lock", lock: block };
      if (scope !== STRUCTURE_SCOPE && !saved.sections.some(section => section.id === scope)) return { scope, kind: "missing" };
    }
    for (const scope of scopes) {
      if (scope === STRUCTURE_SCOPE) {
        saved.sections = memory.sections.map(section => {
          const original = saved.sections.find(item => item.id === section.id);
          return original ? { ...clone(original), adminName: section.adminName, layoutTheme: section.layoutTheme, visible: section.visible } : clone(section);
        });
        saved.pageSettings.categories = clone(memory.pageSettings.categories);
      } else {
        const section = memory.sections.find(item => item.id === scope);
        const index = saved.sections.findIndex(item => item.id === scope);
        if (section && index >= 0) saved.sections[index] = { ...clone(section), adminName: saved.sections[index].adminName, layoutTheme: saved.sections[index].layoutTheme };
      }
      saved.sectionRevs[scope] = (saved.sectionRevs[scope] || 0) + 1;
    }
    mergeMonthHistory(saved, memory);
    return null;
  }

  function mergeMonthHistory(saved, memory) {
    const known = new Set((saved.history || []).map(entry => entry.id));
    saved.history = [...(memory.history || []).filter(entry => !known.has(entry.id)), ...(saved.history || [])];
    saved.modifiedAt = memory.modifiedAt;
    saved.modifiedBy = memory.modifiedBy;
  }

  // 월 전체 편성을 교체(편성 불러오기). 모든 섹션·구성의 저장 버전을 올려 다른 관리자의 저장이 충돌로 처리되게 함
  function replaceWholeMonth(stored, key, memory) {
    const saved = stored.months[key];
    if (!saved) { stored.months[key] = clone(memory); return; }
    saved.sections = clone(memory.sections);
    saved.pageSettings.categories = clone(memory.pageSettings.categories);
    saved.sectionRevs = saved.sectionRevs || {};
    [...saved.sections.map(section => section.id), STRUCTURE_SCOPE].forEach(id => { saved.sectionRevs[id] = (saved.sectionRevs[id] || 0) + 1; });
    mergeMonthHistory(saved, memory);
    if (!saved.published) saved.status = "draft";
  }

  function scopeLabel(scope, monthKey = currentMonthKey) {
    if (scope === STRUCTURE_SCOPE) return "카테고리·레이아웃";
    const section = state.months[monthKey]?.sections?.find(item => item.id === scope);
    return `${section?.adminName || scope} 섹션`;
  }

  // 저장하지 않은 변경을 버리고 저장소의 최신 내용으로 되돌림
  function discardScope(scope, monthKey = currentMonthKey) {
    const saved = readStoredState()?.months?.[monthKey];
    const memory = state.months[monthKey];
    if (saved && memory) {
      memory.sectionRevs = memory.sectionRevs || {};
      if (scope === STRUCTURE_SCOPE) {
        memory.sections = clone(saved.sections);
        memory.pageSettings.categories = clone(saved.pageSettings.categories);
      } else {
        const original = saved.sections.find(item => item.id === scope);
        const index = memory.sections.findIndex(item => item.id === scope);
        if (original) { if (index >= 0) memory.sections[index] = clone(original); else memory.sections.push(clone(original)); }
      }
      memory.sectionRevs[scope] = saved.sectionRevs?.[scope] || 0;
      memory.history = clone(saved.history || []);
    }
    dirtyScopes.delete(scope);
    releaseLocks(monthKey, scope);
    syncDirty();
  }

  function rejectBlockedEdit(scope, lock) {
    discardScope(scope);
    renderAll();
    toast(editLockMessage(lock, scope), "error");
  }

  async function handleSaveConflict(conflict) {
    const label = scopeLabel(conflict.scope);
    if (conflict.kind === "lock") {
      await confirmAction({ title: "저장할 수 없습니다", body: `${editLockMessage(conflict.lock, conflict.scope)}\n저장하지 않은 변경사항은 그대로 유지됩니다.`, okText: "확인", hideCancel: true });
      return;
    }
    if (conflict.kind === "missing") {
      await confirmAction({ title: "저장할 수 없습니다", body: `다른 관리자가 ${label}을 삭제했습니다.\n최신 편성을 불러옵니다.`, okText: "확인", hideCancel: true });
      discardScope(conflict.scope);
      renderAll();
      return;
    }
    const accepted = await confirmAction({
      title: "저장할 수 없습니다",
      body: `다른 관리자가 ${label}을 먼저 저장했습니다.\n내 변경사항이 저장된 내용을 덮어쓰지 않도록 저장을 중단했습니다. 최신 내용을 불러온 뒤 다시 수정해 주세요.`,
      okText: "최신 내용 불러오기"
    });
    if (!accepted) return;
    discardScope(conflict.scope);
    renderAll();
    toast("최신 내용을 불러왔습니다.", "success");
  }

  // 다른 접속에서 편성이 저장·잠금되면 화면을 다시 계산. 작업 중인 섹션은 유지
  function refreshFromStorage() {
    const stored = readStoredState();
    if (!stored) return;
    adoptStored(stored);
    renderStatus();
    if (currentAdminView === "content") {
      renderSections();
      renderSectionExposureSettings();
      renderTable();
      renderThemeManager();
    }
    if (currentAdminView === "home") renderHomeDashboard();
  }

  // 편집 범위(scope): 콘텐츠 편성관리는 섹션 단위, 카테고리·레이아웃은 별도 범위. 공통 설정은 별도로 관리
  function setDirty(action, forcedScope) {
    if (currentAdminView === "content") {
      const scope = forcedScope || (contentStructureOpen ? STRUCTURE_SCOPE : currentSectionId);
      if (!dirtyScopes.has(scope)) {
        const block = lockBlockFor(scope);
        if (block) { rejectBlockedEdit(scope, block); return false; }
      }
      dirtyScopes.add(scope);
      acquireLock(currentMonthKey, scope);
    } else {
      commonDirty = true;
    }
    if (action) recordHistory(action);
    syncDirty();
    renderStatus();
    renderAudit();
    renderHistory();
    return true;
  }

  function clearDirty(kind) {
    if (!kind || kind === "content") { dirtyScopes.clear(); releaseLocks(); }
    if (!kind || kind === "common") commonDirty = false;
    syncDirty();
  }

  function toast(message, type) {
    const element = document.createElement("div");
    element.className = `toast ${type || ""}`.trim();
    element.textContent = message;
    $("#toastStack").appendChild(element);
    setTimeout(() => element.remove(), 3200);
  }

  function confirmAction({ title, body, okText = "확인", danger = false, hideCancel = false }) {
    $("#confirmTitle").textContent = title;
    $("#confirmCancel").hidden = hideCancel;
    $("#confirmBody").textContent = body;
    $("#confirmOk").textContent = okText;
    $("#confirmOk").className = danger ? "btn danger" : "btn primary";
    $("#confirmBackdrop").classList.add("open");
    $("#confirmBackdrop").setAttribute("aria-hidden", "false");
    return new Promise(resolve => { pendingConfirmResolve = resolve; });
  }

  function closeConfirm(result) {
    $("#confirmBackdrop").classList.remove("open");
    $("#confirmBackdrop").setAttribute("aria-hidden", "true");
    if (pendingConfirmResolve) pendingConfirmResolve(result);
    pendingConfirmResolve = null;
  }

  // ───────── 월 상태 · 월 선택 ─────────
  // 상태 기준(홈 월별 편성 현황과 공통)
  //  연·월은 편성 관리 기준일 뿐 실제 날짜와 무관. 운영 중인 월은 항상 1개(state.liveMonthKey)
  //  미편성: 편성 데이터 없음 / 임시저장: 발행한 적 없는 월 / 운영 중: 현재 Front에 노출 중인 월
  //  운영 종료: 발행한 적이 있으나 다른 월 발행으로 운영이 끝난 월
  const MONTH_STATUS_LABELS = { missing: "미편성", draft: "임시저장", live: "운영 중", ended: "운영 종료" };

  function monthLifecycle(key) {
    const month = state.months[key];
    if (!month) return "missing";
    if (key === state.liveMonthKey && month.published?.sections) return "live";
    if (month.published?.sections) return "ended";
    return "draft";
  }

  function monthStatusMeta(key) {
    const lifecycle = monthLifecycle(key);
    return { key: lifecycle, label: MONTH_STATUS_LABELS[lifecycle] };
  }

  function isMonthReadOnly(key) { return monthLifecycle(key) === "ended"; }

  // 발행 후 수정한 내용이 있는지(저장 전 변경 포함)
  function hasUnpublishedChanges(month) {
    if (!month?.published?.sections) return false;
    return JSON.stringify([month.sections, month.pageSettings.categories]) !== JSON.stringify([month.published.sections, month.published.categories]);
  }

  // 월 선택만으로는 편성 데이터를 만들지 않는다. 미편성 월은 저장하지 않는 임시 구성으로 화면만 표시
  function buildEmptyMonth(key) {
    const keys = Object.keys(state.months).sort();
    const baseKey = [...keys].reverse().find(item => item < key) || keys.at(-1);
    const base = state.months[baseKey];
    return {
      status: "draft",
      pageSettings: { ...clone(commonPageSettings()), categories: clone(base.pageSettings.categories) },
      sections: base.sections.map(section => ({ ...clone(section), items: [], ...(section.id === "solution" ? { themeGroups: [] } : {}) })),
      modifiedAt: "", modifiedBy: "",
      history: []
    };
  }

  function virtualMonth(key) {
    if (virtualMonthCache?.key !== key) virtualMonthCache = { key, month: buildEmptyMonth(key) };
    return virtualMonthCache.month;
  }

  function materializeCurrentMonth() {
    if (state.months[currentMonthKey]) return state.months[currentMonthKey];
    const month = virtualMonth(currentMonthKey);
    month.modifiedAt = nowText();
    month.modifiedBy = USER_NAME;
    state.months[currentMonthKey] = month;
    return month;
  }

  function selectMonthKey(key, keepSection = false) {
    virtualMonthCache = null;
    currentMonthKey = key;
    monthPickerYear = Number(key.slice(0, 4));
    currentSectionId = keepSection && currentMonth().sections.some(section => section.id === currentSectionId)
      ? currentSectionId
      : currentMonth().sections[0].id;
  }

  function renderMonthPicker() {
    $("#monthPickerYear").textContent = String(monthPickerYear);
    $("#monthPickerGrid").innerHTML = Array.from({ length: 12 }, (_, index) => {
      const key = `${monthPickerYear}-${String(index + 1).padStart(2, "0")}`;
      const meta = monthStatusMeta(key);
      const selected = key === currentMonthKey;
      const pending = meta.key === "live" && hasUnpublishedChanges(state.months[key]);
      return `<button type="button" class="month-btn ${meta.key}${selected ? " selected" : ""}" data-month-key="${key}" aria-pressed="${selected}" title="${monthPickerYear}년 ${index + 1}월 · ${meta.label}${pending ? " · 미발행 수정사항 있음" : ""}">
        <strong>${index + 1}월</strong><span class="month-state">${meta.label}</span>${pending ? '<i class="month-dot" aria-hidden="true"></i>' : ""}
      </button>`;
    }).join("");
  }

  function renderStatus() {
    const meta = monthStatusMeta(currentMonthKey);
    const badge = $("#monthStatus");
    badge.className = `status-pill ${meta.key}`;
    badge.textContent = meta.label;
    $("#monthPendingBadge").hidden = !(meta.key === "live" && hasUnpublishedChanges(state.months[currentMonthKey]));
    renderMonthPicker();
    renderMonthActions();
    applyMonthMode();
  }

  // 선택한 월의 상태에 따라 상단 버튼 활성화
  function renderMonthActions() {
    if (currentAdminView !== "content" || historyViewOpen) {
      ["#copyMonthBtn", "#previewBtn", "#saveDraftBtn", "#publishBtn"].forEach(selector => { $(selector).disabled = false; $(selector).title = ""; $(selector).hidden = false; });
      return;
    }
    const lifecycle = monthLifecycle(currentMonthKey);
    const missing = lifecycle === "missing";
    const ended = lifecycle === "ended";
    const set = (selector, disabled, reason) => { $(selector).disabled = disabled; $(selector).title = disabled ? reason : ""; };
    set("#copyMonthBtn", ended, "운영이 종료된 월에서는 편성을 불러올 수 없습니다.");
    set("#previewBtn", missing, "편성이 없는 월은 미리볼 수 없습니다.");
    set("#saveDraftBtn", missing || ended, missing ? "신규 편성을 생성한 후 저장할 수 있습니다." : "운영이 종료된 월은 수정할 수 없습니다.");
    set("#publishBtn", missing || ended, missing ? "신규 편성을 생성한 후 발행할 수 있습니다." : "운영이 종료된 월은 발행할 수 없습니다.");
    $("#publishBtn").textContent = lifecycle === "live" ? "재발행" : "발행";
    // 운영 종료 월은 미리보기만 제공(불러오기·임시저장·발행 버튼 미노출)
    ["#copyMonthBtn", "#saveDraftBtn", "#publishBtn"].forEach(selector => { $(selector).hidden = ended; });
    $("#previewBtn").hidden = false;
  }

  // 미편성 월: 신규 편성 생성 안내 / 운영 종료 월: 읽기 전용
  function applyMonthMode() {
    const content = currentAdminView === "content" && !historyViewOpen;
    const lifecycle = monthLifecycle(currentMonthKey);
    const empty = content && lifecycle === "missing";
    const readOnly = content && lifecycle === "ended";
    document.body.classList.toggle("month-empty", empty);
    document.body.classList.toggle("month-readonly", readOnly);
    $("#monthEmptyState").hidden = !empty;
    $("#monthReadonlyNote").hidden = !readOnly;
    // 다른 관리자가 같은 섹션(또는 카테고리·레이아웃)을 편집 중이면 읽기 전용
    const editBlock = content && !readOnly && !empty ? lockBlockFor(contentStructureOpen ? STRUCTURE_SCOPE : currentSectionId) : null;
    $("#editLockNote").hidden = !editBlock;
    if (editBlock) $("#editLockNote").textContent = editLockMessage(editBlock, contentStructureOpen ? STRUCTURE_SCOPE : currentSectionId);
    $("#contentManagementView").inert = readOnly || Boolean(editBlock);
    $("#openStructureBtn").disabled = false;
    const backup = readOnly ? currentMonth().unpublishedDraft : null;
    $("#monthReadonlyBackup").textContent = backup ? ` 운영 종료 당시 미발행 작업본(${backup.savedAt} · ${backup.savedBy})은 Front에 반영되지 않고 별도 기록으로 보존되어 있습니다.` : "";
    if (!empty) return;
    $("#monthEmptyTitle").textContent = `${formatMonth(currentMonthKey)} 편성이 아직 없습니다.`;
    $("#monthEmptyText").textContent = "신규 편성을 생성하면 이전 월의 카테고리·섹션 구성으로 시작합니다. 이전에 발행한 편성은 [편성 불러오기]로 가져올 수 있습니다.";
    $("#createMonthBtn").hidden = false;
  }

  function sectionContentCount(section) {
    const direct = section?.items?.length || 0;
    const grouped = (section?.themeGroups || []).reduce((sum, theme) => sum + (theme.items?.length || 0), 0);
    return direct + grouped;
  }

  function monthDashboardSummary(month) {
    const visibleSections = (month?.sections || []).filter(section => section.visible !== false);
    return {
      contentCount: (month?.sections || []).reduce((sum, section) => sum + sectionContentCount(section), 0),
      visibleCount: visibleSections.length,
      filledCount: visibleSections.filter(section => sectionContentCount(section) > 0).length
    };
  }

  function navigateFromHome(view, panel = "", targetMonth = "") {
    if (view === "history") { openHistoryView(); return; }
    historyViewOpen = false;
    if (view === "content" && targetMonth) {
      selectMonthKey(targetMonth);
    }
    if (view === "main" && mainPanelMeta[panel]) {
      activeMainPanelId = panel;
      heroManagerMode = "list";
      heroEditorIsNew = false;
      promoManagerMode = "list";
      promoEditorIsNew = false;
    }
    if (view === "content") {
      contentDestination = "section";
      if (panel && currentMonth().sections.some(section => section.id === panel)) currentSectionId = panel;
    }
    currentAdminView = view;
    activeThemeId = null;
    renderAll();
    if (view === "stats" && panel) {
      window.setTimeout(() => {
        $$('[data-stats-anchor]').forEach(item => item.classList.toggle("active", item.dataset.statsAnchor === panel));
        document.getElementById(panel)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 0);
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function renderHomeDashboard() {
    if (currentAdminView !== "home" || historyViewOpen) return;
    const monthKey = state.liveMonthKey || calendarMonthKey;
    const month = state.months[monthKey];
    const summary = monthDashboardSummary(month);
    const status = monthStatusMeta(monthKey);
    $("#homeCurrentMonth").textContent = formatMonth(monthKey);
    $("#homeCurrentStatus").className = `home-status-chip ${status.key}`;
    $("#homeCurrentStatus").textContent = status.label;
    $("#homeLastModified").textContent = month?.modifiedAt || "-";
    $("#homeLastModifiedBy").textContent = month?.modifiedBy ? `수정자 ${month.modifiedBy}` : "수정 이력 없음";
    $("#homeCurrentContentCount").textContent = `${summary.contentCount}개`;

    $("#homeDashboardYear").textContent = String(homeDashboardYear);
    $("#homeMonthGrid").innerHTML = Array.from({ length: 12 }, (_, index) => {
      const key = `${homeDashboardYear}-${String(index + 1).padStart(2, "0")}`;
      const target = state.months[key];
      const meta = monthStatusMeta(key);
      const targetSummary = monthDashboardSummary(target);
      return `<button class="home-month-item${key === state.liveMonthKey ? " current" : ""}" type="button" data-home-month-card="${key}">
        <strong>${index + 1}월</strong><span class="home-month-status ${meta.key}">${meta.label}</span>
        <span class="home-month-meta"><span>콘텐츠 ${targetSummary.contentCount}개</span><span>섹션 ${targetSummary.filledCount}/${targetSummary.visibleCount}</span></span>
      </button>`;
    }).join("");

    const stats = window.MEMBERSHIP_STATS_PROTOTYPE?.homeSummary;
    const conversionItems = stats?.conversion || [
      { key: "cta", label: "멤버십 CTA 클릭수", value: null, pending: true },
      { key: "checkout", label: "결제 페이지 이동수", value: null, pending: true },
      { key: "purchase", label: "멤버십 구매 완료수", value: null, pending: true },
      { key: "conversion", label: "방문 대비 구매 전환율", value: null, pending: true }
    ];
    $("#homeStatsDataBadge").textContent = stats?.isSample ? "샘플 데이터" : "데이터 연결 전";
    $("#homeConversionGrid").innerHTML = conversionItems.map(item => {
      const formatted = item.pending || item.value == null
        ? "데이터 연결 전"
        : item.key === "conversion" ? `${Number(item.value).toFixed(1)}%` : `${Number(item.value).toLocaleString("ko-KR")}${item.unit || ""}`;
      const compare = item.pending ? "결제 데이터 연동 후 제공" : (item.changeLabel || "이전 기간 비교 데이터 없음");
      return `<div class="home-conversion-item${item.pending ? " pending" : ""}"><span>${escapeHtml(item.label)}</span><strong>${formatted}</strong><em>${escapeHtml(compare)}</em></div>`;
    }).join("");

    const popularItems = (stats?.popular || []).slice(0, 5);
    $("#homePopularList").innerHTML = popularItems.length ? popularItems.map((item, index) => {
      const ctr = item.impressions ? `${(item.clicks / item.impressions * 100).toFixed(1)}%` : "-";
      return `<div class="home-popular-row">
        <strong class="home-popular-rank${index < 3 ? " top" : ""}">${String(index + 1).padStart(2, "0")}</strong>
        <img src="${escapeHtml(item.image || "")}" alt="" />
        <div class="home-popular-copy"><strong title="${escapeHtml(item.name)}">${escapeHtml(item.name)}</strong><span>${escapeHtml(item.type || "-")}</span></div>
        <dl class="home-popular-metrics"><div><dt>클릭</dt><dd>${Number(item.clicks || 0).toLocaleString("ko-KR")}</dd></div><div><dt>이용</dt><dd>${Number(item.uses || 0).toLocaleString("ko-KR")}</dd></div><div><dt>CTR</dt><dd>${ctr}</dd></div></dl>
      </div>`;
    }).join("") : '<div class="home-popular-empty">통계 데이터 연결 후 인기 콘텐츠를 표시합니다.</div>';

    const recentHistory = allHistoryEntries().slice(0, 5);
    $("#homeRecentHistory").innerHTML = recentHistory.length ? recentHistory.map(item => `
      <div class="home-history-row"><strong title="${escapeHtml(item.action)}">${escapeHtml(item.action)}</strong><span><time>${escapeHtml(item.at)}</time><em>${escapeHtml(item.by)}</em></span></div>`).join("")
      : '<div class="home-history-empty">최근 변경 이력이 없습니다.</div>';

    $$('[data-home-month-card]').forEach(button => button.addEventListener("click", () => {
      navigateFromHome("content", "", button.dataset.homeMonthCard);
    }));
  }

  function renderSections() {
    const month = currentMonth();
    $("#sectionTotal").textContent = `${month.sections.length}개`;
    const editingLocks = otherAdminEditLocks(currentMonthKey);
    $("#sectionList").innerHTML = month.sections.map((section, index) => `
      <button class="section-item ${section.id === currentSectionId && !contentStructureOpen ? "active" : ""} ${section.visible ? "" : "section-off"}" data-section-id="${escapeHtml(section.id)}" title="Front 타이틀: ${escapeHtml(section.displayTitle)}">
        <span class="section-index">${String(index + 1).padStart(2, "0")}</span>
        <span class="section-name">${escapeHtml(section.adminName)}${editingLocks.some(lock => lock.sectionId === section.id) ? '<em class="section-lock">편집 중</em>' : ""}</span>
        <span class="section-item-count">${section.visible ? (isThemeGroupSection(section) ? `${(section.themeGroups || []).length}테마` : section.items.length) : "OFF"}</span>
      </button>
    `).join("");
    $$("#sectionList .section-item").forEach(button => button.addEventListener("click", () => switchSection(button.dataset.sectionId)));
  }

  function updateCopyCounter(input) {
    if (!input) return;
    const limit = Number(input.dataset.copyLimit || 0);
    const length = input.value.length;
    const count = $(`[data-count-for="${input.id}"]`);
    if (count) count.textContent = `${length} / ${limit}`;
    input.closest(".copy-field")?.classList.toggle("over-limit", limit > 0 && length > limit);
  }

  function setCopyValue(id, value) {
    const input = $(`#${id}`);
    if (!input) return;
    input.value = value || "";
    updateCopyCounter(input);
  }

  /*
   * 노출 기간 입력 영역 (히어로 배너 편집기: prefix "hero", 하단 프로모션 편집기: prefix "promo")
   * 마크업은 membership_admin.html의 #heroSchedule / #promoSchedule 입니다.
   */
  function renderScheduleFields(prefix, item) {
    // 광고센터 연동 배너는 "원본 기간 연동"(원본 오픈일~마감일 그대로) 모드를 더 가집니다. 이때 시작·종료 값은 읽기 전용으로 원본 값을 보여 줍니다.
    const isSource = prefix === "promo" && Boolean(item.source) && item.displayType === "source";
    const isPeriod = item.displayType === "period";
    $(`#${prefix}ScheduleAlways`).checked = !isPeriod && !isSource;
    $(`#${prefix}SchedulePeriod`).checked = isPeriod;
    if (prefix === "promo") {
      $("#promoScheduleSource").checked = isSource;
      $("#promoScheduleSourceLabel").hidden = !item.source;
    }
    const shown = isSource ? AdCenter.scheduleOf(item) : item;
    const fields = { StartDate: shown.startDate, StartTime: shown.startTime, EndDate: shown.endDate, EndTime: shown.endTime };
    Object.entries(fields).forEach(([suffix, value]) => {
      const input = $(`#${prefix}${suffix}`);
      input.value = value || "";
      input.disabled = !isPeriod;
    });
    $(`#${prefix}StartDate`).max = $(`#${prefix}EndDate`).value || "";
    $(`#${prefix}EndDate`).min = $(`#${prefix}StartDate`).value || "";
    const status = scheduleStatus(item);
    const box = $(`#${prefix}ScheduleStatus`);
    box.className = `schedule-status schedule-chip ${status.key}`;
    box.textContent = status.key === "off" ? "노출 OFF · 기간과 관계없이 노출되지 않습니다" : `현재 ${status.label}${(isPeriod || isSource) && status.key !== "incomplete" ? ` · ${scheduleText(item)}` : ""}`;
  }

  // 노출 기간 입력값을 대상 객체에 반영하고 이력을 남깁니다. 저장 전 검증은 validateSchedule에서 합니다.
  function bindScheduleFields(prefix, getItem, historyLabel, historyArea, afterChange) {
    const record = (item, before, after) => {
      item.updatedAt = nowText();
      setDirty();
      // 배너명에 "등록"·"프로그램" 같은 단어가 있어도 영역·유형이 바뀌지 않도록 명시합니다.
      recordHistory(`${historyLabel} ‘${item.label}’ 노출 기간 수정`, { ...historyArea, type: "수정", item: "노출 기간", before, after });
      renderHistory();
      renderAudit();
      afterChange(item);
    };
    $$(`input[name="${prefix}ScheduleType"]`).forEach(input => input.addEventListener("change", () => {
      const item = getItem();
      if (!item || !input.checked) return;
      const before = scheduleText(item);
      const previous = item.displayType;
      item.displayType = input.value === "period" ? "period" : (input.value === "source" && item.source ? "source" : "always");
      // 기간 지정을 처음 고르면 시각은 하루 종일(00:00 ~ 23:59)로 채워 둡니다. 날짜는 직접 입력합니다.
      // 연동 배너는 원본 기간 값을 시작점으로 채워 두어 필요한 부분만 고칠 수 있게 합니다.
      if (item.displayType === "period") {
        if (item.source && !item.startDate && !item.endDate) {
          const original = AdCenter.get(item.source.id);
          if (original) { item.startDate = original.openDate; item.endDate = original.closeDate; }
        }
        item.startTime = item.startTime || SCHEDULE_DEFAULT_START_TIME;
        item.endTime = item.endTime || SCHEDULE_DEFAULT_END_TIME;
      }
      if (previous === item.displayType) return;
      record(item, before, { period: "기간 지정", source: "원본 기간 연동", always: "상시" }[item.displayType]);
    }));
    [
      ["StartDate", "startDate", "시작일", scheduleDateLabel],
      ["StartTime", "startTime", "시작 시각", value => value],
      ["EndDate", "endDate", "종료일", scheduleDateLabel],
      ["EndTime", "endTime", "종료 시각", value => value]
    ].forEach(([suffix, key, label, format]) => {
      $(`#${prefix}${suffix}`).addEventListener("change", event => {
        const item = getItem();
        if (!item) return;
        const before = item[key] ? format(item[key]) : "-";
        item[key] = event.target.value;
        record(item, `${label} ${before}`, `${label} ${item[key] ? format(item[key]) : "-"}`);
      });
    });
  }

  // 저장(등록·수정 완료) 전 검증. 오류 메시지를 반환하고, 통과하면 "상시"일 때 날짜·시각을 비웁니다.
  function validateSchedule(item, prefix) {
    if (item.displayType !== "period") {
      item.startDate = "";
      item.startTime = "";
      item.endDate = "";
      item.endTime = "";
      return "";
    }
    const required = [
      ["startDate", "StartDate", "노출 시작일을 입력해 주세요."],
      ["startTime", "StartTime", "노출 시작 시각을 입력해 주세요."],
      ["endDate", "EndDate", "노출 종료일을 입력해 주세요."],
      ["endTime", "EndTime", "노출 종료 시각을 입력해 주세요."]
    ];
    for (const [key, suffix, message] of required) {
      if (!item[key]) { $(`#${prefix}${suffix}`).focus(); return message; }
    }
    if (`${item.startDate} ${item.startTime}` >= `${item.endDate} ${item.endTime}`) {
      $(`#${prefix}EndDate`).focus();
      return "종료 일시는 시작 일시보다 늦어야 합니다.";
    }
    return "";
  }

  function renderPageSettings() {
    const banner = currentHeroBanner();
    if (!banner) return;
    setCopyValue("heroLabelInput", banner.label);
    setCopyValue("heroTitleInput", banner.title);
    setCopyValue("heroSubtitleInput", banner.subtitle);
    setCopyValue("heroBadgeInput", banner.badge);
    $("#heroTargetUrlInput").value = banner.targetUrl || "";
    $("#heroBannerEditorLabel").textContent = banner.label;
    $("#heroBannerVisibleInput").checked = banner.visible;
    $("#heroBannerVisibleLabel").textContent = banner.visible ? "ON" : "OFF";
    renderScheduleFields("hero", banner);
  }

  const mainPanelMeta = {
    mainHeroSettings: { title: "히어로 배너", description: "등록된 히어로 배너의 순서·노출 기간·노출 상태를 관리합니다." },
    programMenuSettings: { title: "프로그램 메뉴", description: "프로그램 바로가기 메뉴와 노출 순서를 관리합니다." },
    promotionSettings: { title: "하단 프로모션", description: "등록된 하단 프로모션의 순서·노출 기간·노출 상태를 관리합니다." },
    guestSettings: { title: "비회원 화면", description: "비회원에게 보여줄 콘텐츠 미리보기와 자주 묻는 질문을 관리합니다." }
  };

  function guestItemActions(index, length, list, label) {
    return `<div class="guest-row-actions">
      <button class="btn small" type="button" data-guest-list="${list}" data-index="${index}" data-change="up" aria-label="${label} 위로 이동" ${index === 0 ? "disabled" : ""}>↑</button>
      <button class="btn small" type="button" data-guest-list="${list}" data-index="${index}" data-change="down" aria-label="${label} 아래로 이동" ${index === length - 1 ? "disabled" : ""}>↓</button>
      <button class="btn small danger" type="button" data-guest-list="${list}" data-index="${index}" data-change="remove" aria-label="${label} 삭제">삭제</button>
    </div>`;
  }

  function renderGuestSettings() {
    const guest = commonSettings().guest;
    const rows = guestService.composeCards(guest, guestService.readApplied(state).latest);
    $("#guestAddClipBtn").disabled = guest.items.length + guest.replacements.length >= guestService.cardLimit;
    $("#guestPreviewCount").textContent = `맛보기 ${rows.filter(row => guestService.isPreview(guest, row.item)).length}/${guestService.previewLimit}`;
    $("#guestClipList").innerHTML = rows.map(({ item, kind, index }, position) => {
      const thumb = guestService.imageUrl(item.thumbnail);
      const editLabel = kind === "pinned" ? "고정" : kind === "replacement" ? "교체됨" : "자동";
      const editButton = `<button class="btn small" type="button" data-guest-edit="${position}">교체</button>`;
      const previewOn = guestService.isPreview(guest, item);
      const previewControl = `<label class="guest-preview-toggle" title="켜면 비회원이 이 카드를 눌러 상세까지 볼 수 있습니다."><span class="toggle"><input type="checkbox" data-guest-preview="${escapeHtml(item.id)}" aria-label="${escapeHtml(item.displayTitle || item.title)} 맛보기 허용" ${previewOn ? "checked" : ""} /><span class="toggle-track"></span></span><span>맛보기 허용</span></label>${previewOn ? '<span class="guest-preview-chip">맛보기</span>' : ""}`;
      const reset = kind === "replacement"
        ? `<button class="btn small" type="button" data-guest-list="replacements" data-index="${index}" data-change="remove">자동으로 복원</button>`
        : "";
      return `<div class="guest-clip-row">
        <span>${position + 1}</span>
        ${thumb ? `<img src="${escapeHtml(thumb)}" alt="" />` : '<span class="guest-thumb-placeholder"></span>'}
        <div><strong>${escapeHtml(item.displayTitle || item.title)}</strong><small>${editLabel} · 클립 ID ${escapeHtml(item.id)}</small></div>
        <div class="guest-row-actions">${previewControl}${editButton}${reset}
          ${kind === "pinned" ? guestItemActions(index, guest.items.length, "items", `${position + 1}번 콘텐츠`) : ""}
        </div>
      </div>`;
    }).join("") || '<p class="guest-empty">발행된 대상 콘텐츠가 없어 비회원 화면에는 기본 예시가 표시됩니다. 클립을 직접 추가할 수 있습니다.</p>';
    $$("[data-guest-edit]").forEach(button => button.addEventListener("click", () => {
      const row = rows[Number(button.dataset.guestEdit)];
      openContentDrawer("guest", row);
    }));
    $("#guestFaqList").innerHTML = guest.faqs.map((faq, index) => `<div class="guest-faq-row" data-guest-faq="${index}">
      <div class="guest-faq-controls">
        <strong>질문 ${index + 1}</strong>
        <label class="guest-faq-visibility"><input type="checkbox" data-faq-field="visible" ${faq.visible ? "checked" : ""} /> 노출</label>
        ${guestItemActions(index, guest.faqs.length, "faqs", `${index + 1}번 질문`)}
      </div>
      <label class="field"><span>질문</span><input class="input" data-faq-field="q" value="${escapeHtml(faq.q)}" /></label>
      <label class="field"><span>답변</span><textarea class="input" rows="3" data-faq-field="a">${escapeHtml(faq.a)}</textarea></label>
    </div>`).join("") || '<p class="guest-empty">등록한 질문이 없습니다.</p>';
  }

  // 목록에서 맛보기 허용 ON/OFF. 한도(3개)를 넘기면 켜지 않음
  function toggleGuestPreview(clipId, on, input) {
    const guest = commonSettings().guest;
    const rows = guestService.composeCards(guest, guestService.readApplied(state).latest);
    const row = rows.find(candidate => String(candidate.item.id) === String(clipId));
    if (!row) return;
    const shown = rows.filter(candidate => guestService.isPreview(guest, candidate.item)).length;
    if (on && shown >= guestService.previewLimit) {
      input.checked = false;
      toast(`맛보기는 최대 ${guestService.previewLimit}개까지 설정할 수 있습니다. 다른 카드의 맛보기를 먼저 해제해 주세요.`, "error");
      return;
    }
    guest.previews = guest.previews.filter(id => id !== String(clipId));
    if (on) guest.previews.push(String(clipId));
    setDirty(`비회원 ‘${row.item.displayTitle || row.item.title}’ 맛보기 노출 ${on ? "ON" : "OFF"}`);
    renderGuestSettings();
  }

  function bindGuestSettings() {
    $("#guestSettings").addEventListener("change", event => {
      const input = event.target;
      if (input.dataset.guestPreview !== undefined) { toggleGuestPreview(input.dataset.guestPreview, input.checked, input); return; }
      const field = input.dataset.faqField;
      if (!field) return;
      const faq = commonSettings().guest.faqs[Number(input.closest("[data-guest-faq]").dataset.guestFaq)];
      const value = field === "visible" ? input.checked : input.value.trim();
      if (faq[field] === value) return;
      faq[field] = value;
      setDirty(field === "visible" ? "비회원 자주 묻는 질문 노출 변경" : "비회원 자주 묻는 질문 수정");
    });
    $("#guestSettings").addEventListener("click", event => {
      const button = event.target.closest("[data-guest-list]");
      if (!button) return;
      const { guestList, change } = button.dataset;
      const index = Number(button.dataset.index);
      const list = commonSettings().guest[guestList];
      const label = guestList === "faqs" ? "자주 묻는 질문" : "콘텐츠";
      if (change === "remove" && guestList !== "faqs") {
        const gone = guestList === "replacements" ? list[index].item : list[index];
        commonSettings().guest.previews = commonSettings().guest.previews.filter(id => id !== String(gone.id));
      }
      if (change === "remove") list.splice(index, 1);
      else {
        const target = index + (change === "up" ? -1 : 1);
        [list[index], list[target]] = [list[target], list[index]];
      }
      const action = guestList === "replacements" ? "자동 노출 복원" : change === "remove" ? "삭제" : "순서 변경";
      setDirty(`비회원 ${label} ${action}`);
      renderGuestSettings();
    });
    $("#guestAddFaqBtn").addEventListener("click", () => {
      commonSettings().guest.faqs.push({ q: "", a: "", visible: true });
      setDirty("비회원 자주 묻는 질문 추가");
      renderGuestSettings();
      $("#guestFaqList .guest-faq-row:last-child input[data-faq-field=q]").focus();
    });
    $("#guestAddClipBtn").addEventListener("click", () => openContentDrawer("guest"));
  }

  function renderMainPanel() {
    $$('[data-main-panel]').forEach(panel => { panel.hidden = panel.id !== activeMainPanelId; });
    $$('[data-main-anchor]').forEach(button => button.classList.toggle("active", button.dataset.mainAnchor === activeMainPanelId));
    if (activeMainPanelId === "mainHeroSettings") renderHeroBannerManager();
    if (activeMainPanelId === "promotionSettings") renderPromotionManager();
    if (activeMainPanelId === "guestSettings") renderGuestSettings();
    const meta = mainPanelMeta[activeMainPanelId] || mainPanelMeta.mainHeroSettings;
    if (currentAdminView === "main" && !historyViewOpen) {
      $("#operationTitle").textContent = `공통 설정 · ${meta.title}`;
      $("#operationDescription").textContent = meta.description;
    }
  }

  // 저장하지 않은 변경사항 안내줄을 잠깐 강조해 지금 저장 전 상태임을 눈에 띄게 알립니다.
  function flashDirtyAlert() {
    const alertBar = $("#dirtyAlert");
    if (!alertBar || !dirty) return;
    alertBar.classList.remove("flash");
    void alertBar.offsetWidth; // 애니메이션을 처음부터 다시 시작
    alertBar.classList.add("flash");
    setTimeout(() => alertBar.classList.remove("flash"), 1400);
  }

  // 공통 설정에서 이미 열려 있는 메뉴(상단 [공통 설정] 탭, 사이드 메뉴)를 다시 누르면
  // 히어로 배너·하단 프로모션 편집 화면을 닫고 목록으로 돌아갑니다.
  // 편집 중인 값은 작업 중 상태로 이미 유지되므로(저장은 [공통 설정 저장]) 이 이동으로 사라지는 내용은 없습니다.
  function returnToMainList() {
    const editing = heroManagerMode === "editor" || promoManagerMode === "editor";
    heroManagerMode = "list";
    heroEditorIsNew = false;
    promoManagerMode = "list";
    promoEditorIsNew = false;
    renderMainPanel();
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (editing && dirty) {
      toast("목록으로 이동했습니다. 작성한 내용은 유지되며 [공통 설정 저장]을 눌러야 저장됩니다.");
      flashDirtyAlert();
    }
  }

  function switchMainPanel(panelId) {
    if (!mainPanelMeta[panelId]) return;
    if (panelId === activeMainPanelId) { returnToMainList(); return; }
    if (dirty && !window.confirm("저장하지 않은 변경사항이 있습니다. 메뉴를 이동해도 변경 내용은 현재 작업 상태로 유지됩니다.")) return;
    activeMainPanelId = panelId;
    heroManagerMode = "list";
    heroEditorIsNew = false;
    promoManagerMode = "list";
    promoEditorIsNew = false;
    renderMainPanel();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderAdminView() {
    const isHome = currentAdminView === "home";
    const isMain = currentAdminView === "main";
    const isContent = currentAdminView === "content";
    const isStats = currentAdminView === "stats";
    const statsVisible = isStats && !historyViewOpen;
    $("#homeDashboardView").hidden = historyViewOpen || !isHome;
    $("#mainManagementView").hidden = historyViewOpen || !isMain;
    $("#contentManagementView").hidden = historyViewOpen || !isContent;
    $("#statsManagementView").hidden = historyViewOpen || !isStats;
    $("#historyManagementView").hidden = !historyViewOpen;
    $("#homeSidebarMenu").hidden = !isHome || historyViewOpen;
    $("#mainSidebarMenu").hidden = !isMain || historyViewOpen;
    $("#contentSidebarMenu").hidden = !isContent || historyViewOpen;
    $("#statsSidebarMenu").hidden = !isStats || historyViewOpen;
    $("#historySidebarMenu").hidden = !historyViewOpen;
    $("#homeModeTab").classList.toggle("active", isHome && !historyViewOpen);
    $("#mainModeTab").classList.toggle("active", isMain && !historyViewOpen);
    $("#contentModeTab").classList.toggle("active", isContent && !historyViewOpen);
    $("#statsModeTab").classList.toggle("active", isStats && !historyViewOpen);
    $("#historyModeTab").classList.toggle("active", historyViewOpen);
    $("#openHistoryBtn").classList.toggle("active", historyViewOpen);
    $$("[data-main-anchor]").forEach(item => item.classList.toggle("history-inactive", historyViewOpen));
    document.body.classList.toggle("stats-mode", statsVisible);
    document.body.classList.toggle("home-mode", isHome && !historyViewOpen);
    document.body.classList.toggle("history-mode", historyViewOpen);
    document.body.classList.toggle("main-mode", isMain && !historyViewOpen);
    document.body.classList.toggle("content-mode", isContent && !historyViewOpen);
    const viewName = historyViewOpen ? "변경 이력" : isHome ? "홈" : isStats ? "통계" : isMain ? "공통 설정" : "콘텐츠 편성관리";
    $("#operationTitle").textContent = viewName;
    $("#breadcrumbCurrent").textContent = viewName;
    $("#copyMonthLabel").textContent = "편성 불러오기";
    $("#saveDraftBtn").lastChild.textContent = isMain ? " 공통 설정 저장" : " 임시저장";
    $("#publishBtn").textContent = isMain ? "공통 설정 적용" : "발행";
    const operationDescription = $("#operationDescription");
    if (operationDescription) operationDescription.textContent = historyViewOpen
      ? "최근 운영 변경사항을 기간·영역·유형·관리자 기준으로 조회합니다."
      : isHome
      ? "이번 달 콘텐츠 편성·발행 상태와 Front 노출 현황을 한 화면에서 확인합니다."
      : isStats
      ? "멤버십전용관의 방문·콘텐츠 성과와 멤버십 전환을 조회합니다."
      : isMain
      ? "연·월과 무관한 히어로·프로그램 메뉴·하단 프로모션·비회원 화면을 관리합니다."
      : "연·월별 카테고리·섹션 구성과 문구, 콘텐츠를 편성하고 발행합니다.";
    if (isMain && !historyViewOpen) renderMainPanel();
    if (isHome && !historyViewOpen) renderHomeDashboard();
    renderStatus();
  }

  // 목록의 "노출 기간" 칸: 기간(또는 상시)과 현재 노출 상태 칩
  function schedulePeriodMarkup(item) {
    const status = scheduleStatus(item);
    const schedule = AdCenter.scheduleOf(item);
    const periodHtml = schedule.displayType === "period" && schedulePeriodComplete(schedule)
      ? `<strong class="is-range"><span>${escapeHtml(scheduleBoundText(schedule.startDate, schedule.startTime))}</span><span>~ ${escapeHtml(scheduleBoundText(schedule.endDate, schedule.endTime))}</span></strong>`
      : `<strong>${escapeHtml(scheduleText(item))}</strong>`;
    const sourceNote = item.source && item.displayType === "source" ? '<small class="period-source-note">원본 기간 연동</small>' : "";
    return `<div class="hero-admin-period">${periodHtml}${sourceNote}<span class="schedule-chip ${status.key}">${status.label}</span></div>`;
  }

  function renderHeroBannerManager() {
    const settings = commonPageSettings();
    const banners = settings.heroBanners;
    if (banners.length && !banners.some(banner => banner.id === activeHeroBannerId)) activeHeroBannerId = banners[0].id;
    const activeBanner = currentHeroBanner();
    $("#heroBannerCount").textContent = `${banners.length}개`;
    $("#heroBannerListView").hidden = heroManagerMode !== "list";
    $("#heroBannerEditorView").hidden = heroManagerMode !== "editor";
    $("#heroBannerSetList").innerHTML = banners.length ? banners.map((banner, index) => `
      <article class="hero-admin-row" data-hero-set="${escapeHtml(banner.id)}">
        <div class="hero-admin-order"><strong>${String(index + 1).padStart(2, "0")}</strong><span><button data-hero-move="up" data-hero-id="${escapeHtml(banner.id)}" ${index === 0 ? "disabled" : ""} title="위로">↑</button><button data-hero-move="down" data-hero-id="${escapeHtml(banner.id)}" ${index === banners.length - 1 ? "disabled" : ""} title="아래로">↓</button></span></div>
        <div class="hero-admin-thumb">${banner.image ? `<img src="${escapeHtml(banner.image)}" alt="" />` : "이미지 없음"}</div>
        <strong class="hero-admin-name" title="${escapeHtml(banner.label)}">${escapeHtml(banner.label)}${banner.targetUrl ? '<small class="hero-link-badge">LINK</small>' : ""}</strong>
        <span class="hero-admin-title" title="${escapeHtml(String(banner.title || "").replace(/\n/g, " "))}">${escapeHtml(String(banner.title || "").replace(/\n/g, " ") || "-")}</span>
        <label class="hero-admin-visible" title="배너 노출"><span class="toggle"><input type="checkbox" data-hero-set-visible="${escapeHtml(banner.id)}" ${banner.visible ? "checked" : ""} /><span class="toggle-track"></span></span><strong>${banner.visible ? "ON" : "OFF"}</strong></label>
        ${schedulePeriodMarkup(banner)}
        <span class="hero-admin-date">${escapeHtml(String(banner.updatedAt || banner.createdAt || "-").slice(0, 10))}</span>
        <div class="hero-admin-actions"><button class="btn small" data-hero-preview="${escapeHtml(banner.id)}">미리보기</button><button class="btn small" data-hero-edit="${escapeHtml(banner.id)}">수정</button><button class="btn small danger" data-hero-remove="${escapeHtml(banner.id)}" ${banners.length === 1 ? "disabled" : ""}>삭제</button></div>
      </article>`).join("") : '<div class="hero-admin-empty">등록된 히어로 배너가 없습니다.</div>';

    if (activeBanner && heroManagerMode === "editor") {
      $("#heroBannerEditorTitle").textContent = heroEditorIsNew ? "히어로 배너 등록" : "히어로 배너 수정";
      $("#heroEditorDoneBtn").textContent = heroEditorIsNew ? "등록 완료" : "수정 완료";
      $("#heroCompositePreview").innerHTML = activeBanner.image
        ? `<img src="${escapeHtml(activeBanner.image)}" alt="${escapeHtml(activeBanner.label)} 통이미지" />`
        : '<span class="empty-image">등록된 통이미지가 없습니다.</span>';
      $("#heroImageDeleteBtn").disabled = !activeBanner.image;
      renderPageSettings();
    }

    $$('[data-hero-edit]').forEach(button => button.addEventListener("click", () => openHeroEditor(button.dataset.heroEdit, false)));
    $$('[data-hero-preview]').forEach(button => button.addEventListener("click", () => previewHeroBanner(button.dataset.heroPreview)));
    $$('[data-hero-set-visible]').forEach(input => input.addEventListener("change", () => {
      const banner = banners.find(item => item.id === input.dataset.heroSetVisible);
      banner.visible = input.checked;
      banner.updatedAt = nowText();
      setDirty(`${banner.label} 노출 ${input.checked ? "ON" : "OFF"}`);
      renderHeroBannerManager();
    }));
    $$('[data-hero-move]').forEach(button => button.addEventListener("click", () => {
      const fromIndex = banners.findIndex(item => item.id === button.dataset.heroId);
      const toIndex = button.dataset.heroMove === "up" ? fromIndex - 1 : fromIndex + 1;
      if (toIndex < 0 || toIndex >= banners.length) return;
      const [moved] = banners.splice(fromIndex, 1);
      banners.splice(toIndex, 0, moved);
      setDirty("히어로 배너 세트 순서 변경");
      renderHeroBannerManager();
    }));
    $$('[data-hero-remove]').forEach(button => button.addEventListener("click", () => {
      if (banners.length === 1 || !window.confirm("이 히어로 배너 세트를 삭제할까요?")) return;
      const index = banners.findIndex(item => item.id === button.dataset.heroRemove);
      const [removed] = banners.splice(index, 1);
      activeHeroBannerId = banners[Math.max(0, index - 1)].id;
      setDirty(`${removed.label} 삭제`);
      renderHeroBannerManager();
    }));
  }

  function openHeroEditor(bannerId, isNew) {
    if (!commonPageSettings().heroBanners.some(banner => banner.id === bannerId)) return;
    activeHeroBannerId = bannerId;
    heroEditorIsNew = Boolean(isNew);
    heroManagerMode = "editor";
    renderHeroBannerManager();
  }

  function closeHeroEditor() {
    heroManagerMode = "list";
    heroEditorIsNew = false;
    renderHeroBannerManager();
  }

  function touchCurrentHeroBanner() {
    const banner = currentHeroBanner();
    if (banner) banner.updatedAt = nowText();
  }

  function themeIconMarkup(theme) {
    const blocks = Array.from({ length: Math.min(theme.cards, 10) }, () => "<i></i>").join("");
    return `<span class="theme-icon ${escapeHtml(theme.id)}">${blocks}</span>`;
  }

  function syncMonthNavigation(month) {
    const settings = month.pageSettings;
    const sections = month.sections || [];
    const categories = settings.categories || [];
    const topCategory = categories.find(category => category.targetSectionId === "top") || { id: `category-top-${Date.now()}`, label: "전체", targetSectionId: "top", visible: true };
    const unused = categories.filter(category => category !== topCategory);
    const linked = sections.map((section, index) => {
      const exactIndex = unused.findIndex(category => category.targetSectionId === section.id);
      const category = exactIndex >= 0
        ? unused.splice(exactIndex, 1)[0]
        : (unused.shift() || { id: `category-${section.id}`, label: section.adminName || `메뉴 ${index + 1}`, visible: true });
      category.targetSectionId = section.id;
      return category;
    });
    settings.categories = [topCategory, ...linked];
    return settings.categories;
  }

  function syncNavigationRows() {
    return syncMonthNavigation(currentMonth());
  }

  function previewCardsMarkup(theme) {
    return Array.from({ length: theme.cards }, () => '<div class="layout-preview-card"><div class="layout-preview-thumb"></div><strong></strong><span></span></div>').join("");
  }

  function openLayoutPreview(themeId, targetSectionId = null) {
    const theme = layoutThemes.find(item => item.id === themeId) || layoutThemes[0];
    layoutPreviewTargetId = targetSectionId;
    $("#layoutPreviewTitle").textContent = theme.label;
    $("#layoutPreviewDescription").textContent = theme.description;
    $("#layoutPreviewStage").className = `layout-preview-stage preview-theme--${theme.id}`;
    $("#layoutPreviewStage").innerHTML = `<div class="layout-preview-section-head"><div class="layout-preview-copy"><h4>${escapeHtml(theme.label)}</h4><p>${escapeHtml(theme.description)} 레이아웃 예시입니다.</p></div><span class="layout-preview-more">전체 보기</span></div><div class="layout-preview-cards">${previewCardsMarkup(theme)}</div>`;
    $("#layoutPreviewApply").hidden = true;
    const backdrop = $("#layoutPreviewBackdrop");
    backdrop.classList.add("open");
    backdrop.setAttribute("aria-hidden", "false");
  }

  function closeLayoutPreview() {
    const backdrop = $("#layoutPreviewBackdrop");
    backdrop.classList.remove("open");
    backdrop.setAttribute("aria-hidden", "true");
    layoutPreviewTargetId = null;
  }

  function renderSectionLayouts() {
    const sections = monthSections();
    const categories = syncNavigationRows();
    const topCategory = categories[0];
    $("#structureMonthChip").textContent = formatMonth(currentMonthKey);
    const themeOptions = selected => layoutThemes.map(theme => `<option value="${theme.id}" ${theme.id === selected ? "selected" : ""}>${escapeHtml(theme.label)}</option>`).join("");
    const sectionOptions = selected => sections.map(section => `<option value="${escapeHtml(section.id)}" ${section.id === selected ? "selected" : ""}>${escapeHtml(section.adminName)}</option>`).join("");

    $("#layoutThemeGuide").innerHTML = layoutThemes.map(theme => `<button class="layout-theme-card" data-theme-guide-preview="${theme.id}">${themeIconMarkup(theme)}<span><strong>${escapeHtml(theme.label)}</strong><span>${escapeHtml(theme.description)}</span></span></button>`).join("");
    $("#layoutSectionList").innerHTML = `
      <article class="layout-section-row is-top">
        <div class="layout-order"><span>고정</span></div>
        <input class="copy-input" value="${escapeHtml(topCategory.label)}" data-category-label="${escapeHtml(topCategory.id)}" aria-label="상단 카테고리명" />
        <span class="category-home-label">페이지 상단 / 첫 콘텐츠</span>
        <span class="layout-not-applicable">레이아웃 없음</span>
        <label class="layout-visible"><span class="toggle"><input type="checkbox" data-category-visible="${escapeHtml(topCategory.id)}" ${topCategory.visible ? "checked" : ""} /><span class="toggle-track"></span></span><span>${topCategory.visible ? "ON" : "OFF"}</span></label>
        <span class="layout-not-applicable">—</span><span class="layout-not-applicable">—</span>
      </article>
      ${sections.map((section, index) => {
        const category = categories[index + 1];
        return `<article class="layout-section-row" draggable="true" data-layout-section="${escapeHtml(section.id)}">
          <div class="layout-order"><button class="drag-handle" aria-label="카테고리와 섹션 순서 변경">${dragIcon()}</button><span>${String(index + 1).padStart(2, "0")}</span></div>
          <input class="copy-input" value="${escapeHtml(category.label)}" data-category-label="${escapeHtml(category.id)}" aria-label="상단 카테고리명" />
          <select class="copy-input" data-category-target="${escapeHtml(category.id)}" aria-label="연결 섹션">${sectionOptions(category.targetSectionId)}</select>
          <select class="copy-input" data-layout-theme="${escapeHtml(section.id)}" aria-label="레이아웃 테마">${themeOptions(section.layoutTheme)}</select>
          <label class="layout-visible"><span class="toggle"><input type="checkbox" data-category-visible="${escapeHtml(category.id)}" ${category.visible ? "checked" : ""} /><span class="toggle-track"></span></span><span>${category.visible ? "ON" : "OFF"}</span></label>
          <label class="layout-visible"><span class="toggle"><input type="checkbox" data-layout-visible="${escapeHtml(section.id)}" ${section.visible ? "checked" : ""} /><span class="toggle-track"></span></span><span>${section.visible ? "ON" : "OFF"}</span></label>
          <div class="layout-actions"><button class="btn small preview-layout-btn" data-layout-preview="${escapeHtml(section.id)}">미리보기</button><button class="btn small danger" data-layout-delete="${escapeHtml(section.id)}" ${sectionContentCount(section) ? "disabled" : ""} title="${sectionContentCount(section) ? "이 월에 편성된 콘텐츠가 있어 삭제할 수 없습니다." : "이 월에서 비어 있는 섹션을 삭제합니다."}">삭제</button></div>
        </article>`;
      }).join("")}`;

    $$('[data-theme-guide-preview]').forEach(button => button.addEventListener("click", () => openLayoutPreview(button.dataset.themeGuidePreview)));
    $$('[data-category-label]').forEach(input => {
      input.addEventListener("input", () => {
        categories.find(item => item.id === input.dataset.categoryLabel).label = input.value;
        setDirty();
      });
      input.addEventListener("change", () => { recordHistory("상단 카테고리 메뉴명 수정"); renderHistory(); renderAudit(); });
    });
    $$('[data-category-target]').forEach(select => select.addEventListener("change", () => {
      const category = categories.find(item => item.id === select.dataset.categoryTarget);
      const previousTarget = category.targetSectionId;
      const otherCategory = categories.find(item => item !== category && item.targetSectionId === select.value);
      category.targetSectionId = select.value;
      if (otherCategory) otherCategory.targetSectionId = previousTarget;
      setDirty("상단 카테고리 연결 섹션 변경");
      renderSectionLayouts();
    }));
    $$('[data-category-visible]').forEach(input => input.addEventListener("change", () => {
      const category = categories.find(item => item.id === input.dataset.categoryVisible);
      category.visible = input.checked;
      setDirty(`‘${category.label}’ 카테고리 노출 ${input.checked ? "ON" : "OFF"}`);
      renderSectionLayouts();
    }));
    $$('[data-layout-theme]').forEach(select => select.addEventListener("change", () => {
      const section = sections.find(item => item.id === select.dataset.layoutTheme);
      section.layoutTheme = select.value;
      setDirty(`‘${section.adminName}’ 레이아웃 테마 변경`);
      renderSectionExposureSettings();
      openLayoutPreview(section.layoutTheme, section.id);
    }));
    $$('[data-layout-preview]').forEach(button => button.addEventListener("click", () => {
      const section = sections.find(item => item.id === button.dataset.layoutPreview);
      openLayoutPreview(section.layoutTheme, section.id);
    }));
    $$('[data-layout-visible]').forEach(input => input.addEventListener("change", () => {
      const section = sections.find(item => item.id === input.dataset.layoutVisible);
      section.visible = input.checked;
      setDirty(`‘${section.adminName}’ 섹션 노출 ${input.checked ? "ON" : "OFF"}`);
      renderSectionLayouts();
      renderSections();
    }));
    $$('[data-layout-delete]').forEach(button => button.addEventListener("click", () => deleteSectionById(button.dataset.layoutDelete)));
    $$("#layoutSectionList [data-layout-section]").forEach(row => {
      row.addEventListener("dragstart", () => { layoutDragId = row.dataset.layoutSection; row.classList.add("dragging"); });
      row.addEventListener("dragend", () => { layoutDragId = null; row.classList.remove("dragging"); $$("#layoutSectionList .drag-over").forEach(item => item.classList.remove("drag-over")); });
      row.addEventListener("dragover", event => { event.preventDefault(); row.classList.add("drag-over"); });
      row.addEventListener("dragleave", () => row.classList.remove("drag-over"));
      row.addEventListener("drop", event => {
        event.preventDefault();
        const targetId = row.dataset.layoutSection;
        if (!layoutDragId || layoutDragId === targetId) return;
        const fromIndex = sections.findIndex(section => section.id === layoutDragId);
        const toIndex = sections.findIndex(section => section.id === targetId);
        const [moved] = sections.splice(fromIndex, 1);
        sections.splice(toIndex, 0, moved);
        const categoryByTarget = new Map(categories.map(category => [category.targetSectionId, category]));
        currentMonth().pageSettings.categories = [categories[0], ...sections.map(section => categoryByTarget.get(section.id))];
        setDirty("상단 카테고리와 Front 섹션 순서 변경");
        renderSectionLayouts();
        renderSections();
      });
    });
  }

  function renderProgramShortcuts() {
    const programs = commonPageSettings().programShortcuts;
    $("#programShortcutList").innerHTML = programs.map((program, index) => `
      <article class="program-shortcut-row" draggable="true" data-program-id="${escapeHtml(program.id)}">
        <div class="program-order"><button class="drag-handle" aria-label="프로그램 순서 변경">${dragIcon()}</button><span>${String(index + 1).padStart(2, "0")}</span></div>
        <button class="program-icon-button" data-program-icon="${escapeHtml(program.id)}" style="--program-color:${escapeHtml(program.color)}" aria-label="${escapeHtml(program.label)} 아이콘 교체">${program.icon ? `<img src="${escapeHtml(program.icon)}" alt="" />` : "<span>+</span>"}<em>교체</em></button>
        <input class="copy-input" value="${escapeHtml(program.label)}" data-program-label="${escapeHtml(program.id)}" aria-label="프로그램명" />
        <select class="copy-input" data-program-badge="${escapeHtml(program.id)}" aria-label="배지"><option value="" ${!program.badge ? "selected" : ""}>없음</option><option value="NEW" ${program.badge === "NEW" ? "selected" : ""}>NEW</option><option value="HOT" ${program.badge === "HOT" ? "selected" : ""}>HOT</option></select>
        <input class="copy-input" value="${escapeHtml(program.url)}" data-program-url="${escapeHtml(program.id)}" aria-label="연결 URL" />
        <label class="layout-visible"><span class="toggle"><input type="checkbox" data-program-visible="${escapeHtml(program.id)}" ${program.visible ? "checked" : ""} /><span class="toggle-track"></span></span><span>${program.visible ? "ON" : "OFF"}</span></label>
        <div class="layout-actions"><button class="btn small danger" data-program-delete="${escapeHtml(program.id)}" ${programs.length <= 1 ? "disabled" : ""}>삭제</button></div>
      </article>`).join("");

    $$('[data-program-label]').forEach(input => input.addEventListener("input", () => {
      programs.find(item => item.id === input.dataset.programLabel).label = input.value;
      setDirty();
    }));
    $$('[data-program-label]').forEach(input => input.addEventListener("change", () => { recordHistory("프로그램 메뉴명 수정"); renderHistory(); }));
    $$('[data-program-badge]').forEach(select => select.addEventListener("change", () => {
      const item = programs.find(program => program.id === select.dataset.programBadge);
      item.badge = select.value;
      setDirty(`‘${item.label}’ 배지 변경`);
    }));
    $$('[data-program-url]').forEach(input => input.addEventListener("input", () => {
      programs.find(item => item.id === input.dataset.programUrl).url = input.value;
      setDirty();
    }));
    $$('[data-program-icon]').forEach(button => button.addEventListener("click", () => {
      programIconTargetId = button.dataset.programIcon;
      $("#programIconFileInput").click();
    }));
    $$('[data-program-visible]').forEach(input => input.addEventListener("change", () => {
      const item = programs.find(program => program.id === input.dataset.programVisible);
      item.visible = input.checked;
      setDirty(`‘${item.label}’ 프로그램 노출 ${item.visible ? "ON" : "OFF"}`);
      renderProgramShortcuts();
    }));
    $$('[data-program-delete]').forEach(button => button.addEventListener("click", () => {
      const item = programs.find(program => program.id === button.dataset.programDelete);
      if (programs.length <= 1 || !window.confirm(`‘${item.label}’ 프로그램 메뉴를 삭제할까요?`)) return;
      commonPageSettings().programShortcuts = programs.filter(program => program.id !== item.id);
      setDirty(`‘${item.label}’ 프로그램 메뉴 삭제`);
      renderProgramShortcuts();
    }));
    $$("#programShortcutList [data-program-id]").forEach(row => {
      row.addEventListener("dragstart", () => { programDragId = row.dataset.programId; row.classList.add("dragging"); });
      row.addEventListener("dragend", () => { programDragId = null; row.classList.remove("dragging"); $$("#programShortcutList .drag-over").forEach(item => item.classList.remove("drag-over")); });
      row.addEventListener("dragover", event => { event.preventDefault(); row.classList.add("drag-over"); });
      row.addEventListener("dragleave", () => row.classList.remove("drag-over"));
      row.addEventListener("drop", event => {
        event.preventDefault();
        const targetId = row.dataset.programId;
        if (!programDragId || programDragId === targetId) return;
        const from = programs.findIndex(item => item.id === programDragId);
        const to = programs.findIndex(item => item.id === targetId);
        const [moved] = programs.splice(from, 1);
        programs.splice(to, 0, moved);
        setDirty("프로그램 원형 메뉴 순서 변경");
        renderProgramShortcuts();
      });
    });
  }

  function addProgramShortcut() {
    const programs = commonPageSettings().programShortcuts;
    const next = programs.length + 1;
    const item = { id: `program-shortcut-${Date.now()}`, label: `새 프로그램 ${next}`, badge: "NEW", color: "#4057bd", icon: "", url: "#", visible: true };
    programs.push(item);
    setDirty(`‘${item.label}’ 프로그램 메뉴 추가`);
    renderProgramShortcuts();
    setTimeout(() => $(`[data-program-label="${item.id}"]`)?.select(), 0);
  }

  function renderCategoryMenus() {}

  function touchCurrentPromotion() {
    const promo = currentPromotion();
    if (promo) promo.updatedAt = nowText();
  }

  // 카드형 배너 미리보기: Front「쇼핑몰 추천 기획전」카드와 같은 마크업(membership-adcenter.js cardMarkup)을 그립니다.
  // 운영자가 등록 전 디자인·입력 내용을 확인하는 영역이라 실제 Front 노출 정책(노출 여부·노출 기간·저장·적용)과 분리합니다.
  // 노출 OFF·기간 외·미저장 상태여도 카드를 숨기거나 흐리게 하지 않고, 노출 OFF일 때만 아래에 안내문을 보여 줍니다. 카드를 눌러도 이동하지 않습니다(div).
  function renderPromotionLivePreview() {
    const promo = currentPromotion();
    if (!promo) return;
    $("#promoLivePreview").innerHTML = AdCenter.cardMarkup(AdCenter.resolveBanner(promo), { tag: "div" });
    $("#promoPreviewNotice").hidden = Boolean(promo.common.visible);
  }

  // 목록의 썸네일(카드 이미지 비율 5:3): 이미지가 있으면 이미지, 직접 등록 디자인형은 배경 스타일 그라디언트
  function promotionThumbMarkup(promo) {
    const view = AdCenter.resolveBanner(promo);
    if (view.thumbKind === "image") {
      return view.imageUrl
        ? `<div class="promo-admin-thumb" style="background-image:url('${escapeHtml(view.imageUrl).replace(/'/g, "%27")}')"></div>`
        : '<div class="promo-admin-thumb is-empty">이미지 없음</div>';
    }
    return `<div class="promo-admin-thumb" style="background:${view.gradient}"><span>${escapeHtml(view.badge || view.title || "")}</span></div>`;
  }

  /*
   * 광고센터 연동 배너 편집 도우미
   * - 개별 수정값(source.overrides)은 원본값보다 우선하고, 수정하지 않은 항목은 원본을 따라갑니다.
   * - 입력을 비우거나 원본과 같은 값으로 바꾸면 그 항목은 수정값을 두지 않고 원본 연동으로 돌아갑니다.
   * - 수정값은 멤버십전용관에만 저장되며 광고센터 원본은 바꾸지 않습니다.
   */
  const OVERRIDE_LABELS = { title: "제목", content: "내용", imageUrl: "배너 이미지", linkUrl: "URL" };

  function setPromoOverride(promo, key, value) {
    if (!promo?.source) return;
    const original = AdCenter.get(promo.source.id);
    const overrides = promo.source.overrides = promo.source.overrides || {};
    if (value === "" || (original && value === original[key])) delete overrides[key];
    else overrides[key] = value;
  }

  // bindCopyInput이 읽고 쓰는 대상: 읽을 때는 화면에 쓰는 값(원본+수정값), 쓸 때는 개별 수정값으로 저장
  function promoOverrideTarget() {
    return new Proxy({}, {
      get: (_, key) => { const promo = currentPromotion(); return promo?.source ? (AdCenter.resolveBanner(promo)[key] ?? "") : ""; },
      set: (_, key, value) => { setPromoOverride(currentPromotion(), key, value); return true; }
    });
  }

  // 목록·이력에 쓰는 이름: 연동 배너는 현재 화면에 쓰는 제목(수정값 우선), 직접 등록은 프로모션명
  function promoDisplayName(promo) {
    return promo.source ? (AdCenter.resolveBanner(promo).title || promo.label) : promo.label;
  }

  // syncInputs=false: 입력 중에는 입력칸 값을 다시 쓰지 않고(커서·지우기 동작 유지) 상태 표시만 갱신합니다.
  function renderLinkedPanel(promo, syncInputs = true) {
    const linked = Boolean(promo.source);
    $$('[data-override-state="linkUrl"], [data-override-reset="linkUrl"]').forEach(element => { element.hidden = !linked; });
    if (!linked) return;
    const view = AdCenter.resolveBanner(promo);
    const kind = AdCenter.kindOf(promo);
    const original = view.original;
    $("#promoKindChip").textContent = kind.label;
    $("#promoKindChip").className = `promo-kind-chip ${kind.key}`;
    const metaRows = [
      ["원본 배너 ID", escapeHtml(view.sourceId)],
      ["원본 운영 상태", `<span class="promo-source-state ${view.sourceState}">${escapeHtml(view.sourceStateLabel)}</span>`],
      ["원본 운영 기간", original ? `${escapeHtml(scheduleDateLabel(original.openDate))} ~ ${escapeHtml(scheduleDateLabel(original.closeDate))}` : "-"],
      ["원본 갱신일시", original ? escapeHtml(original.updatedAt) : "-"],
      ["연동일", escapeHtml(promo.source.linkedAt || "-")]
    ];
    $("#promoLinkedMeta").innerHTML = metaRows.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("");
    if (syncInputs) {
      setCopyValue("promoLinkedTitle", view.title);
      setCopyValue("promoLinkedContent", view.content);
      setCopyValue("promoUrlInput", view.linkUrl);
    }
    const image = $("#promoLinkedImage");
    image.style.backgroundImage = view.imageUrl ? `url("${view.imageUrl.replace(/"/g, "%22")}")` : "none";
    image.classList.toggle("empty", !view.imageUrl);
    AdCenter.OVERRIDE_KEYS.forEach(key => {
      const overridden = Boolean(view.overridden[key]);
      $$(`[data-override-state="${key}"]`).forEach(element => {
        element.textContent = overridden ? "수정됨" : "원본 연동";
        element.className = `override-state ${overridden ? "is-edited" : "is-synced"}`;
        element.title = overridden && original ? `원본: ${original[key]}` : "";
      });
      $$(`[data-override-reset="${key}"]`).forEach(button => { button.hidden = !overridden; });
    });
    $("#promoRestoreBtn").disabled = kind.key !== "linked-edited" || view.sourceMissing;
    const alertText = { deleted: "광고센터에서 삭제된 기획전입니다. Front에 노출되지 않습니다. 필요 없으면 목록에서 삭제해 주세요.", ended: "광고센터에서 운영이 종료된 기획전입니다. 노출 기간과 관계없이 Front에 노출되지 않습니다." }[view.sourceState] || "";
    $("#promoSourceAlert").hidden = !alertText;
    $("#promoSourceAlert").textContent = alertText;
  }

  function restorePromoField(key) {
    const promo = currentPromotion();
    if (!promo?.source || !promo.source.overrides?.[key]) return;
    const before = promo.source.overrides[key];
    delete promo.source.overrides[key];
    touchCurrentPromotion();
    setDirty();
    recordHistory(`하단 프로모션 ‘${promoDisplayName(promo)}’ ${OVERRIDE_LABELS[key]} 원본값 사용`, { areaKey: "promotion", area: "공통 설정 > 하단 프로모션", type: "수정", item: OVERRIDE_LABELS[key], before: `수정값 ${before}`, after: "원본값 사용" });
    renderPromotionSettings();
    toast(`${OVERRIDE_LABELS[key]}을(를) 원본 값으로 되돌렸습니다.`, "success");
  }

  // 원본으로 복원: 제목·내용·이미지·URL 수정값과 직접 지정한 노출 기간을 모두 되돌립니다. 노출 여부·순서·새창 열기는 유지합니다.
  function restorePromoAll() {
    const promo = currentPromotion();
    if (!promo?.source || AdCenter.kindOf(promo).key !== "linked-edited") return;
    if (!window.confirm("수정한 제목·내용·이미지·URL·노출 기간을 모두 광고센터 원본 값으로 되돌립니다.\n노출 여부와 노출 순서는 그대로 유지됩니다. 계속할까요?")) return;
    promo.source.overrides = {};
    promo.displayType = "source";
    promo.startDate = promo.startTime = promo.endDate = promo.endTime = "";
    touchCurrentPromotion();
    setDirty();
    recordHistory(`하단 프로모션 ‘${promoDisplayName(promo)}’ 원본으로 복원`, { areaKey: "promotion", area: "공통 설정 > 하단 프로모션", type: "수정", item: "원본으로 복원", before: "연동·수정", after: "연동" });
    renderPromotionSettings();
    toast("광고센터 원본 값으로 복원했습니다.", "success");
  }

  function renderPromotionManager() {
    const promotions = commonPageSettings().promotions;
    if (promotions.length && !promotions.some(promo => promo.id === activePromotionId)) activePromotionId = promotions[0].id;
    $("#promoCount").textContent = `${promotions.length}개`;
    const editorOpen = promoManagerMode === "editor" && Boolean(currentPromotion());
    $("#promoListView").hidden = editorOpen;
    $("#promoEditorView").hidden = !editorOpen;
    $("#promoSetList").innerHTML = promotions.length ? promotions.map((promo, index) => {
      const view = AdCenter.resolveBanner(promo);
      const kind = AdCenter.kindOf(promo);
      const name = view.title || promo.label;
      const typeText = promo.source ? `광고센터 원본 ID ${view.sourceId}` : (promo.bannerType === "image" ? "통이미지형" : `디자인형 · ${view.title || "-"}`);
      return `
      <article class="promo-admin-row" data-promo-set="${escapeHtml(promo.id)}" data-promo-kind="${kind.key}">
        <div class="hero-admin-order"><strong>${String(index + 1).padStart(2, "0")}</strong><span><button data-promo-move="up" data-promo-id="${escapeHtml(promo.id)}" ${index === 0 ? "disabled" : ""} title="위로">↑</button><button data-promo-move="down" data-promo-id="${escapeHtml(promo.id)}" ${index === promotions.length - 1 ? "disabled" : ""} title="아래로">↓</button></span></div>
        ${promotionThumbMarkup(promo)}
        <div class="promo-admin-info"><strong class="hero-admin-name" title="${escapeHtml(name)}">${escapeHtml(name)}${view.linkUrl ? '<small class="hero-link-badge">LINK</small>' : ""}</strong><span title="${escapeHtml(typeText)}">${escapeHtml(typeText)}</span></div>
        <div class="promo-kind-cell"><span class="promo-kind-chip ${kind.key}">${kind.label}</span>${promo.source ? `<small class="promo-source-state ${view.sourceState}">원본 ${escapeHtml(view.sourceStateLabel)}</small>` : ""}</div>
        <label class="hero-admin-visible" title="프로모션 노출"><span class="toggle"><input type="checkbox" data-promo-set-visible="${escapeHtml(promo.id)}" ${promo.common.visible ? "checked" : ""} /><span class="toggle-track"></span></span><strong>${promo.common.visible ? "ON" : "OFF"}</strong></label>
        ${schedulePeriodMarkup(promo)}
        <div class="promo-date-cell"><span class="hero-admin-date">${escapeHtml(String(promo.updatedAt || promo.createdAt || "-").slice(0, 10))}</span>${promo.source ? `<small class="promo-original-date" title="광고센터 원본 갱신일시 ${escapeHtml(view.original?.updatedAt || "-")}">원본 갱신<br>${escapeHtml(view.original?.updatedAt ? String(view.original.updatedAt).slice(0, 10) : "-")}</small>` : ""}</div>
        <div class="hero-admin-actions"><button class="btn small" data-promo-preview="${escapeHtml(promo.id)}">미리보기</button><button class="btn small" data-promo-edit="${escapeHtml(promo.id)}">수정</button><button class="btn small danger" data-promo-remove="${escapeHtml(promo.id)}">삭제</button></div>
      </article>`;
    }).join("") : '<div class="hero-admin-empty">등록된 하단 프로모션이 없습니다. [기획전 불러오기]로 쇼핑몰 추천 기획전을 불러오거나 [+ 직접 등록]으로 멤버십전용관 전용 배너를 등록해 주세요.</div>';

    if (editorOpen) {
      $("#promoEditorTitle").textContent = promoEditorIsNew ? "하단 프로모션 등록" : "하단 프로모션 수정";
      $("#promoEditorDoneBtn").textContent = promoEditorIsNew ? "등록 완료" : "수정 완료";
      renderPromotionSettings();
    }

    $$("[data-promo-edit]").forEach(button => button.addEventListener("click", () => openPromotionEditor(button.dataset.promoEdit, false)));
    $$("[data-promo-preview]").forEach(button => button.addEventListener("click", () => previewPromotion(button.dataset.promoPreview)));
    $$("[data-promo-set-visible]").forEach(input => input.addEventListener("change", () => {
      const promo = promotions.find(item => item.id === input.dataset.promoSetVisible);
      if (!promo) return;
      promo.common.visible = input.checked;
      promo.updatedAt = nowText();
      setDirty(`하단 프로모션 ‘${promo.label}’ 노출 ${input.checked ? "ON" : "OFF"}`);
      renderPromotionManager();
    }));
    $$("[data-promo-move]").forEach(button => button.addEventListener("click", () => {
      const fromIndex = promotions.findIndex(item => item.id === button.dataset.promoId);
      const toIndex = button.dataset.promoMove === "up" ? fromIndex - 1 : fromIndex + 1;
      if (fromIndex < 0 || toIndex < 0 || toIndex >= promotions.length) return;
      const [moved] = promotions.splice(fromIndex, 1);
      promotions.splice(toIndex, 0, moved);
      setDirty("하단 프로모션 순서 변경");
      renderPromotionManager();
    }));
    $$("[data-promo-remove]").forEach(button => button.addEventListener("click", () => {
      const index = promotions.findIndex(item => item.id === button.dataset.promoRemove);
      if (index < 0) return;
      const target = promotions[index];
      const confirmText = target.source
        ? "이 연동 기획전을 목록에서 삭제할까요?\n광고센터 원본은 삭제되지 않으며, 필요하면 [기획전 불러오기]에서 다시 불러올 수 있습니다. (수정한 내용은 사라집니다)"
        : "이 하단 프로모션을 삭제할까요?";
      if (!window.confirm(confirmText)) return;
      const [removed] = promotions.splice(index, 1);
      activePromotionId = promotions[Math.max(0, index - 1)]?.id || "";
      setDirty();
      recordHistory(`하단 프로모션 ‘${promoDisplayName(removed)}’ 삭제`, { areaKey: "promotion", area: "공통 설정 > 하단 프로모션", type: "삭제", item: removed.source ? `연동 기획전(원본 ID ${removed.source.id})` : "하단 프로모션" });
      renderPromotionManager();
    }));
  }

  function openPromotionEditor(promotionId, isNew) {
    if (!commonPageSettings().promotions.some(promo => promo.id === promotionId)) return;
    activePromotionId = promotionId;
    promoEditorIsNew = Boolean(isNew);
    promoManagerMode = "editor";
    renderPromotionManager();
  }

  function closePromotionEditor() {
    promoManagerMode = "list";
    promoEditorIsNew = false;
    renderPromotionManager();
  }

  function addPromotion() {
    const promotions = commonPageSettings().promotions;
    const timestamp = nowText();
    const promo = {
      id: `promotion-${Date.now()}`,
      label: `새 하단 프로모션 ${promotions.length + 1}`,
      bannerType: "design",
      design: { badge: "", title: "", subtitle: "", ctaLabel: "바로가기", colorPreset: PromoStyles.defaultId },
      image: { imageUrl: "", ctaLabel: "바로가기", title: "", subtitle: "" },
      common: { linkUrl: "", openNewWindow: false, visible: false },
      displayType: "always",
      startDate: "",
      startTime: "",
      endDate: "",
      endTime: "",
      createdAt: timestamp,
      updatedAt: timestamp
    };
    promotions.push(promo);
    activePromotionId = promo.id;
    setDirty(`하단 프로모션 ‘${promo.label}’ 추가`);
    openPromotionEditor(promo.id, true);
    toast("새 배너 직접 등록 화면을 열었습니다.", "success");
  }

  /*
   * 기획전 불러오기 (2안 · 수동 연동)
   * - 쇼핑몰 광고센터 > 추천 기획전 > 하단 배너 목록을 팝업으로 보여 주고, 운영자가 고른 기획전만 편성 목록 마지막에 추가합니다.
   * - 팝업을 열 때마다 최신 광고센터 데이터를 조회합니다. 새 기획전은 팝업 목록에는 자동으로 보이지만 편성 목록에는 자동 추가하지 않습니다.
   * - 한 번 불러온 기획전은 원본 배너 ID(source.id)로 연동 관계를 유지하고, 이후 원본 수정·기간 변경·운영 종료·삭제는 자동 반영됩니다.
   * - 운영 종료·삭제된 기획전은 불러오기 대상에서 제외하고, 이미 등록된 기획전은 '등록됨'으로 표시하며 선택할 수 없습니다.
   * 광고센터 원본은 읽기만 하고 변경하지 않습니다.
   */
  const adImport = { items: [], selected: new Set(), query: "", fetchedAt: "", loading: false, requestId: 0 };

  const registeredSourceIds = () => new Set(commonPageSettings().promotions.filter(promo => promo.source).map(promo => String(promo.source.id)));

  function setAdImportOpen(open) {
    $("#adImportBackdrop").classList.toggle("open", open);
    $("#adImportBackdrop").setAttribute("aria-hidden", open ? "false" : "true");
  }

  async function openAdImport() {
    adImport.selected.clear();
    adImport.query = "";
    adImport.items = [];
    adImport.loading = true;
    const requestId = ++adImport.requestId;
    $("#adImportSearch").value = "";
    renderAdImport();
    setAdImportOpen(true);
    $("#adImportSearch").focus();
    const result = await AdCenter.fetchLatest(); // 진입 시 최신 광고센터 데이터 조회
    if (requestId !== adImport.requestId) return;
    adImport.items = result.items.filter(item => AdCenter.isImportable(item));
    adImport.fetchedAt = result.fetchedAt;
    adImport.loading = false;
    renderAdImport();
  }

  function closeAdImport() {
    adImport.requestId += 1;
    setAdImportOpen(false);
  }

  function renderAdImport() {
    const list = $("#adImportList");
    $("#adImportFetched").textContent = adImport.fetchedAt ? `광고센터 조회 ${adImport.fetchedAt}` : "";
    if (adImport.loading) {
      $("#adImportSummary").textContent = "광고센터에서 최신 기획전 목록을 조회하고 있습니다…";
      list.innerHTML = '<div class="ad-import-empty">조회 중…</div>';
      updateAdImportFooter();
      return;
    }
    const registered = registeredSourceIds();
    const query = adImport.query.trim().toLowerCase();
    const rows = adImport.items.filter(item => !query || item.title.toLowerCase().includes(query));
    $("#adImportSummary").textContent = query ? `검색 결과 ${rows.length}개 (불러올 수 있는 기획전 ${adImport.items.length}개 중)` : `불러올 수 있는 기획전 ${adImport.items.length}개`;
    list.innerHTML = rows.length ? rows.map(item => {
      const isRegistered = registered.has(String(item.id));
      const state = AdCenter.stateOf(item);
      const selected = adImport.selected.has(String(item.id));
      return `
        <div class="clip-search-result ad-import-row ${isRegistered ? "is-added" : ""} ${selected ? "selected" : ""}" data-ad-row="${escapeHtml(item.id)}">
          <input class="clip-search-select" type="checkbox" data-ad-select="${escapeHtml(item.id)}" aria-label="${escapeHtml(item.title)} 선택" ${isRegistered ? "disabled" : ""} ${selected ? "checked" : ""} />
          <img src="${escapeHtml(item.imageUrl)}" alt="" />
          <span class="clip-search-result-copy">
            <span>배너 ID ${escapeHtml(item.id)}</span>
            <strong title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</strong>
            <span class="clip-search-meta"><em>오픈일 ${escapeHtml(scheduleDateLabel(item.openDate))}</em><em>마감일 ${escapeHtml(scheduleDateLabel(item.closeDate))}</em></span>
          </span>
          <span class="clip-search-result-actions">
            <span class="promo-source-state ${state}">${escapeHtml(AdCenter.STATE_LABEL[state])}</span>
            ${isRegistered ? '<span class="ad-import-registered">등록됨</span>' : ""}
          </span>
        </div>`;
    }).join("") : `<div class="ad-import-empty">${query ? "검색 조건에 맞는 기획전이 없습니다." : "불러올 수 있는 기획전이 없습니다."}</div>`;
    $$("[data-ad-select]").forEach(input => input.addEventListener("change", () => {
      if (input.checked) adImport.selected.add(input.dataset.adSelect);
      else adImport.selected.delete(input.dataset.adSelect);
      input.closest("[data-ad-row]").classList.toggle("selected", input.checked);
      updateAdImportFooter();
    }));
    updateAdImportFooter();
  }

  // 지금 목록(검색 결과)에서 선택할 수 있는 기획전. 이미 등록된("등록됨") 기획전은 제외합니다.
  function selectableAdImportItems() {
    if (adImport.loading) return [];
    const registered = registeredSourceIds();
    const query = adImport.query.trim().toLowerCase();
    return adImport.items.filter(item => (!query || item.title.toLowerCase().includes(query)) && !registered.has(String(item.id)));
  }

  function updateAdImportFooter() {
    const registered = registeredSourceIds();
    const count = [...adImport.selected].filter(id => !registered.has(id)).length;
    $("#adImportSelectedCount").textContent = String(count);
    $("#adImportApply").disabled = adImport.loading || count === 0;
    // 전체 선택: 보이는 목록의 선택 가능한 기획전을 기준으로 체크·부분 선택(−)·비활성 상태를 맞춥니다.
    const selectable = selectableAdImportItems();
    const chosen = selectable.filter(item => adImport.selected.has(String(item.id))).length;
    const all = $("#adImportSelectAll");
    all.disabled = selectable.length === 0;
    all.checked = selectable.length > 0 && chosen === selectable.length;
    all.indeterminate = chosen > 0 && chosen < selectable.length;
    $("#adImportSelectAllLabel").textContent = adImport.query.trim() ? "검색 결과 전체 선택" : "전체 선택";
  }

  // 전체 선택/해제: 보이는 목록에서 선택 가능한 기획전만 대상으로 하며 표시 순서대로 선택합니다(검색으로 가려진 기존 선택은 유지).
  function toggleAdImportAll(checked) {
    const targets = selectableAdImportItems().map(item => String(item.id));
    targets.forEach(id => adImport.selected.delete(id)); // 다시 넣어서 보이는 순서대로 정렬
    if (checked) targets.forEach(id => adImport.selected.add(id));
    $$("[data-ad-select]").forEach(input => {
      if (input.disabled) return;
      input.checked = checked;
      input.closest("[data-ad-row]").classList.toggle("selected", checked);
    });
    updateAdImportFooter();
  }

  // 선택한 기획전을 편성 목록 마지막 순서에 연동 배너로 추가합니다. 노출 여부 기본값 ON, 노출 기간은 원본 기간 연동입니다.
  function applyAdImport() {
    const registered = registeredSourceIds();
    const ids = [...adImport.selected].filter(id => !registered.has(id));
    if (!ids.length) return;
    const promotions = commonPageSettings().promotions;
    const timestamp = nowText();
    const added = [];
    const skipped = [];
    ids.forEach(id => {
      const latest = AdCenter.get(id); // 불러오는 시점의 최신 원본으로 다시 확인
      if (!latest || !AdCenter.isImportable(latest)) { skipped.push(id); return; }
      const promo = {
        id: `promotion-ad-${latest.id}-${Date.now().toString(36)}`,
        label: latest.title,
        bannerType: "design",
        design: { badge: "", title: "", subtitle: "", ctaLabel: "바로가기", colorPreset: PromoStyles.defaultId },
        image: { imageUrl: "", ctaLabel: "바로가기", title: "", subtitle: "" },
        common: { linkUrl: "", openNewWindow: false, visible: true },
        displayType: "source",
        startDate: "", startTime: "", endDate: "", endTime: "",
        source: { type: "adcenter", id: String(latest.id), linkedAt: timestamp, overrides: {} },
        createdAt: timestamp,
        updatedAt: timestamp
      };
      promotions.push(promo);
      added.push(promo);
    });
    closeAdImport();
    if (!added.length) { toast("운영 종료되었거나 삭제된 기획전은 불러올 수 없습니다.", "error"); return; }
    activePromotionId = added[0].id;
    setDirty();
    recordHistory(`하단 프로모션 기획전 ${added.length}건 불러오기`, { areaKey: "promotion", area: "공통 설정 > 하단 프로모션", type: "등록", item: "기획전 불러오기", before: "-", after: added.map(promo => `${promo.label}(원본 ID ${promo.source.id})`).join(", ") });
    renderPromotionManager();
    toast(skipped.length ? `선택한 기획전을 불러왔습니다. (운영 종료·삭제 ${skipped.length}건 제외)` : "선택한 기획전을 불러왔습니다.", "success");
  }

  function renderPromotionSettings() {
    const promo = currentPromotion();
    if (!promo) return;
    // 광고센터 연동 배너는 제목·내용·이미지·URL을 "원본 연동 / 수정됨"으로 보여 주는 연동 패널을 쓰고, 배너 유형·디자인형/통이미지형 설정은 직접 등록 배너에만 보입니다.
    const linked = Boolean(promo.source);
    const view = AdCenter.resolveBanner(promo);
    $("#promoLinkedPanel").hidden = !linked;
    $("#promoNameField").hidden = linked;
    $(".promo-type-area").hidden = linked;
    setCopyValue("promoNameInput", promo.label);
    $("#promoEditorLabel").textContent = (linked ? view.title : promo.label) || "이름 없는 프로모션";
    renderScheduleFields("promo", promo);
    $("#promoTypeDesign").checked = promo.bannerType === "design";
    $("#promoTypeImage").checked = promo.bannerType === "image";
    $("#promoDesignSettings").hidden = linked || promo.bannerType !== "design";
    $("#promoImageSettings").hidden = linked || promo.bannerType !== "image";
    setCopyValue("promoBadgeInput", promo.design.badge);
    setCopyValue("promoTitleInput", promo.design.title);
    setCopyValue("promoSubtitleInput", promo.design.subtitle);
    setCopyValue("promoCtaInput", promo.design.ctaLabel);
    setCopyValue("promoImageTitleInput", promo.image.title);
    setCopyValue("promoImageSubtitleInput", promo.image.subtitle);
    setCopyValue("promoImageCtaInput", promo.image.ctaLabel);
    setCopyValue("promoUrlInput", linked ? view.linkUrl : promo.common.linkUrl);
    $("#promoOpenNewWindowInput").checked = promo.common.openNewWindow;
    $("#promoOpenNewWindowLabel").textContent = promo.common.openNewWindow ? "ON" : "OFF";
    $("#promoCommonVisibleInput").checked = promo.common.visible;
    $("#promoCommonVisibleLabel").textContent = promo.common.visible ? "ON" : "OFF";
    // 배경 스타일 선택 영역(단일 선택, 4열). 선택값은 통이미지형으로 전환해도 design.colorPreset에 그대로 남습니다.
    const styleState = PromoStyles.resolve(promo.design.colorPreset);
    $("#promoColorPresets").innerHTML = promotionPresets.map(preset => {
      const selected = styleState.known && preset.id === styleState.preset.id;
      return `<button type="button" class="promo-preset-card${selected ? " selected" : ""}" data-promo-preset="${preset.id}" aria-pressed="${selected}" title="${preset.label} · ${preset.from} → ${preset.to}" style="background:${preset.gradient}">${preset.label}</button>`;
    }).join("");
    // 저장값이 현재 목록에 없으면(이전 버전의 브라운·노랑·흰색·검정 등) 저장값은 그대로 두고 안내만 표시합니다.
    const presetNotice = $("#promoPresetNotice");
    presetNotice.hidden = styleState.known;
    if (!styleState.known) {
      const legacyName = PromoStyles.legacyLabels[styleState.savedId] || styleState.savedId || "미지정";
      presetNotice.textContent = `저장된 배경 스타일(${legacyName})은 더 이상 제공되지 않아 기본 스타일(${PromoStyles.defaultPreset.label})로 표시됩니다. 아래에서 스타일을 선택하면 저장됩니다.`;
    }
    $$('[data-promo-preset]').forEach(button => button.addEventListener("click", () => {
      const selectedPreset = promotionPresets.find(item => item.id === button.dataset.promoPreset);
      if (!selectedPreset) return;
      promo.design.colorPreset = selectedPreset.id;
      touchCurrentPromotion();
      setDirty(`하단 배너 배경 ${selectedPreset.label} 프리셋 선택`);
      renderPromotionSettings();
    }));
    const imagePreview = $("#promoImageAdminPreview");
    imagePreview.classList.toggle("empty", !promo.image.imageUrl);
    imagePreview.style.backgroundImage = promo.image.imageUrl ? `url("${promo.image.imageUrl.replace(/"/g, "%22")}")` : "none";
    renderLinkedPanel(promo);
    renderPromotionLivePreview();
  }

  function switchAdminView(nextView) {
    if (nextView === currentAdminView && !historyViewOpen) {
      // 이미 공통 설정 화면이면 상단 [공통 설정] 탭은 편집 화면에서 목록으로 돌아가는 역할을 합니다.
      if (nextView === "main") returnToMainList();
      return;
    }
    if (dirty && !window.confirm("저장하지 않은 변경사항이 있습니다. 이 페이지를 나가시겠습니까?")) return;
    currentAdminView = nextView;
    historyViewOpen = false;
    renderAdminView();
    renderStatus();
    renderAudit();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderSectionBadges(section) {
    const selected = section.badges || [];
    $$("[data-section-badge]").forEach(button => {
      const on = selected.includes(button.dataset.sectionBadge);
      button.classList.toggle("on", on);
      button.classList.toggle("limit", !on && selected.length >= SECTION_BADGE_LIMIT);
      button.setAttribute("aria-pressed", String(on));
    });
  }

  function toggleSectionBadge(label) {
    const section = currentSection();
    const selected = section.badges || [];
    const on = selected.includes(label);
    if (!on && selected.length >= SECTION_BADGE_LIMIT) { toast(`배지/라벨은 최대 ${SECTION_BADGE_LIMIT}개까지 선택할 수 있습니다.`, "error"); return; }
    section.badges = SECTION_BADGES.filter(item => item === label ? !on : selected.includes(item));
    recordHistory("섹션 배지 변경", { before: selected.join(", ") || "-", after: section.badges.join(", ") || "-" });
    renderSectionBadges(section);
    setDirty();
  }

  function renderSectionExposureSettings() {
    const section = currentSection();
    currentSectionId = section.id;
    const sectionIndex = currentMonth().sections.findIndex(item => item.id === section.id) + 1;
    $("#selectedSectionNumber").textContent = String(sectionIndex).padStart(2, "0");
    $("#selectedAdminName").textContent = section.adminName;
    setCopyValue("sectionDisplayTitleInput", section.displayTitle);
    setCopyValue("sectionSubtitleInput", section.subtitle);
    renderSectionBadges(section);
    $("#sectionVisibleInput").checked = section.visible;
    $("#sectionVisibleLabel").textContent = section.visible ? "ON" : "OFF";
    const deleteButton = $("#deleteCurrentSectionBtn");
    const totalContentCount = sectionContentCount(section);
    const canDelete = monthSections().length > 1 && totalContentCount === 0;
    deleteButton.disabled = !canDelete;
    deleteButton.title = monthSections().length <= 1
      ? "마지막 섹션은 삭제할 수 없습니다."
      : totalContentCount
        ? `이 월에 편성된 콘텐츠 ${totalContentCount}건을 먼저 삭제해 주세요.`
        : "이 월에서 콘텐츠가 없는 섹션을 삭제합니다.";

    const hasFeaturedCard = section.layoutTheme === "event-showcase";
    $("#featuredCardSettings").hidden = !hasFeaturedCard;
    if (hasFeaturedCard) {
      setCopyValue("featuredTitleInput", section.featuredTitle);
      setCopyValue("featuredDescriptionInput", section.featuredDescription);
      setCopyValue("featuredCtaInput", section.featuredCta);
      $("#featuredImagePreview").src = section.featuredImage || section.items[0]?.thumbnail || "이미지/추석행사 All-in-one.png";
    }
  }

  function dragIcon() {
    return '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="8" cy="6" r="1.5"/><circle cx="8" cy="12" r="1.5"/><circle cx="8" cy="18" r="1.5"/><circle cx="16" cy="6" r="1.5"/><circle cx="16" cy="12" r="1.5"/><circle cx="16" cy="18" r="1.5"/></svg>';
  }

  function editIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5Z"/></svg>';
  }

  function deleteIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/></svg>';
  }

  function curationRowMarkup(item, order, scope = "section") {
    const isTheme = scope === "theme";
    const attributePrefix = isTheme ? "theme-content-" : "";
    const rowAttribute = isTheme ? "data-theme-item-id" : "data-item-id";
    const isUrl = item.source === "url";
    const originClass = isUrl ? "url" : (item.source === "recommended" ? "recommended" : "");
    const originLabel = isUrl ? "URL" : (item.source === "recommended" ? "추천" : "수동");
    const itemIdentifier = isUrl ? `URL ${item.link || "-"}` : `ID ${item.id}`;
    const accessClass = item.access === "무료" ? "access-free" : (isUrl ? "access-link" : "access-paid");
    return `
      <tr draggable="true" ${rowAttribute}="${escapeHtml(item.id)}">
        <td class="col-order"><div class="order-cell"><button class="drag-handle" aria-label="순서 변경">${dragIcon()}</button><span class="order-number">${String(order).padStart(2, "0")}</span></div></td>
        <td><img class="thumb" src="${escapeHtml(item.thumbnail || "")}" alt="" /></td>
        <td><strong class="content-name" title="${escapeHtml(item.displayTitle || item.title)}">${escapeHtml(item.displayTitle || item.title)}</strong><div class="content-meta"><span title="${escapeHtml(itemIdentifier)}">${escapeHtml(itemIdentifier)}</span><span class="origin-badge ${originClass}">${originLabel}</span></div></td>
        <td><span class="type-badge">${escapeHtml(item.type || "-")}</span></td>
        <td><span class="${accessClass}">${escapeHtml(item.access || "-")}</span></td>
        <td><span class="point">${item.points ? `${Number(item.points).toLocaleString("ko-KR")}P` : "-"}</span></td>
        <td class="col-flag"><label class="toggle" title="추천 콘텐츠"><input type="checkbox" data-${attributePrefix}recommended-id="${escapeHtml(item.id)}" ${item.recommended ? "checked" : ""} /><span class="toggle-track"></span></label></td>
        <td class="col-flag"><label class="toggle" title="신규 콘텐츠"><input type="checkbox" data-${attributePrefix}new-id="${escapeHtml(item.id)}" ${item.isNew ? "checked" : ""} /><span class="toggle-track"></span></label></td>
        <td class="col-visible"><label class="toggle" title="Front 노출"><input type="checkbox" data-${attributePrefix}visible-id="${escapeHtml(item.id)}" ${item.visible !== false ? "checked" : ""} /><span class="toggle-track"></span></label></td>
        <td class="col-manage"><div class="row-actions"><button class="row-action" data-${attributePrefix}edit-id="${escapeHtml(item.id)}" title="수정">${editIcon()}</button><button class="row-action delete" data-${attributePrefix}delete-id="${escapeHtml(item.id)}" title="삭제">${deleteIcon()}</button></div></td>
      </tr>`;
  }

  function renderTable() {
    const section = currentSection();
    const query = $("#contentSearch").value.trim().toLowerCase();
    const filtered = section.items.filter(item => !query || item.displayTitle.toLowerCase().includes(query) || item.id.includes(query) || String(item.link || "").toLowerCase().includes(query));
    $("#contentCount").textContent = `${section.items.length}개`;

    if (!filtered.length) {
      $("#contentTableBody").innerHTML = `
        <tr><td colspan="10" class="empty-state">
          <div class="empty-icon">＋</div>
          <strong>${query ? "검색 결과가 없습니다." : "아직 편성된 콘텐츠가 없습니다."}</strong>
          <p>${query ? "다른 콘텐츠명, ID 또는 URL로 검색해 보세요." : "클립을 검색하거나 URL 링크를 등록해 콘텐츠를 추가해 보세요."}</p>
          ${query ? "" : '<button class="btn small primary" data-empty-add>콘텐츠 추가</button>'}
        </td></tr>`;
      const addButton = $("[data-empty-add]");
      if (addButton) addButton.addEventListener("click", () => openContentDrawer("section"));
      return;
    }

    $("#contentTableBody").innerHTML = filtered.map(item => {
      const order = section.items.findIndex(candidate => candidate.id === item.id) + 1;
      return curationRowMarkup(item, order, "section");
    }).join("");

    bindTableEvents();
  }

  async function deleteSectionById(sectionId) {
    const structureBlock = lockBlockFor(STRUCTURE_SCOPE);
    if (structureBlock) { toast(editLockMessage(structureBlock, STRUCTURE_SCOPE), "error"); return false; }
    const sections = monthSections();
    const sectionIndex = sections.findIndex(section => section.id === sectionId);
    const section = sections[sectionIndex];
    if (!section) return false;
    const totalContentCount = sectionContentCount(section);
    if (totalContentCount) {
      toast(`이 월에 편성된 콘텐츠 ${totalContentCount}건이 있어 삭제할 수 없습니다.`, "error");
      return false;
    }
    if (sections.length <= 1) {
      toast("섹션은 최소 1개가 필요합니다.", "error");
      return false;
    }
    const accepted = await confirmAction({
      title: "섹션을 삭제할까요?",
      body: `‘${section.adminName}’ 섹션과 연결된 상단 카테고리를 ${formatMonth(currentMonthKey)}에서 함께 삭제합니다. 다른 월에는 영향이 없습니다.`,
      okText: "섹션 삭제",
      danger: true
    });
    if (!accepted) return false;

    currentMonth().sections = sections.filter(item => item.id !== section.id);
    currentMonth().pageSettings.categories = currentMonth().pageSettings.categories.filter(category => category.targetSectionId !== section.id);
    if (currentSectionId === section.id) {
      currentSectionId = monthSections()[Math.min(sectionIndex, monthSections().length - 1)].id;
    }
    setDirty(`‘${section.adminName}’ 섹션 영역 삭제`, STRUCTURE_SCOPE);
    renderAll();
    toast(`${formatMonth(currentMonthKey)}의 빈 섹션과 연결 카테고리를 삭제했습니다.`, "success");
    return true;
  }

  function bindTableEvents() {
    $$('[data-recommended-id]').forEach(input => input.addEventListener("change", () => {
      const item = currentSection().items.find(candidate => candidate.id === input.dataset.recommendedId);
      if (!item) return;
      item.recommended = input.checked;
      setDirty(`‘${item.displayTitle}’ 추천 ${item.recommended ? "ON" : "OFF"}`);
    }));
    $$('[data-new-id]').forEach(input => input.addEventListener("change", () => {
      const item = currentSection().items.find(candidate => candidate.id === input.dataset.newId);
      if (!item) return;
      item.isNew = input.checked;
      setDirty(`‘${item.displayTitle}’ 신규 ${item.isNew ? "ON" : "OFF"}`);
    }));
    $$('[data-visible-id]').forEach(input => input.addEventListener("change", () => {
      const item = currentSection().items.find(candidate => candidate.id === input.dataset.visibleId);
      if (!item) return;
      item.visible = input.checked;
      setDirty(`‘${item.displayTitle}’ 노출 상태 변경`);
    }));

    $$('[data-edit-id]').forEach(button => button.addEventListener("click", () => editContent(button.dataset.editId)));
    $$('[data-delete-id]').forEach(button => button.addEventListener("click", () => deleteContent(button.dataset.deleteId)));

    $$("#contentTableBody tr[data-item-id]").forEach(row => {
      row.addEventListener("dragstart", event => {
        dragItemId = row.dataset.itemId;
        row.classList.add("dragging");
        event.dataTransfer.effectAllowed = "move";
      });
      row.addEventListener("dragend", () => {
        dragItemId = null;
        row.classList.remove("dragging");
        $$(".drag-over").forEach(element => element.classList.remove("drag-over"));
      });
      row.addEventListener("dragover", event => { event.preventDefault(); row.classList.add("drag-over"); });
      row.addEventListener("dragleave", () => row.classList.remove("drag-over"));
      row.addEventListener("drop", event => {
        event.preventDefault();
        row.classList.remove("drag-over");
        reorderContent(dragItemId, row.dataset.itemId);
      });
    });
  }

  function parseHistoryDate(value) {
    const date = new Date(String(value || "").replace(" ", "T"));
    return Number.isNaN(date.getTime()) ? null : date;
  }

  function allHistoryEntries() {
    const monthlyEntries = Object.entries(state.months).flatMap(([monthKey, month]) =>
      (month.history || []).map((item, index) => normalizeHistoryEntry(item, monthKey, index))
    );
    const commonEntries = (commonSettings().history || []).map((item, index) => normalizeHistoryEntry(item, "common", index));
    return [...commonEntries, ...monthlyEntries].sort((a, b) => (parseHistoryDate(b.at)?.getTime() || 0) - (parseHistoryDate(a.at)?.getTime() || 0));
  }

  function populateHistoryAdminFilter() {
    const select = $("#historyAdminFilter");
    const previous = select.value || "all";
    const admins = [...new Set(allHistoryEntries().map(item => item.by).filter(Boolean))];
    select.innerHTML = '<option value="all">전체</option>' + admins.map(name => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join("");
    select.value = admins.includes(previous) ? previous : "all";
  }

  function historyPeriodStart(period, reference) {
    const start = new Date(reference);
    if (period === "1m") start.setMonth(start.getMonth() - 1);
    else if (period === "3m") start.setMonth(start.getMonth() - 3);
    else if (period === "6m") start.setMonth(start.getMonth() - 6);
    else start.setFullYear(start.getFullYear() - 1);
    start.setHours(0, 0, 0, 0);
    return start;
  }

  function applyHistoryFilters(resetPage = true) {
    const period = $("#historyPeriodFilter").value;
    const area = $("#historyAreaFilter").value;
    const type = $("#historyTypeFilter").value;
    const admin = $("#historyAdminFilter").value;
    const now = new Date();
    const oneYearAgo = historyPeriodStart("1y", now);
    let start = historyPeriodStart(period === "custom" ? "1y" : period, now);
    let end = now;

    if (period === "custom") {
      const customStart = $("#historyStartDate").value ? new Date(`${$("#historyStartDate").value}T00:00:00`) : null;
      const customEnd = $("#historyEndDate").value ? new Date(`${$("#historyEndDate").value}T23:59:59`) : null;
      if (customStart && customStart > oneYearAgo) start = customStart;
      if (customEnd && customEnd < now) end = customEnd;
      if (customStart && customStart < oneYearAgo) toast("변경 이력은 최근 1년 범위에서 조회할 수 있습니다.");
      if (start > end) { toast("시작일은 종료일보다 빠르게 설정해주세요.", "error"); return; }
    }

    historyResults = allHistoryEntries().filter(item => {
      const at = parseHistoryDate(item.at);
      if (!at || at < oneYearAgo || at < start || at > end) return false;
      if (area !== "all" && item.areaKey !== area) return false;
      if (type !== "all" && (type === "수정" ? !item.type.includes("수정") : item.type !== type)) return false;
      if (admin !== "all" && item.by !== admin) return false;
      return true;
    });
    if (resetPage) historyPage = 1;
    renderHistoryTable();
  }

  function renderHistoryTable() {
    const totalPages = Math.max(1, Math.ceil(historyResults.length / HISTORY_PAGE_SIZE));
    historyPage = Math.min(historyPage, totalPages);
    const startIndex = (historyPage - 1) * HISTORY_PAGE_SIZE;
    const pageItems = historyResults.slice(startIndex, startIndex + HISTORY_PAGE_SIZE);
    $("#historyResultCount").textContent = `총 ${historyResults.length}건`;
    $("#historyTableBody").innerHTML = pageItems.length ? pageItems.map(item => `
      <tr>
        <td>${escapeHtml(item.at)}</td>
        <td>${escapeHtml(item.by)}</td>
        <td>${escapeHtml(item.area)}</td>
        <td><span class="history-type-pill">${escapeHtml(item.type)}</span></td>
        <td>${escapeHtml(item.action)}</td>
        <td>${escapeHtml(item.monthLabel)}</td>
        <td><button class="history-detail-btn" data-history-detail="${escapeHtml(item.id)}">상세</button></td>
      </tr>
    `).join("") : '<tr class="history-empty-row"><td colspan="7">조건에 맞는 변경 이력이 없습니다.</td></tr>';
    $$('[data-history-detail]').forEach(button => button.addEventListener("click", () => openHistoryDetail(button.dataset.historyDetail)));
    renderHistoryPagination(totalPages);
  }

  function renderHistoryPagination(totalPages) {
    const pageButtons = Array.from({ length: totalPages }, (_, index) => index + 1).map(page =>
      `<button class="history-page-btn${page === historyPage ? " active" : ""}" data-history-page="${page}" aria-label="${page}페이지">${page}</button>`
    ).join("");
    $("#historyPagination").innerHTML = `
      <button class="history-page-btn" data-history-page="${historyPage - 1}" ${historyPage === 1 ? "disabled" : ""}>이전</button>
      ${pageButtons}
      <button class="history-page-btn" data-history-page="${historyPage + 1}" ${historyPage === totalPages ? "disabled" : ""}>다음</button>
    `;
    $$('[data-history-page]').forEach(button => button.addEventListener("click", () => {
      if (button.disabled) return;
      historyPage = Number(button.dataset.historyPage);
      renderHistoryTable();
    }));
  }

  function renderHistory() {
    if (!historyViewOpen) return;
    populateHistoryAdminFilter();
    applyHistoryFilters(false);
  }

  function openHistoryView() {
    if (dirty && !window.confirm("저장하지 않은 변경사항이 있습니다. 이 페이지를 나가시겠습니까?")) return;
    historyViewOpen = true;
    historyPage = 1;
    if (!$("#historyStartDate").value || !$("#historyEndDate").value) {
      const end = new Date();
      const start = historyPeriodStart("3m", end);
      const dateValue = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      $("#historyStartDate").value = dateValue(start);
      $("#historyEndDate").value = dateValue(end);
    }
    renderAdminView();
    populateHistoryAdminFilter();
    applyHistoryFilters();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openHistoryDetail(id) {
    const item = allHistoryEntries().find(entry => entry.id === id);
    if (!item) return;
    $("#historyDetailItem").textContent = item.item;
    $("#historyDetailArea").textContent = item.area;
    $("#historyDetailType").textContent = item.type;
    $("#historyDetailMonth").textContent = item.monthLabel;
    $("#historyDetailBefore").textContent = item.before;
    $("#historyDetailAfter").textContent = item.after;
    $("#historyDetailBy").textContent = item.by;
    $("#historyDetailAt").textContent = item.at;
    $("#historyDetailBackdrop").classList.add("open");
    $("#historyDetailBackdrop").setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeHistoryDetail() {
    $("#historyDetailBackdrop").classList.remove("open");
    $("#historyDetailBackdrop").setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function renderAudit() {
    const target = currentAdminView === "main" ? commonSettings() : currentMonth();
    $("#lastModifiedAt").textContent = target.modifiedAt || "-";
    $("#lastModifiedBy").textContent = target.modifiedBy || "-";
  }

  function renderThemeManager() {
    const card = $("#themeManagementCard");
    const directCard = $("#directCurationCard");
    $("#sectionLayoutSettings").hidden = !contentStructureOpen;
    $("#openStructureBtn").classList.toggle("active", contentStructureOpen);
    if (contentStructureOpen) { directCard.hidden = true; card.hidden = true; return; }
    const themeMode = isThemeGroupSection();
    directCard.hidden = themeMode;
    card.hidden = !themeMode;
    if (!themeMode) return;

    const groups = currentSection().themeGroups || (currentSection().themeGroups = []);
    const active = currentTheme();
    const editorOpen = Boolean(activeThemeId && active);
    $("#themeListView").hidden = editorOpen;
    $("#themeEditorView").hidden = !editorOpen;

    if (editorOpen) {
      renderThemeEditor(active);
      return;
    }

    $("#themeList").innerHTML = groups.length ? groups.map((theme, index) => `
      <div class="theme-list-row" data-theme-id="${escapeHtml(theme.id)}">
        <span class="theme-list-order"><span>${String(index + 1).padStart(2, "0")}</span><span class="theme-order-actions"><button type="button" data-theme-up="${escapeHtml(theme.id)}" ${index === 0 ? "disabled" : ""} aria-label="위로 이동">▲</button><button type="button" data-theme-down="${escapeHtml(theme.id)}" ${index === groups.length - 1 ? "disabled" : ""} aria-label="아래로 이동">▼</button></span></span>
        <span>${theme.image ? `<img class="theme-list-thumb" src="${escapeHtml(theme.image)}" alt="" />` : '<span class="theme-list-thumb"></span>'}</span>
        <strong title="${escapeHtml(theme.name)}">${escapeHtml(theme.name)}</strong>
        <span class="theme-content-count">${theme.items.length}개</span>
        <label class="toggle"><input type="checkbox" data-theme-visible="${escapeHtml(theme.id)}" ${theme.visible ? "checked" : ""} /><span class="toggle-track"></span></label>
        <span>${escapeHtml(theme.updatedAt || "-")}</span>
        <span class="theme-row-actions"><button type="button" class="btn small" data-theme-edit="${escapeHtml(theme.id)}">수정</button><button type="button" class="btn small danger" data-theme-delete="${escapeHtml(theme.id)}">삭제</button></span>
      </div>`).join("") : '<div class="theme-empty"><strong>등록된 놀이 테마가 없습니다.</strong><span>테마를 등록하고 콘텐츠를 그룹으로 편성해 주세요.</span></div>';

    $$('[data-theme-edit]').forEach(button => button.addEventListener("click", () => openThemeEditor(button.dataset.themeEdit)));
    $$('[data-theme-visible]').forEach(input => input.addEventListener("change", () => {
      const theme = groups.find(item => item.id === input.dataset.themeVisible);
      if (!theme) return;
      theme.visible = input.checked;
      touchTheme(theme);
      setDirty(`‘${theme.name}’ 테마 노출 ${theme.visible ? "ON" : "OFF"}`);
      renderThemeManager();
    }));
    $$('[data-theme-up],[data-theme-down]').forEach(button => button.addEventListener("click", () => {
      const id = button.dataset.themeUp || button.dataset.themeDown;
      const from = groups.findIndex(item => item.id === id);
      const to = from + (button.dataset.themeUp ? -1 : 1);
      if (from < 0 || to < 0 || to >= groups.length) return;
      const [moved] = groups.splice(from, 1);
      groups.splice(to, 0, moved);
      touchTheme(moved);
      setDirty(`‘${moved.name}’ 테마 순서 변경`);
      renderThemeManager();
    }));
    $$('[data-theme-delete]').forEach(button => button.addEventListener("click", async () => {
      const theme = groups.find(item => item.id === button.dataset.themeDelete);
      if (!theme) return;
      const accepted = await confirmAction({ title: "테마를 삭제할까요?", body: `‘${theme.name}’ 테마와 소속 콘텐츠 편성 ${theme.items.length}건을 삭제합니다. 원본 클립자료는 삭제되지 않습니다.`, okText: "테마 삭제", danger: true });
      if (!accepted) return;
      currentSection().themeGroups = groups.filter(item => item.id !== theme.id);
      setDirty(`‘${theme.name}’ 테마 삭제`);
      renderThemeManager();
      renderSections();
    }));
  }

  function openThemeEditor(themeId) {
    activeThemeId = themeId;
    renderThemeManager();
  }

  function renderThemeEditor(theme) {
    $("#themeEditorTitle").textContent = theme.name === "새 놀이 테마" ? "테마 등록" : "테마 수정";
    $("#themeNameInput").value = theme.name;
    $("#themeSubtitleInput").value = theme.subtitle || "";
    $("#themeCtaInput").value = theme.ctaLabel || "";
    $("#themeUrlInput").value = theme.ctaUrl || "";
    $("#themeOpenNewWindowInput").checked = Boolean(theme.openNewWindow);
    $("#themeOpenNewWindowLabel").textContent = theme.openNewWindow ? "ON" : "OFF";
    $("#themeVisibleInput").checked = theme.visible !== false;
    $("#themeVisibleLabel").textContent = theme.visible !== false ? "ON" : "OFF";
    $("#themeImagePreview").innerHTML = theme.image ? `<img src="${escapeHtml(theme.image)}" alt="${escapeHtml(theme.name)} 대표 이미지" />` : "<span>대표 이미지를 등록해주세요.</span>";
    renderThemeContent(theme);
  }

  function renderThemeContent(theme) {
    $("#themeContentCount").textContent = `${theme.items.length}개`;
    $("#themeContentTableBody").innerHTML = theme.items.length
      ? theme.items.map((item, index) => curationRowMarkup(item, index + 1, "theme")).join("")
      : '<tr><td colspan="10" class="theme-content-empty">아직 등록된 콘텐츠가 없습니다. 콘텐츠 추가에서 클립 또는 URL 링크를 편성해 주세요.</td></tr>';

    $$('[data-theme-content-recommended-id]').forEach(input => input.addEventListener("change", () => {
      const item = theme.items.find(candidate => candidate.id === input.dataset.themeContentRecommendedId);
      if (!item) return;
      item.recommended = input.checked;
      touchTheme(theme);
      setDirty(`‘${theme.name}’ 테마의 ‘${item.displayTitle}’ 추천 ${item.recommended ? "ON" : "OFF"}`);
    }));
    $$('[data-theme-content-new-id]').forEach(input => input.addEventListener("change", () => {
      const item = theme.items.find(candidate => candidate.id === input.dataset.themeContentNewId);
      if (!item) return;
      item.isNew = input.checked;
      touchTheme(theme);
      setDirty(`‘${theme.name}’ 테마의 ‘${item.displayTitle}’ 신규 ${item.isNew ? "ON" : "OFF"}`);
    }));
    $$('[data-theme-content-visible-id]').forEach(input => input.addEventListener("change", () => {
      const item = theme.items.find(candidate => candidate.id === input.dataset.themeContentVisibleId);
      if (!item) return;
      item.visible = input.checked;
      touchTheme(theme);
      setDirty(`‘${theme.name}’ 테마의 ‘${item.displayTitle}’ 노출 ${item.visible ? "ON" : "OFF"}`);
    }));
    $$('[data-theme-content-edit-id]').forEach(button => button.addEventListener("click", () => editContent(button.dataset.themeContentEditId, "theme")));
    $$('[data-theme-content-delete-id]').forEach(button => button.addEventListener("click", async () => {
      const item = theme.items.find(candidate => candidate.id === button.dataset.themeContentDeleteId);
      if (!item) return;
      const accepted = await confirmAction({ title: "테마에서 삭제할까요?", body: `‘${item.displayTitle}’ 콘텐츠를 이 테마 편성에서 삭제합니다.`, okText: "삭제", danger: true });
      if (!accepted) return;
      theme.items = theme.items.filter(candidate => candidate.id !== item.id);
      touchTheme(theme);
      setDirty(`‘${theme.name}’ 테마에서 ‘${item.displayTitle}’ 삭제`);
      renderThemeContent(theme);
    }));

    $$("#themeContentTableBody tr[data-theme-item-id]").forEach(row => {
      row.addEventListener("dragstart", event => {
        dragItemId = row.dataset.themeItemId;
        row.classList.add("dragging");
        event.dataTransfer.effectAllowed = "move";
      });
      row.addEventListener("dragend", () => {
        dragItemId = null;
        row.classList.remove("dragging");
        $$("#themeContentTableBody .drag-over").forEach(element => element.classList.remove("drag-over"));
      });
      row.addEventListener("dragover", event => { event.preventDefault(); row.classList.add("drag-over"); });
      row.addEventListener("dragleave", () => row.classList.remove("drag-over"));
      row.addEventListener("drop", event => {
        event.preventDefault();
        row.classList.remove("drag-over");
        const fromIndex = theme.items.findIndex(item => item.id === dragItemId);
        const toIndex = theme.items.findIndex(item => item.id === row.dataset.themeItemId);
        if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) return;
        const [moved] = theme.items.splice(fromIndex, 1);
        theme.items.splice(toIndex, 0, moved);
        touchTheme(theme);
        setDirty(`‘${theme.name}’ 테마 콘텐츠 순서 변경`);
        renderThemeContent(theme);
      });
    });
  }

  function addTheme() {
    const theme = createThemeGroup({ name: "새 놀이 테마", visible: true, items: [] });
    currentSection().themeGroups.push(theme);
    activeThemeId = theme.id;
    setDirty("새 놀이 테마 등록 시작");
    renderThemeManager();
    setTimeout(() => $("#themeNameInput").select(), 0);
  }

  function closeThemeEditor() {
    activeThemeId = null;
    contentDestination = "section";
    renderThemeManager();
    renderSections();
  }

  function renderAll() {
    renderStatus();
    renderAdminView();
    renderSections();
    renderPageSettings();
    renderHeroBannerManager();
    renderSectionLayouts();
    renderCategoryMenus();
    renderProgramShortcuts();
    renderPromotionManager();
    renderSectionExposureSettings();
    renderTable();
    renderThemeManager();
    renderHistory();
    renderAudit();
  }

  function setStructureOpen(open) {
    contentStructureOpen = open;
    renderStatus();
    renderSections();
    renderSectionLayouts();
    renderThemeManager();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function switchSection(nextId) {
    if (nextId === currentSectionId && contentStructureOpen) { setStructureOpen(false); return; }
    if (nextId === currentSectionId) return;
    if (dirty && !window.confirm("저장하지 않은 변경사항이 있습니다. 그래도 다른 섹션으로 이동할까요?")) return;
    contentStructureOpen = false;
    currentSectionId = nextId;
    activeThemeId = null;
    contentDestination = "section";
    $("#contentSearch").value = "";
    renderSections();
    renderSectionExposureSettings();
    renderTable();
    renderThemeManager();
    renderStatus();
  }

  async function switchMonth(nextKey, keepSection = false) {
    if (nextKey === currentMonthKey) return;
    if (dirtyScopes.size) {
      const accepted = await confirmAction({
        title: "저장하지 않은 변경사항이 있습니다",
        body: `${formatMonth(nextKey)}로 이동하면 ${formatMonth(currentMonthKey)}의 저장하지 않은 변경사항이 사라집니다. 이동할까요?`,
        okText: "이동",
        danger: true
      });
      if (!accepted) return;
      discardUnsavedMonthChanges(currentMonthKey);
    }
    selectMonthKey(nextKey, keepSection);
    activeThemeId = null;
    contentDestination = "section";
    clearDirty("content");
    $("#contentSearch").value = "";
    renderAll();
  }

  // 저장하지 않은 변경사항은 마지막으로 저장한 상태로 되돌림
  function discardUnsavedMonthChanges(monthKey) {
    const saved = readStoredState();
    if (saved?.months?.[monthKey]) state.months[monthKey] = saved.months[monthKey];
    dirtyScopes.clear();
    releaseLocks(monthKey);
    syncDirty();
  }

  function reorderContent(fromId, toId) {
    if (!fromId || fromId === toId) return;
    const items = currentSection().items;
    const fromIndex = items.findIndex(item => item.id === fromId);
    const toIndex = items.findIndex(item => item.id === toId);
    if (fromIndex < 0 || toIndex < 0) return;
    const [moved] = items.splice(fromIndex, 1);
    items.splice(toIndex, 0, moved);
    setDirty(`‘${currentSection().displayTitle}’ 순서 변경`);
    renderTable();
    renderSections();
  }

  function openDrawer(backdropId) {
    const backdrop = $(backdropId);
    backdrop.classList.add("open");
    backdrop.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeDrawer(backdropId) {
    const backdrop = $(backdropId);
    backdrop.classList.remove("open");
    backdrop.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function fillClipFilterSelect(id, options) {
    const select = $(`#${id}`);
    select.innerHTML = '<option value="all">전체</option>' + (options || []).map(option =>
      `<option value="${escapeHtml(String(option.code))}">${escapeHtml(option.label)}</option>`
    ).join("");
  }

  async function ensureClipFilterCatalog() {
    if (clipFilterCatalog) return clipFilterCatalog;
    const catalog = await window.MembershipClipService.getFilterCatalog();
    clipFilterCatalog = catalog || { materialTypes: [], topics: [], memberPolicies: [], source: "unavailable" };
    fillClipFilterSelect("clipTypeFilter", clipFilterCatalog.materialTypes);
    fillClipFilterSelect("clipTopicFilter", clipFilterCatalog.topics);
    fillClipFilterSelect("clipMemberPolicyFilter", clipFilterCatalog.memberPolicies);
    fillClipFilterSelect("clipMonthFilter", Array.from({ length: 12 }, (_, index) => ({ code: index + 1, label: `${index + 1}월` })));
    $("#clipFilterSourceNote").textContent = clipFilterCatalog.source === "mock"
      ? "프로토타입 분류 데이터입니다. 운영 연동 시 기존 클립자료 관리의 코드값을 그대로 사용합니다."
      : clipFilterCatalog.source === "interface-fallback"
        ? "기존 분류 API가 아직 연결되지 않아 인터페이스 기준 목록을 표시합니다."
        : "기존 클립자료 관리 분류값과 연결되었습니다.";
    return clipFilterCatalog;
  }

  function setContentSourceMode(mode) {
    contentSourceMode = mode === "url" ? "url" : "clip";
    $$('[data-content-source]').forEach(button => {
      const active = button.dataset.contentSource === contentSourceMode;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", String(active));
    });
    const isUrl = contentSourceMode === "url";
    $("#clipSearchPanel").hidden = isUrl;
    $("#urlContentPanel").hidden = !isUrl;
    $("#clipForm").classList.remove("show");
    $("#lookupError").classList.remove("show");
    $("#submitContentBtn").textContent = editingItemId ? (isUrl ? "URL 링크 수정" : "수정 완료") : (isUrl ? "URL 링크 추가" : "편성에 추가");
    if (isUrl) updateUrlContentPreview();
    else $("#submitContentBtn").disabled = !activeClip;
  }

  function updateUrlContentPreview() {
    const title = $("#urlTitleInput").value.trim();
    const address = $("#urlLinkInput").value.trim();
    $("#urlPreviewTitle").textContent = title || "페이지명을 입력해주세요.";
    $("#urlPreviewAddress").textContent = address || "이동 URL이 표시됩니다.";
    $("#urlPreviewThumb").style.backgroundImage = urlThumbnailData ? `url("${urlThumbnailData.replace(/"/g, "%22")}")` : "";
    $("#urlPreviewThumb").querySelector("span").hidden = Boolean(urlThumbnailData);
    $("#submitContentBtn").disabled = !(title && address);
  }

  function renderUrlThumbnailChoice() {
    const hasThumbnail = Boolean(urlThumbnailData);
    $("#urlThumbnailEmpty").hidden = hasThumbnail;
    $("#urlThumbnailRegistered").hidden = !hasThumbnail;
    $("#clearUrlThumbnailBtn").classList.toggle("active", !hasThumbnail);
    $("#urlThumbnailPreviewImage").src = hasThumbnail ? urlThumbnailData : "";
    updateUrlContentPreview();
  }

  function normalizeLinkUrl(value, label) {
    const url = String(value || "").trim();
    if (!url) return "";
    if (/^(https?:\/\/|\/|\.\/|\.\.\/|#)/i.test(url)) return url;
    throw new Error(`${label}은 http(s):// 또는 /, ./로 시작하는 주소를 입력해 주세요.`);
  }

  function defaultLinkThumbnail(title) {
    const safeTitle = String(title || "URL LINK").slice(0, 18).replace(/[<>&"']/g, "");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360"><defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#263b69"/><stop offset="1" stop-color="#7894d7"/></linearGradient></defs><rect width="640" height="360" fill="url(#g)"/><text x="320" y="155" text-anchor="middle" fill="#fff" font-family="sans-serif" font-size="64">↗</text><text x="320" y="235" text-anchor="middle" fill="#fff" font-family="sans-serif" font-size="28" font-weight="700">${safeTitle}</text></svg>`;
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  }

  function resetContentForm() {
    activeClip = null;
    clipSearchResults = [];
    selectedClipIds.clear();
    editingItemId = null;
    $("#contentDrawerTitle").textContent = "콘텐츠 추가";
    $("#contentSourceTabs").hidden = false;
    $("#guestPreviewOption").hidden = true;
    $("#submitContentBtn").textContent = "편성에 추가";
    $("#urlTitleInput").value = "";
    $("#urlLinkInput").value = "";
    urlThumbnailData = "";
    $("#urlThumbnailFileInput").value = "";
    $("#urlVisibleSelect").value = "true";
    $("#urlOpenNewWindowInput").checked = true;
    $("#clipIdInput").value = "";
    $("#clipNameInput").value = "";
    ["clipTypeFilter", "clipTopicFilter", "clipMonthFilter", "clipMemberPolicyFilter"].forEach(id => { $(`#${id}`).value = "all"; });
    $("#searchClipsBtn").disabled = false;
    $("#searchClipsBtn").textContent = "검색";
    $("#clipSearchSummary").textContent = "";
    $("#clipSearchResults").innerHTML = "";
    $("#clipSearchResults").classList.remove("show");
    $("#clipActiveFilters").hidden = true;
    $("#clipActiveFilterList").innerHTML = "";
    $("#clipBatchActions").hidden = true;
    $("#selectedClipCount").textContent = "0";
    $("#lookupError").classList.remove("show");
    $("#clipForm").classList.remove("show");
    $("#submitContentBtn").disabled = true;
    renderUrlThumbnailChoice();
    setContentSourceMode("clip");
  }

  async function openContentDrawer(destination = "section", guestEdit = null) {
    contentDestination = destination;
    guestClipEdit = guestEdit;
    if (contentDestination === "theme" && !currentTheme()) return;
    const isGuest = contentDestination === "guest";
    resetContentForm();
    $("#contentSourceTabs").hidden = isGuest;
    // 비회원 미리보기 클립 추가·교체: 맛보기 토글(교체 시 기존 카드의 설정 유지)
    $("#guestPreviewOption").hidden = !isGuest;
    if (isGuest) {
      const guest = commonSettings().guest;
      $("#guestPreviewOptionInput").checked = Boolean(guestClipEdit && guestService.isPreview(guest, guestClipEdit.item));
      $("#guestPreviewOptionLabel").textContent = $("#guestPreviewOptionInput").checked ? "ON" : "OFF";
    }
    $("#addSelectedClipsBtn").textContent = isGuest ? "비회원 미리보기에 추가" : "선택 콘텐츠 편성에 추가";
    $("#contentDrawerTitle").textContent = isGuest ? (guestClipEdit ? "비회원 미리보기 클립 교체" : "비회원 미리보기 클립 추가")
      : contentDestination === "theme" ? `테마 콘텐츠 추가 · ${currentTheme().name}` : "콘텐츠 추가";
    openDrawer("#contentDrawerBackdrop");
    try {
      await ensureClipFilterCatalog();
    } catch (error) {
      showLookupError("클립자료 분류값을 불러오지 못했습니다. 기존 관리자 연동 상태를 확인해 주세요.");
    }
    setTimeout(() => $("#clipIdInput").focus(), 100);
  }

  function populateClipForm(clip, editingItem) {
    activeClip = {
      ...clone(clip),
      baseThumbnail: editingItem ? editingItem.baseThumbnail : clip.thumbnail,
      membershipThumbnail: editingItem ? editingItem.thumbnail : clip.thumbnail
    };
    $("#originalThumb").src = activeClip.baseThumbnail;
    $("#originalTitle").textContent = clip.title;
    $("#originalId").textContent = clip.id;
    $("#originalType").textContent = clip.materialTypeLabel || clip.type || "-";
    $("#originalAccess").textContent = clip.access;
    $("#originalPoints").textContent = clip.points ? `${Number(clip.points).toLocaleString("ko-KR")}P` : "무료";
    $("#originalMonth").textContent = clip.month ? `${clip.month}월` : "-";
    $("#originalTopic").textContent = clip.topicLabel || clip.topic || "-";
    $("#originalMemberPolicy").textContent = clip.memberPolicyLabel || clip.memberPolicy || "-";
    $("#displayTitleInput").value = editingItem ? editingItem.displayTitle : clip.title;
    $("#displayVisibleSelect").value = String(editingItem ? editingItem.visible : true);
    $("#baseThumbPreview").src = activeClip.baseThumbnail;
    $("#membershipThumbPreview").src = activeClip.membershipThumbnail;
    $("#lookupError").classList.remove("show");
    $("#clipForm").classList.add("show");
    $("#submitContentBtn").disabled = false;
    $$('[data-clip-row]').forEach(row => row.classList.toggle("selected", row.dataset.clipRow === clip.id));
  }

  function clipCostLabel(clip) {
    if (clip.points) return `${clip.access || "포인트"} · ${Number(clip.points).toLocaleString("ko-KR")}P`;
    return clip.access || "무료";
  }

  function renderClipBatchActions() {
    const selectableIds = new Set(clipSearchResults
      .filter(clip => !destinationItems().some(item => item.id === clip.id))
      .map(clip => clip.id));
    selectedClipIds = new Set([...selectedClipIds].filter(id => selectableIds.has(id)));
    $("#selectedClipCount").textContent = String(selectedClipIds.size);
    $("#clipBatchActions").hidden = selectedClipIds.size === 0;
  }

  function renderClipSearchResults(clips) {
    clipSearchResults = clips;
    selectedClipIds.clear();
    $("#clipSearchSummary").textContent = `검색 결과 ${clips.length}개`;
    if (!clips.length) {
      $("#clipSearchResults").innerHTML = "";
      $("#clipSearchResults").classList.remove("show");
      showLookupError(contentDestination === "guest" ? "검색 조건에 맞는 멤버십 전용 클립이 없습니다."
        : "검색 조건에 맞는 클립이 없습니다. 클립명, 월 또는 주제를 변경해 보세요.");
      return;
    }
    $("#clipSearchResults").innerHTML = clips.map(clip => {
      const alreadyAdded = destinationItems().some(item => item.id === clip.id);
      const replacingGuest = contentDestination === "guest" && guestClipEdit;
      const materialType = clip.materialTypeLabel || clip.type || "-";
      const topic = clip.topicLabel || clip.topic || "-";
      const memberPolicy = clip.memberPolicyLabel || clip.memberPolicy || "-";
      return `
        <div class="clip-search-result ${alreadyAdded ? "is-added" : ""}" data-clip-row="${escapeHtml(clip.id)}">
          ${replacingGuest ? "<span></span>" : `<input class="clip-search-select" type="checkbox" data-select-clip="${escapeHtml(clip.id)}" aria-label="${escapeHtml(clip.title)} 선택" ${alreadyAdded ? "disabled" : ""} />`}
          <img src="${escapeHtml(clip.thumbnail)}" alt="" />
          <span class="clip-search-result-copy">
            <span>클립 ID ${escapeHtml(clip.id)}</span>
            <strong>${escapeHtml(clip.title)}</strong>
            <span class="clip-search-meta">
              <em>${escapeHtml(materialType)}</em><em>${escapeHtml(topic)}</em><em>${escapeHtml(String(clip.month || "-"))}월</em><em>${escapeHtml(memberPolicy)}</em>
            </span>
          </span>
          <span class="clip-search-result-actions">
            <span>${escapeHtml(clipCostLabel(clip))}</span>
            <button type="button" class="btn small ${alreadyAdded ? "" : "primary"}" data-add-clip="${escapeHtml(clip.id)}" ${alreadyAdded ? "disabled" : ""}>${alreadyAdded ? "편성됨" : replacingGuest ? "교체" : "추가"}</button>
          </span>
        </div>`;
    }).join("");
    $("#clipSearchResults").classList.add("show");
    $("#lookupError").classList.remove("show");
    $$('[data-select-clip]').forEach(input => input.addEventListener("change", () => {
      if (input.checked) selectedClipIds.add(input.dataset.selectClip);
      else selectedClipIds.delete(input.dataset.selectClip);
      input.closest("[data-clip-row]").classList.toggle("selected", input.checked);
      renderClipBatchActions();
    }));
    $$('[data-add-clip]').forEach(button => button.addEventListener("click", () => {
      const clip = clipSearchResults.find(item => item.id === button.dataset.addClip);
      if (!clip) return;
      if (contentDestination === "guest") addGuestClips([clip]);
      else populateClipForm(clip, null);
    }));
    renderClipBatchActions();
  }

  function currentClipSearchCriteria() {
    return {
      id: $("#clipIdInput").value.trim(),
      name: $("#clipNameInput").value.trim(),
      materialTypeCode: $("#clipTypeFilter").value,
      topicCode: $("#clipTopicFilter").value,
      month: $("#clipMonthFilter").value,
      memberPolicyCode: $("#clipMemberPolicyFilter").value
    };
  }

  function selectedOptionLabel(id) {
    return $(`#${id}`).selectedOptions[0]?.textContent || "";
  }

  function renderActiveClipFilters(criteria) {
    const filters = [
      { key: "id", label: "클립 ID", value: criteria.id },
      { key: "name", label: "클립명", value: criteria.name },
      { key: "materialTypeCode", label: "자료유형", value: criteria.materialTypeCode === "all" ? "" : selectedOptionLabel("clipTypeFilter") },
      { key: "topicCode", label: "주제", value: criteria.topicCode === "all" ? "" : selectedOptionLabel("clipTopicFilter") },
      { key: "month", label: "월", value: criteria.month === "all" ? "" : selectedOptionLabel("clipMonthFilter") },
      { key: "memberPolicyCode", label: "회원유형", value: criteria.memberPolicyCode === "all" ? "" : selectedOptionLabel("clipMemberPolicyFilter") }
    ].filter(filter => filter.value);
    $("#clipActiveFilters").hidden = filters.length === 0;
    $("#clipActiveFilterList").innerHTML = filters.map(filter =>
      `<button type="button" class="clip-filter-chip" data-clear-clip-filter="${filter.key}"><b>${escapeHtml(filter.label)}</b>${escapeHtml(filter.value)} ×</button>`
    ).join("");
    $$('[data-clear-clip-filter]').forEach(button => button.addEventListener("click", () => {
      const controls = {
        id: "clipIdInput", name: "clipNameInput", materialTypeCode: "clipTypeFilter",
        topicCode: "clipTopicFilter", month: "clipMonthFilter", memberPolicyCode: "clipMemberPolicyFilter"
      };
      const control = $(`#${controls[button.dataset.clearClipFilter]}`);
      control.value = control.tagName === "SELECT" ? "all" : "";
      searchClips();
    }));
  }

  async function searchClips() {
    const criteria = currentClipSearchCriteria();
    const destination = contentDestination;
    activeClip = null;
    $("#searchClipsBtn").disabled = true;
    $("#searchClipsBtn").textContent = "검색 중";
    $("#clipForm").classList.remove("show");
    $("#submitContentBtn").disabled = true;
    $("#lookupError").classList.remove("show");
    renderActiveClipFilters(criteria);
    try {
      const clips = await window.MembershipClipService.search(criteria) || [];
      if (destination !== contentDestination) return;
      renderClipSearchResults(destination === "guest" ? clips.filter(guestService.isMemberClip) : clips);
      if (destination !== "guest" && criteria.id && clips.length === 1) populateClipForm(clips[0], null);
    } catch (error) {
      showLookupError(error.message || "클립 통합검색 중 오류가 발생했습니다.");
    } finally {
      $("#searchClipsBtn").disabled = false;
      $("#searchClipsBtn").textContent = "검색";
    }
  }

  function resetClipFilters() {
    $("#clipIdInput").value = "";
    $("#clipNameInput").value = "";
    ["clipTypeFilter", "clipTopicFilter", "clipMonthFilter", "clipMemberPolicyFilter"].forEach(id => { $(`#${id}`).value = "all"; });
    searchClips();
  }

  function clipToCurationItem(clip) {
    return {
      id: clip.id,
      title: clip.title,
      displayTitle: clip.title,
      materialTypeCode: clip.materialTypeCode,
      materialTypeLabel: clip.materialTypeLabel || clip.type,
      topicCode: clip.topicCode,
      topicLabel: clip.topicLabel || clip.topic,
      memberPolicyCode: clip.memberPolicyCode,
      memberPolicyLabel: clip.memberPolicyLabel || clip.memberPolicy,
      type: clip.materialTypeLabel || clip.type,
      topic: clip.topicLabel || clip.topic,
      memberPolicy: clip.memberPolicyLabel || clip.memberPolicy,
      month: clip.month,
      access: clip.access,
      points: clip.points,
      link: clip.link,
      thumbnail: clip.thumbnail,
      baseThumbnail: clip.thumbnail,
      visible: true,
      recommended: false,
      isNew: false,
      source: "manual"
    };
  }

  function addSelectedClips() {
    const targetItems = destinationItems();
    const existingIds = new Set(targetItems.map(item => item.id));
    const clips = clipSearchResults.filter(clip => selectedClipIds.has(clip.id) && !existingIds.has(clip.id));
    if (!clips.length) { toast("추가할 콘텐츠를 선택해 주세요.", "error"); return; }
    if (contentDestination === "guest") { addGuestClips(clips); return; }
    targetItems.push(...clips.map(clipToCurationItem));
    if (contentDestination === "theme") touchTheme();
    setDirty(`${contentDestination === "theme" ? `‘${currentTheme().name}’ 테마에 ` : ""}콘텐츠 ${clips.length}건 일괄 등록`);
    closeDrawer("#contentDrawerBackdrop");
    if (contentDestination === "theme") renderThemeContent(currentTheme());
    else renderTable();
    renderSections();
    toast(`${clips.length}개 콘텐츠를 편성에 추가했습니다.`, "success");
  }

  function addGuestClips(clips) {
    const guest = commonSettings().guest;
    const ids = new Set(destinationItems().map(item => String(item.id)));
    const added = [];
    for (const clip of clips) {
      const id = String(clip.id);
      if (!ids.has(id) && guestService.isMemberClip(clip)) {
        ids.add(id);
        added.push(clipToCurationItem(clip));
      }
    }
    if (!added.length) return;
    const used = guest.items.length + guest.replacements.length;
    if (!guestClipEdit && used + added.length > guestService.cardLimit) {
      toast(`비회원 미리보기에는 최대 ${guestService.cardLimit}개의 클립을 등록할 수 있습니다.`, "error");
      return;
    }
    const wantPreview = $("#guestPreviewOptionInput").checked;
    const replaced = guestClipEdit?.item;
    const keptPreviews = guestService.composeCards(guest, guestService.readApplied(state).latest)
      .filter(row => guestService.isPreview(guest, row.item) && !(replaced && String(row.item.id) === String(replaced.id))).length;
    if (wantPreview && keptPreviews + added.length > guestService.previewLimit) {
      toast(`맛보기는 최대 ${guestService.previewLimit}개까지 설정할 수 있습니다. 현재 ${keptPreviews}개가 설정되어 있습니다.`, "error");
      return;
    }
    if (guestClipEdit?.kind === "pinned") {
      guest.items[guestClipEdit.index] = added[0];
    } else if (guestClipEdit?.kind === "replacement") {
      guest.replacements[guestClipEdit.index].item = added[0];
    } else if (guestClipEdit?.kind === "automatic") {
      guest.replacements.push({ slot: guestClipEdit.slot, sourceId: guestClipEdit.item.id, item: added[0] });
    } else {
      guest.items.push(...added);
    }
    // 교체된 카드의 맛보기 설정은 해제하고, 새 클립은 팝업의 토글 값을 따름
    guest.previews = guest.previews.filter(id => !(replaced && id === String(replaced.id)) && !added.some(item => id === String(item.id)));
    if (wantPreview) added.forEach(item => guest.previews.push(String(item.id)));
    setDirty(`비회원 미리보기 콘텐츠 ${guestClipEdit ? "교체" : `${added.length}개 추가`}${wantPreview ? " (맛보기 ON)" : ""}`);
    closeDrawer("#contentDrawerBackdrop");
    renderGuestSettings();
    toast(`${guestClipEdit ? "클립을 교체했습니다." : `${added.length}개 클립을 추가했습니다.`}${wantPreview ? " 맛보기로 설정했습니다." : ""}`, "success");
  }

  function showLookupError(message) {
    $("#lookupError").textContent = message;
    $("#lookupError").classList.add("show");
    $("#submitContentBtn").disabled = true;
  }

  function editContent(id, destination = "section") {
    contentDestination = destination === "theme" ? "theme" : "section";
    const item = destinationItems().find(candidate => candidate.id === id);
    if (!item) return;
    resetContentForm();
    editingItemId = id;
    $("#contentDrawerTitle").textContent = "콘텐츠 수정";
    $("#contentSourceTabs").hidden = true;
    if (item.source === "url") {
      $("#urlTitleInput").value = item.displayTitle || item.title || "";
      $("#urlLinkInput").value = item.link || "";
      urlThumbnailData = item.urlThumbnailData || item.urlThumbnail || "";
      $("#urlVisibleSelect").value = String(item.visible !== false);
      $("#urlOpenNewWindowInput").checked = item.openNewWindow !== false;
      renderUrlThumbnailChoice();
      setContentSourceMode("url");
    } else {
      setContentSourceMode("clip");
      $("#clipSearchPanel").hidden = true;
      populateClipForm({ ...clone(item), thumbnail: item.baseThumbnail }, item);
      $("#submitContentBtn").textContent = "수정 완료";
    }
    openDrawer("#contentDrawerBackdrop");
  }

  async function deleteContent(id) {
    const item = currentSection().items.find(candidate => candidate.id === id);
    if (!item) return;
    const accepted = await confirmAction({ title: "편성에서 삭제할까요?", body: `‘${item.displayTitle}’ 콘텐츠를 현재 섹션에서 삭제합니다. 원본 클립자료는 삭제되지 않습니다.`, okText: "삭제", danger: true });
    if (!accepted) return;
    currentSection().items = currentSection().items.filter(candidate => candidate.id !== id);
    setDirty(`‘${item.displayTitle}’ 삭제`);
    renderTable();
    renderSections();
    toast("콘텐츠를 편성에서 삭제했습니다.");
  }

  function submitUrlContent() {
    const title = $("#urlTitleInput").value.trim();
    if (!title) { toast("페이지명을 입력해 주세요.", "error"); return; }
    let link;
    try {
      link = normalizeLinkUrl($("#urlLinkInput").value, "이동 URL");
      if (!link) throw new Error("이동 URL을 입력해 주세요.");
    } catch (error) {
      toast(error.message, "error");
      return;
    }
    const targetItems = destinationItems();
    const previousItem = editingItemId ? targetItems.find(candidate => candidate.id === editingItemId) : null;
    const thumbnail = urlThumbnailData || defaultLinkThumbnail(title);
    const item = {
      id: editingItemId || `url-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      displayTitle: title,
      type: "URL 링크",
      access: "바로가기",
      points: 0,
      link,
      urlThumbnailData,
      thumbnail,
      baseThumbnail: thumbnail,
      visible: $("#urlVisibleSelect").value === "true",
      openNewWindow: $("#urlOpenNewWindowInput").checked,
      recommended: previousItem?.recommended || false,
      isNew: previousItem?.isNew || false,
      source: "url"
    };
    if (editingItemId) {
      const index = targetItems.findIndex(candidate => candidate.id === editingItemId);
      targetItems[index] = item;
      if (contentDestination === "theme") touchTheme();
      setDirty(`${contentDestination === "theme" ? `‘${currentTheme().name}’ 테마의 ` : ""}‘${title}’ URL 링크 수정`);
      toast("URL 링크를 수정했습니다.", "success");
    } else {
      targetItems.push(item);
      if (contentDestination === "theme") touchTheme();
      setDirty(`${contentDestination === "theme" ? `‘${currentTheme().name}’ 테마에 ` : ""}‘${title}’ URL 링크 등록`);
      toast("URL 링크를 편성에 추가했습니다.", "success");
    }
    closeDrawer("#contentDrawerBackdrop");
    if (contentDestination === "theme") renderThemeContent(currentTheme());
    else renderTable();
    renderSections();
  }

  function submitContent() {
    if (contentSourceMode === "url") { submitUrlContent(); return; }
    if (!activeClip) return;
    const title = $("#displayTitleInput").value.trim();
    if (!title) { toast("노출 제목을 입력해주세요.", "error"); return; }
    const targetItems = destinationItems();
    const previousItem = editingItemId ? targetItems.find(candidate => candidate.id === editingItemId) : null;
    const item = {
      id: activeClip.id,
      title: activeClip.title,
      displayTitle: title,
      materialTypeCode: activeClip.materialTypeCode,
      materialTypeLabel: activeClip.materialTypeLabel || activeClip.type,
      topicCode: activeClip.topicCode,
      topicLabel: activeClip.topicLabel || activeClip.topic,
      memberPolicyCode: activeClip.memberPolicyCode,
      memberPolicyLabel: activeClip.memberPolicyLabel || activeClip.memberPolicy,
      type: activeClip.materialTypeLabel || activeClip.type,
      access: activeClip.access,
      points: activeClip.points,
      month: activeClip.month,
      topic: activeClip.topicLabel || activeClip.topic,
      memberPolicy: activeClip.memberPolicyLabel || activeClip.memberPolicy,
      link: activeClip.link,
      thumbnail: activeClip.membershipThumbnail,
      baseThumbnail: activeClip.baseThumbnail,
      visible: $("#displayVisibleSelect").value === "true",
      recommended: previousItem?.recommended || false,
      isNew: previousItem?.isNew || false,
      source: previousItem?.source || "manual"
    };

    if (editingItemId) {
      const index = targetItems.findIndex(candidate => candidate.id === editingItemId);
      targetItems[index] = item;
      if (contentDestination === "theme") touchTheme();
      setDirty(`${contentDestination === "theme" ? `‘${currentTheme().name}’ 테마의 ` : ""}‘${title}’ 노출정보 수정`);
      toast("콘텐츠 노출정보를 수정했습니다.", "success");
    } else {
      if (targetItems.some(candidate => candidate.id === item.id)) {
        toast("현재 섹션에 이미 편성된 클립입니다.", "error");
        return;
      }
      targetItems.push(item);
      if (contentDestination === "theme") touchTheme();
      setDirty(`${contentDestination === "theme" ? `‘${currentTheme().name}’ 테마에 ` : ""}‘${title}’ 등록`);
      toast("콘텐츠를 편성에 추가했습니다.", "success");
    }
    closeDrawer("#contentDrawerBackdrop");
    if (contentDestination === "theme") renderThemeContent(currentTheme());
    else renderTable();
    renderSections();
  }

  async function fileToDataUrl(file) {
    const source = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    const image = await new Promise((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = reject;
      element.src = source;
    });
    const maxWidth = 1000;
    const scale = Math.min(1, maxWidth / image.naturalWidth);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", .86);
  }

  async function applyMembershipThumbToBase() {
    if (!activeClip) return;
    const accepted = await confirmAction({
      title: "클립자료 썸네일도 변경할까요?",
      body: "현재 등록한 이미지를 클립자료의 기본 썸네일에도 적용합니다. 기존 썸네일이 변경됩니다.",
      okText: "적용"
    });
    if (!accepted) return;
    try {
      await window.MembershipClipService.updateBaseThumbnail(activeClip.id, activeClip.membershipThumbnail);
      activeClip.baseThumbnail = activeClip.membershipThumbnail;
      $("#baseThumbPreview").src = activeClip.baseThumbnail;
      $("#originalThumb").src = activeClip.baseThumbnail;
      toast("클립자료 기본 썸네일에 적용했습니다.", "success");
    } catch (error) {
      toast(error.message || "기본 썸네일 적용에 실패했습니다.", "error");
    }
  }

  async function openRecommendations() {
    selectedRecommendationIds.clear();
    recommendationFilter = "전체";
    openDrawer("#recommendDrawerBackdrop");
    renderRecommendationTabs();
    await loadRecommendations();
  }

  function renderRecommendationTabs() {
    const filters = ["전체", "최근 등록", "인기", "시즌", "무료", "유료"];
    $("#recommendTabs").innerHTML = filters.map(filter => `<button class="recommend-tab ${filter === recommendationFilter ? "active" : ""}" data-recommend-filter="${filter}">${filter}</button>`).join("");
    $$('[data-recommend-filter]').forEach(button => button.addEventListener("click", async () => {
      recommendationFilter = button.dataset.recommendFilter;
      selectedRecommendationIds.clear();
      renderRecommendationTabs();
      await loadRecommendations();
    }));
  }

  async function loadRecommendations() {
    $("#recommendGrid").innerHTML = '<div class="history-item">추천 후보를 불러오는 중입니다.</div>';
    recommendations = await window.MembershipClipService.getRecommendations(recommendationFilter);
    renderRecommendationGrid();
  }

  function renderRecommendationGrid() {
    const existingIds = new Set(currentSection().items.map(item => item.id));
    $("#recommendGrid").innerHTML = recommendations.map(item => {
      const exists = existingIds.has(item.id);
      const selected = selectedRecommendationIds.has(item.id);
      return `
        <label class="recommend-card ${selected ? "selected" : ""}" data-recommend-id="${item.id}">
          <input type="checkbox" ${selected ? "checked" : ""} ${exists ? "disabled" : ""} />
          <img src="${escapeHtml(item.thumbnail)}" alt="" />
          <div><div class="recommend-title">${escapeHtml(item.title)}</div><div class="recommend-meta">ID ${item.id} · ${item.type} · ${exists ? "이미 편성됨" : item.access}</div></div>
        </label>`;
    }).join("");
    $$("[data-recommend-id]").forEach(card => {
      const input = card.querySelector("input");
      input.addEventListener("change", () => {
        if (input.checked) selectedRecommendationIds.add(card.dataset.recommendId);
        else selectedRecommendationIds.delete(card.dataset.recommendId);
        renderRecommendationGrid();
      });
    });
    $("#recommendSelectionCount").textContent = `${selectedRecommendationIds.size}개 선택`;
    $("#addRecommendationsBtn").disabled = selectedRecommendationIds.size === 0;
  }

  function addSelectedRecommendations() {
    const chosen = recommendations.filter(item => selectedRecommendationIds.has(item.id));
    chosen.forEach(clip => currentSection().items.push({
      id: clip.id, title: clip.title, displayTitle: clip.title, type: clip.type, access: clip.access,
      points: clip.points, link: clip.link, thumbnail: clip.thumbnail, baseThumbnail: clip.thumbnail,
      visible: true, recommended: true, isNew: false, source: "recommended"
    }));
    setDirty(`추천 콘텐츠 ${chosen.length}개 추가`);
    closeDrawer("#recommendDrawerBackdrop");
    renderTable();
    renderSections();
    toast(`${chosen.length}개 추천 콘텐츠를 편성에 추가했습니다.`, "success");
  }

  async function saveDraft() {
    if (currentAdminView === "main") {
      commonSettings().modifiedAt = nowText();
      commonSettings().modifiedBy = USER_NAME;
      if (!commitStored(stored => { stored.commonSettings = clone(commonSettings()); })) { toast("공통 설정을 저장하지 못했습니다.", "error"); return; }
      clearDirty("common");
      renderHistory();
      renderAudit();
      toast("공통 설정을 저장했습니다.", "success");
      return;
    }
    if (!state.months[currentMonthKey] || isMonthReadOnly(currentMonthKey)) { toast("저장할 수 없는 월입니다.", "error"); return; }
    // 내가 편집한 섹션(들)만 저장하고, 다른 관리자가 저장한 섹션·월의 데이터는 그대로 유지
    let conflict = null;
    const saved = commitStored(stored => {
      conflict = applyOwnScopes(stored, currentMonthKey);
      if (conflict) return false;
      if (!stored.months[currentMonthKey].published) stored.months[currentMonthKey].status = "draft";
    }, { clearContent: true });
    if (conflict) { await handleSaveConflict(conflict); return; }
    if (!saved) { toast("임시저장하지 못했습니다. 브라우저 저장 공간을 확인해 주세요.", "error"); return; }
    renderAll();
    toast("임시저장했습니다.", "success");
  }

  function addMonthHistory(month, monthKey, action, details = {}) {
    month.history = month.history || [];
    const entry = buildHistoryEntry(action, details, monthKey);
    month.history.unshift(entry);
    month.modifiedAt = entry.at;
    month.modifiedBy = entry.by;
  }

  // 다른 월 발행으로 운영이 끝나는 월: 최종 발행본 기준으로 고정하고 미발행 작업본은 별도 기록으로 보존
  function endLiveMonth(month, monthKey, nextKey) {
    if (hasUnpublishedChanges(month)) {
      month.unpublishedDraft = {
        sections: clone(month.sections),
        categories: clone(month.pageSettings.categories),
        savedAt: month.modifiedAt || nowText(),
        savedBy: month.modifiedBy || USER_NAME,
        endedAt: nowText()
      };
      addMonthHistory(month, monthKey, `${formatMonth(nextKey)} 발행으로 운영 종료 · 미발행 수정사항은 별도 기록으로 보존`, { area: "발행 관리", areaKey: "publish", type: "수정", item: "월 상태", before: "운영 중(미발행 수정사항 있음)", after: "운영 종료" });
    } else {
      addMonthHistory(month, monthKey, `${formatMonth(nextKey)} 발행으로 운영 종료`, { area: "발행 관리", areaKey: "publish", type: "수정", item: "월 상태", before: "운영 중", after: "운영 종료" });
    }
    month.sections = clone(month.published.sections);
    month.pageSettings.categories = clone(month.published.categories);
  }

  function lockNames(locks, monthKey) {
    return locks.map(lock => `${lockWho(lock)}(${lockScopeLabel(lock, monthKey)})`).join(", ");
  }

  async function publish() {
    if (currentAdminView === "main") {
      const guest = commonSettings().guest;
      if (guest.faqs.some(faq => faq.visible && (!faq.q || !faq.a))) {
        activeMainPanelId = "guestSettings";
        renderMainPanel();
        toast("노출할 질문과 답변을 모두 입력해 주세요.", "error");
        return;
      }
      const accepted = await confirmAction({ title: "공통 설정을 적용할까요?", body: "히어로, 프로그램 메뉴, 하단 프로모션과 비회원 화면 설정을 적용합니다.", okText: "공통 설정 적용" });
      if (!accepted) return;
      recordHistory("공통 설정 적용", { area: "공통 설정", areaKey: "main-common", type: "적용" });
      if (!commitStored(stored => { stored.commonSettings = clone(commonSettings()); stored.appliedCommonSettings = clone(commonSettings()); })) {
        commonSettings().history.shift();
        toast("공통 설정을 적용하지 못했습니다. 브라우저 저장 공간을 확인해 주세요.", "error");
        return;
      }
      clearDirty("common");
      renderHistory();
      renderAudit();
      toast("공통 설정을 적용했습니다.", "success");
      return;
    }
    const key = currentMonthKey;
    if (!state.months[key] || isMonthReadOnly(key)) { toast("발행할 수 없는 월입니다.", "error"); return; }
    // 다른 관리자의 저장하지 않은 작업이 있으면 발행 제한
    const blockedBy = () => otherAdminEditLocks(key);
    const showBlocked = locks => confirmAction({
      title: "발행할 수 없습니다",
      body: `${lockNames(locks, key)}의 저장하지 않은 작업이 있습니다.\n작업이 저장되거나 종료된 후 다시 발행해 주세요.`,
      okText: "확인",
      hideCancel: true
    });
    if (blockedBy().length) { await showBlocked(blockedBy()); return; }
    const storedNow = readStoredState();
    const liveKey = storedNow ? storedNow.liveMonthKey : state.liveMonthKey;
    const liveMonth = (storedNow || state).months[liveKey];
    const switching = Boolean(liveKey && liveKey !== key && liveMonth);
    const republish = liveKey === key;
    const pendingLive = switching && hasUnpublishedChanges(liveMonth);
    const ownUnsaved = dirtyScopes.size > 0;
    const notes = [];
    if (pendingLive) notes.push(`${formatMonth(liveKey)}에 발행하지 않은 수정사항이 있습니다. 해당 수정사항은 Front에 반영되지 않으며 별도 기록으로 보존됩니다.`);
    if (ownUnsaved) notes.push("현재 작업 중인 섹션의 저장하지 않은 변경사항도 함께 저장되어 발행됩니다.");
    const head = switching
      ? `${formatMonth(key)} 콘텐츠를 발행하시겠습니까?\n발행 즉시 서비스에 반영되며, 현재 운영 중인 ${formatMonth(liveKey)} 콘텐츠는 운영 종료됩니다.`
      : republish
        ? `${formatMonth(key)} 콘텐츠를 재발행하시겠습니까?\n재발행 즉시 수정한 편성이 서비스에 반영됩니다.`
        : `${formatMonth(key)} 콘텐츠를 발행하시겠습니까?\n발행 즉시 서비스에 반영됩니다.`;
    const accepted = await confirmAction({ title: "콘텐츠 편성 발행", body: [head, ...notes].join("\n\n"), okText: republish ? "재발행" : "발행" });
    if (!accepted) return;
    // 확인창이 열려 있는 동안 다른 관리자가 편집을 시작한 경우
    if (blockedBy().length) { await showBlocked(blockedBy()); return; }
    let conflict = null;
    const done = commitStored(stored => {
      conflict = applyOwnScopes(stored, key);
      if (conflict) return false;
      const month = stored.months[key];
      const previousKey = stored.liveMonthKey;
      month.status = "published";
      month.published = createPublishedSnapshot(month);
      stored.liveMonthKey = key;
      addMonthHistory(month, key, `${formatMonth(key)} 멤버십전용관 ${republish ? "재발행" : "발행"}`);
      if (previousKey && previousKey !== key && stored.months[previousKey]) endLiveMonth(stored.months[previousKey], previousKey, key);
    }, { clearContent: true });
    if (conflict) { await handleSaveConflict(conflict); return; }
    if (!done) { toast("발행하지 못했습니다. 브라우저 저장 공간을 확인해 주세요.", "error"); return; }
    renderAll();
    toast("콘텐츠가 발행되었습니다.", "success");
  }

  // 발행 이력이 있는 월(현재 작업 월 제외)을 최신 월부터 정렬
  function availableCopyMonthKeys() {
    return Object.keys(state.months)
      .filter(key => key !== currentMonthKey && state.months[key].published?.sections)
      .sort().reverse();
  }

  function selectedCopyMonthKey() {
    return $("#copySourceMonthKey").value || "";
  }

  function monthHasContent(month) {
    return (month?.sections || []).some(section =>
      (section.items || []).length || (section.themeGroups || []).some(theme => (theme.items || []).length));
  }

  const COPY_NOTE = "불러온 콘텐츠는 발행 전까지 실제 서비스에 반영되지 않습니다.";

  function renderCopyMonthModal() {
    const keys = availableCopyMonthKeys();
    $("#copyMonthCurrent").textContent = formatMonth(currentMonthKey);
    $("#copySourceMonthKey").innerHTML = keys.map(key => `<option value="${key}">${formatMonth(key)}</option>`).join("");
    $("#copySourceMonthKey").disabled = !keys.length;
    renderCopySourceInfo();
  }

  function renderCopySourceInfo() {
    const hasSource = Boolean(state.months[selectedCopyMonthKey()]?.published);
    const locks = otherAdminEditLocks(currentMonthKey);
    $("#copySourcePreviewBtn").disabled = !hasSource;
    $("#copyMonthSourceInfo").textContent = hasSource ? COPY_NOTE : "불러올 수 있는 발행 월이 없습니다.";
    if (locks.length) {
      const names = locks.map(lock => `${lockWho(lock)}(${lockScopeLabel(lock)})`).join(", ");
      $("#copyMonthLock").textContent = `${names}가 ${formatMonth(currentMonthKey)} 편성을 편집 중이어서 불러올 수 없습니다. 편집이 끝난 후 다시 시도해 주세요.`;
    }
    $("#copyMonthLock").hidden = !locks.length;
    $("#copyMonthApply").disabled = !hasSource || locks.length > 0;
  }

  function previewPublishedMonth() {
    const sourceKey = selectedCopyMonthKey();
    const source = state.months[sourceKey];
    if (!source?.published) return;
    const snapshot = source.published;
    const applied = state.appliedCommonSettings?.pageSettings || commonPageSettings();
    const month = { ...clone(source), status: "published", sections: clone(snapshot.sections), pageSettings: { ...clone(applied), categories: clone(snapshot.categories) } };
    delete month.published;
    const payload = {
      monthKey: sourceKey,
      month,
      label: `${formatMonth(sourceKey)} 최종 발행본 미리보기`,
      selectedSectionId: snapshot.sections[0]?.id,
      focusSelectedSection: false,
      generatedAt: `최종 발행 ${snapshot.publishedAt || "정보 없음"}`
    };
    try { localStorage.setItem(PREVIEW_KEY, JSON.stringify(payload)); } catch (error) { console.warn(error); }
    window.getMembershipPreviewData = () => clone(payload);
    window.open("membership_admin_preview.html", "_blank", "noopener=false");
  }

  function openCopyMonthModal() {
    if (currentAdminView !== "content") {
      toast("편성 불러오기는 콘텐츠 편성관리에서만 사용할 수 있습니다.", "error");
      return;
    }
    if (isMonthReadOnly(currentMonthKey)) return;
    renderCopyMonthModal();
    $("#copyMonthBackdrop").classList.add("open");
    $("#copyMonthBackdrop").setAttribute("aria-hidden", "false");
    $("#copySourceMonthKey").focus();
  }

  function closeCopyMonthModal() {
    $("#copyMonthBackdrop").classList.remove("open");
    $("#copyMonthBackdrop").setAttribute("aria-hidden", "true");
  }

  async function copySelectedMonth() {
    const sourceKey = selectedCopyMonthKey();
    const snapshot = state.months[sourceKey]?.published;
    if (!snapshot || sourceKey === currentMonthKey) { toast("불러올 편성 월을 확인해 주세요.", "error"); return; }
    if (otherAdminEditLocks(currentMonthKey).length) {
      renderCopySourceInfo();
      toast("다른 관리자가 편집 중이어서 불러올 수 없습니다.", "error");
      return;
    }
    if (monthHasContent(currentMonth())) {
      const accepted = await confirmAction({
        title: "편성 불러오기",
        body: "현재 편성 내용이 선택한 월의 편성 내용으로 변경됩니다. 불러오시겠습니까?",
        okText: "불러오기"
      });
      if (!accepted) return;
      // 확인창이 열려 있는 동안 다른 관리자가 편집을 시작한 경우
      if (otherAdminEditLocks(currentMonthKey).length) {
        renderCopySourceInfo();
        toast("다른 관리자가 편집 중이어서 불러올 수 없습니다.", "error");
        return;
      }
    }
    materializeCurrentMonth();
    // 발행 원본(snapshot)은 복사본만 사용하고 변경하지 않음. 현재 월의 기존 발행본(published)도 유지되어 발행 전까지 Front 미반영
    currentMonth().sections = clone(snapshot.sections);
    currentMonth().pageSettings.categories = clone(snapshot.categories);
    syncMonthNavigation(currentMonth());
    if (!currentMonth().published) currentMonth().status = "draft";
    currentSectionId = currentMonth().sections[0].id;
    recordHistory(`${formatMonth(sourceKey)} 발행본 편성 불러오기`, { area: "콘텐츠 편성관리", areaKey: "content", type: "수정" });
    // 전체 편성 교체: 다른 관리자의 작업에 영향을 주므로 저장 시점에도 편집 잠금을 다시 확인
    if (otherAdminEditLocks(currentMonthKey).length) { renderCopySourceInfo(); toast("다른 관리자가 편집 중이어서 불러올 수 없습니다.", "error"); return; }
    commitStored(stored => replaceWholeMonth(stored, currentMonthKey, currentMonth()), { clearContent: true });
    closeCopyMonthModal();
    $("#contentSearch").value = "";
    renderAll();
    toast("편성을 불러왔습니다.", "success");
  }

  // 신규 편성 생성: 월을 선택해도 자동 생성하지 않고, 이 버튼을 눌렀을 때만 저장
  function createCurrentMonth() {
    const key = currentMonthKey;
    if (state.months[key]) return;
    const month = materializeCurrentMonth();
    month.history = [{ action: `${formatMonth(key)} 신규 편성 생성`, at: nowText(), by: USER_NAME }];
    currentSectionId = month.sections[0].id;
    commitStored(stored => { if (!stored.months[key]) stored.months[key] = clone(month); }, { clearContent: true });
    renderAll();
    toast(`${formatMonth(key)} 편성을 생성했습니다.`, "success");
  }

  function preview() {
    if (currentAdminView === "main" && activeMainPanelId === "guestSettings") {
      const payload = {
        settings: guestService.normalize(clone(commonSettings().guest)),
        latest: guestService.readApplied(state).latest
      };
      window.getMembershipGuestPreview = () => clone(payload);
      window.open("./kidkidsmembership.html?userStatus=guest&guestPreview=1", "_blank", "noopener=false");
      return;
    }
    const previewMonth = clone(currentMonth());
    const endedSnapshot = isMonthReadOnly(currentMonthKey) ? currentMonth().published : null;
    if (endedSnapshot) previewMonth.sections = clone(endedSnapshot.sections);
    const commonById = new Map(monthSections().map(section => [section.id, section]));
    previewMonth.pageSettings = { ...clone(commonPageSettings()), categories: clone(endedSnapshot ? endedSnapshot.categories : currentMonth().pageSettings.categories) };
    previewMonth.sections = previewMonth.sections.map(section => {
      const common = commonById.get(section.id) || {};
      return { ...section, adminName: common.adminName || section.adminName, layoutTheme: common.layoutTheme || section.layoutTheme, visible: common.visible !== false && section.visible !== false };
    });
    const payload = { monthKey: currentMonthKey, month: previewMonth, selectedSectionId: currentSectionId, focusSelectedSection: currentAdminView === "content", generatedAt: nowText() };
    try { localStorage.setItem(PREVIEW_KEY, JSON.stringify(payload)); } catch (error) { console.warn(error); }
    window.getMembershipPreviewData = () => clone(payload);
    window.open("membership_admin_preview.html", "_blank", "noopener=false");
  }

  function previewHeroBanner(bannerId) {
    const banner = commonPageSettings().heroBanners.find(item => item.id === bannerId);
    if (!banner) return;
    const previewMonth = clone(currentMonth());
    previewMonth.pageSettings = { ...clone(commonPageSettings()), categories: clone(currentMonth().pageSettings.categories) };
    // 선택한 배너 한 개를 노출 여부·기간과 관계없이 확인합니다.
    previewMonth.pageSettings.heroBanners = [{ ...clone(banner), visible: true, displayType: "always", startDate: "", startTime: "", endDate: "", endTime: "" }];
    const payload = { monthKey: currentMonthKey, month: previewMonth, selectedSectionId: currentSectionId, focusSelectedSection: false, generatedAt: nowText() };
    try { localStorage.setItem(PREVIEW_KEY, JSON.stringify(payload)); } catch (error) { console.warn(error); }
    window.getMembershipPreviewData = () => clone(payload);
    window.open("membership_admin_preview.html", "_blank", "noopener=false");
  }

  function previewPromotion(promotionId) {
    const promo = commonPageSettings().promotions.find(item => item.id === promotionId);
    if (!promo) return;
    const previewMonth = clone(currentMonth());
    previewMonth.pageSettings = { ...clone(commonPageSettings()), categories: clone(currentMonth().pageSettings.categories) };
    // 선택한 프로모션 한 개를 노출 여부·기간과 관계없이 확인합니다.
    previewMonth.pageSettings.promotions = [{ ...clone(promo), common: { ...clone(promo.common), visible: true }, displayType: "always", startDate: "", startTime: "", endDate: "", endTime: "" }];
    // forcePromotion: 이 배너 한 개를 노출 여부·기간·원본 운영 상태와 관계없이 카드로 확인합니다(실제 Front 노출 판단과 별개).
    const payload = { monthKey: currentMonthKey, month: previewMonth, selectedSectionId: currentSectionId, focusSelectedSection: false, scrollTo: "promotion", forcePromotion: true, generatedAt: nowText() };
    try { localStorage.setItem(PREVIEW_KEY, JSON.stringify(payload)); } catch (error) { console.warn(error); }
    window.getMembershipPreviewData = () => clone(payload);
    window.open("membership_admin_preview.html", "_blank", "noopener=false");
  }

  function addHeroBanner() {
    const banners = commonPageSettings().heroBanners;
    const timestamp = nowText();
    const banner = {
      id: `hero-banner-${Date.now()}`,
      label: `새 히어로 배너 ${banners.length + 1}`,
      title: "",
      subtitle: "",
      badge: "",
      image: "",
      targetUrl: "",
      visible: false,
      displayType: "always",
      startDate: "",
      startTime: "",
      endDate: "",
      endTime: "",
      createdAt: timestamp,
      updatedAt: timestamp
    };
    banners.push(banner);
    activeHeroBannerId = banner.id;
    setDirty(`${banner.label} 추가`);
    openHeroEditor(banner.id, true);
    toast("새 히어로 배너 등록 화면을 열었습니다.", "success");
  }

  function addLayoutSection() {
    const structureBlock = lockBlockFor(STRUCTURE_SCOPE);
    if (structureBlock) { toast(editLockMessage(structureBlock, STRUCTURE_SCOPE), "error"); return; }
    const sections = monthSections();
    const nextNumber = sections.length + 1;
    const section = {
      id: `section-${Date.now()}`,
      adminName: `새 섹션 ${nextNumber}`,
      displayTitle: "새 콘텐츠 영역",
      subtitle: "섹션 보조문구를 입력하세요.",
      badges: [],
      visible: true,
      layoutTheme: "popular-ranking",
      items: []
    };
    sections.push(section);
    currentMonth().pageSettings.categories.push({
      id: `category-${section.id}`,
      label: `새 메뉴 ${nextNumber}`,
      targetSectionId: section.id,
      visible: true
    });
    currentSectionId = section.id;
    setDirty(`‘${section.adminName}’ 섹션 영역 추가`, STRUCTURE_SCOPE);
    renderSectionLayouts();
    renderSections();
    renderCategoryMenus();
    toast(`${formatMonth(currentMonthKey)}에 새 섹션 영역을 추가했습니다. 레이아웃 테마를 선택해 주세요.`, "success");
    setTimeout(() => $(`[data-category-target] option[value="${section.id}"]`)?.closest("select")?.focus(), 0);
  }

  function openSectionSettings() {
    sectionSettingsDraft = monthSections().map(section => ({ id: section.id, adminName: section.adminName }));
    renderSectionSettings();
    openDrawer("#sectionSettingsBackdrop");
  }

  function renderSectionSettings() {
    $("#sectionSettingsList").innerHTML = sectionSettingsDraft.map((section, index) => `
      <div class="settings-row" data-settings-id="${escapeHtml(section.id)}">
        <span class="settings-index">${String(index + 1).padStart(2, "0")}</span>
        <input class="input" value="${escapeHtml(section.adminName)}" data-settings-title="${escapeHtml(section.id)}" />
        <button class="settings-delete" data-settings-delete="${escapeHtml(section.id)}" title="섹션 삭제">×</button>
      </div>`).join("");
    $$('[data-settings-title]').forEach(input => input.addEventListener("input", () => {
      const item = sectionSettingsDraft.find(section => section.id === input.dataset.settingsTitle);
      item.adminName = input.value;
    }));
    $$('[data-settings-delete]').forEach(button => button.addEventListener("click", () => {
      const original = monthSections().find(section => section.id === button.dataset.settingsDelete);
      if (original && sectionContentCount(original)) { toast("이 월에 편성된 콘텐츠가 있는 섹션은 삭제할 수 없습니다.", "error"); return; }
      if (sectionSettingsDraft.length <= 1) { toast("섹션은 최소 1개가 필요합니다.", "error"); return; }
      sectionSettingsDraft = sectionSettingsDraft.filter(section => section.id !== button.dataset.settingsDelete);
      renderSectionSettings();
    }));
  }

  function addSectionSetting() {
    const id = `section-${Date.now()}`;
    sectionSettingsDraft.push({ id, adminName: "새 섹션" });
    renderSectionSettings();
    setTimeout(() => $(`[data-settings-title="${id}"]`)?.select(), 0);
  }

  function saveSectionSettings() {
    if (sectionSettingsDraft.some(section => !section.adminName.trim())) { toast("모든 관리용 섹션명을 입력해주세요.", "error"); return; }
    const previous = monthSections();
    currentMonth().sections = sectionSettingsDraft.map(draft => {
      const existing = previous.find(section => section.id === draft.id);
      return existing ? { ...existing, adminName: draft.adminName.trim() } : { id: draft.id, adminName: draft.adminName.trim(), displayTitle: "새 섹션 타이틀", subtitle: "섹션 보조문구를 입력하세요.", badges: [], visible: true, layoutTheme: "popular-ranking", items: [] };
    });
    if (!monthSections().some(section => section.id === currentSectionId)) currentSectionId = monthSections()[0].id;
    setDirty("섹션 구조 변경", STRUCTURE_SCOPE);
    closeDrawer("#sectionSettingsBackdrop");
    renderAll();
    toast("섹션 구조를 변경했습니다. 저장하면 반영됩니다.", "success");
  }

  function bindCopyInput(id, resolveTarget, property, historyLabel, afterInput) {
    const input = $(`#${id}`);
    let previousValue = resolveTarget()[property] ?? "";
    input.addEventListener("focus", () => { previousValue = resolveTarget()[property] ?? ""; });
    input.addEventListener("input", () => {
      resolveTarget()[property] = input.value;
      updateCopyCounter(input);
      setDirty();
      if (afterInput) afterInput();
    });
    const commitHistory = () => {
      const nextValue = resolveTarget()[property] ?? "";
      if (String(previousValue) !== String(nextValue)) recordHistory(historyLabel, { before: previousValue || "-", after: nextValue || "-" });
      previousValue = nextValue;
      renderHistory();
      renderAudit();
    };
    input.addEventListener("change", commitHistory);
    input.addEventListener("blur", commitHistory);
  }

  function bindGlobalEvents() {
    bindGuestSettings();
    $("#homeModeTab").addEventListener("click", () => switchAdminView("home"));
    $("#mainModeTab").addEventListener("click", () => switchAdminView("main"));
    $("#contentModeTab").addEventListener("click", () => switchAdminView("content"));
    $("#statsModeTab").addEventListener("click", () => switchAdminView("stats"));
    $("#historyModeTab").addEventListener("click", openHistoryView);
    $("#homeCurationShortcut").addEventListener("click", () => navigateFromHome("content", "", state.liveMonthKey || calendarMonthKey));
    $("#homeStatsAll").addEventListener("click", () => navigateFromHome("stats", "statsPopularContent"));
    $("#homeHistoryAll").addEventListener("click", openHistoryView);
    $("#homePrevYear").addEventListener("click", () => { homeDashboardYear -= 1; renderHomeDashboard(); });
    $("#homeNextYear").addEventListener("click", () => { homeDashboardYear += 1; renderHomeDashboard(); });
    $$('[data-home-scroll]').forEach(button => button.addEventListener("click", () => {
      $$('[data-home-scroll]').forEach(item => item.classList.toggle("active", item === button));
      document.getElementById(button.dataset.homeScroll)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }));
    window.addEventListener("membership-stats-ready", () => {
      if (currentAdminView === "home" && !historyViewOpen) renderHomeDashboard();
    });
    $$("[data-main-anchor]").forEach(button => button.addEventListener("click", () => {
      if (historyViewOpen) {
        historyViewOpen = false;
        currentAdminView = "main";
        renderAdminView();
      }
      switchMainPanel(button.dataset.mainAnchor);
    }));
    $("#monthPickerGrid").addEventListener("click", event => {
      const button = event.target.closest("[data-month-key]");
      if (button) switchMonth(button.dataset.monthKey);
    });
    $("#monthPickerPrev").addEventListener("click", () => { monthPickerYear = Math.max(2000, monthPickerYear - 1); renderMonthPicker(); });
    $("#monthPickerNext").addEventListener("click", () => { monthPickerYear = Math.min(2100, monthPickerYear + 1); renderMonthPicker(); });
    $("#createMonthBtn").addEventListener("click", createCurrentMonth);
    $("#copyMonthBtn").addEventListener("click", openCopyMonthModal);
    $("#copySourceMonthKey").addEventListener("change", renderCopySourceInfo);
    $("#copySourcePreviewBtn").addEventListener("click", previewPublishedMonth);
    $("#copyMonthCancel").addEventListener("click", closeCopyMonthModal);
    $("#copyMonthClose").addEventListener("click", closeCopyMonthModal);
    $("#copyMonthApply").addEventListener("click", copySelectedMonth);
    $("#copyMonthBackdrop").addEventListener("click", event => { if (event.target.id === "copyMonthBackdrop") closeCopyMonthModal(); });
    $("#addHeroBannerBtn").addEventListener("click", addHeroBanner);
    $("#heroEditorBackBtn").addEventListener("click", closeHeroEditor);
    $("#heroEditorDoneBtn").addEventListener("click", () => {
      try {
        currentHeroBanner().targetUrl = normalizeLinkUrl($("#heroTargetUrlInput").value, "타겟 링크");
      } catch (error) {
        toast(error.message, "error");
        $("#heroTargetUrlInput").focus();
        return;
      }
      const scheduleError = validateSchedule(currentHeroBanner(), "hero");
      if (scheduleError) { toast(scheduleError, "error"); return; }
      touchCurrentHeroBanner();
      const wasNew = heroEditorIsNew;
      closeHeroEditor();
      toast(wasNew ? "히어로 배너를 등록했습니다." : "히어로 배너 수정을 완료했습니다.", "success");
    });
    bindScheduleFields("hero", currentHeroBanner, "히어로 배너", { areaKey: "hero", area: "공통 설정 > 히어로 배너" }, () => {
      renderScheduleFields("hero", currentHeroBanner());
    });

    // ----- 하단 프로모션 목록·편집기 -----
    $("#addPromotionBtn").addEventListener("click", addPromotion);
    $("#importAdBannerBtn").addEventListener("click", openAdImport);
    $("#adImportClose").addEventListener("click", closeAdImport);
    $("#adImportCancel").addEventListener("click", closeAdImport);
    $("#adImportBackdrop").addEventListener("click", event => { if (event.target.id === "adImportBackdrop") closeAdImport(); });
    $("#adImportApply").addEventListener("click", applyAdImport);
    $("#adImportSelectAll").addEventListener("change", event => toggleAdImportAll(event.target.checked));
    $("#adImportSearch").addEventListener("input", event => { adImport.query = event.target.value; renderAdImport(); });
    $("#adImportSearch").addEventListener("keydown", event => { if (event.key === "Enter") { adImport.query = event.target.value; renderAdImport(); } });
    $("#adImportSearchBtn").addEventListener("click", () => { adImport.query = $("#adImportSearch").value; renderAdImport(); });
    $("#promoEditorBackBtn").addEventListener("click", closePromotionEditor);
    $("#promoEditorDoneBtn").addEventListener("click", () => {
      const promo = currentPromotion();
      if (!promo) return;
      const linkedPromo = Boolean(promo.source);
      if (!linkedPromo && !String(promo.label || "").trim()) { toast("프로모션명을 입력해 주세요.", "error"); $("#promoNameInput").focus(); return; }
      if (linkedPromo && !AdCenter.resolveBanner(promo).title.trim()) { toast("제목을 입력해 주세요.", "error"); $("#promoLinkedTitle").focus(); return; }
      try {
        const normalizedUrl = normalizeLinkUrl($("#promoUrlInput").value, "프로모션 URL");
        if (linkedPromo) setPromoOverride(promo, "linkUrl", normalizedUrl);
        else promo.common.linkUrl = normalizedUrl;
      } catch (error) {
        toast(error.message, "error");
        $("#promoUrlInput").focus();
        return;
      }
      if (linkedPromo) promo.label = AdCenter.resolveBanner(promo).title || promo.label;
      const scheduleError = validateSchedule(promo, "promo");
      if (scheduleError) { toast(scheduleError, "error"); return; }
      promo.updatedAt = nowText();
      const wasNew = promoEditorIsNew;
      closePromotionEditor();
      toast(wasNew ? "하단 프로모션을 등록했습니다." : "하단 프로모션 수정을 완료했습니다.", "success");
    });
    bindScheduleFields("promo", currentPromotion, "하단 프로모션", { areaKey: "promotion", area: "공통 설정 > 하단 프로모션" }, () => {
      const promo = currentPromotion();
      renderScheduleFields("promo", promo);
      renderLinkedPanel(promo, false); // 노출 기간을 직접 지정하면 등록 방식이 '연동·수정'으로 바뀝니다.
    });
    $("#addLayoutSectionBtn").addEventListener("click", addLayoutSection);
    $("#openStructureBtn").addEventListener("click", () => setStructureOpen(true));
    $("#structureBackBtn").addEventListener("click", () => setStructureOpen(false));
    $("#addProgramShortcutBtn").addEventListener("click", addProgramShortcut);
    $("#previewBtn").addEventListener("click", preview);
    $("#saveDraftBtn").addEventListener("click", saveDraft);
    $("#quickSaveBtn").addEventListener("click", saveDraft);
    $("#publishBtn").addEventListener("click", publish);
    $("#addContentBtn").addEventListener("click", () => openContentDrawer("section"));
    $("#addThemeBtn").addEventListener("click", addTheme);
    $("#themeEditorBackBtn").addEventListener("click", closeThemeEditor);
    $("#themeEditorDoneBtn").addEventListener("click", () => {
      const theme = currentTheme();
      if (!theme) return;
      if (!theme.name.trim()) { toast("테마명을 입력해 주세요.", "error"); $("#themeNameInput").focus(); return; }
      try { theme.ctaUrl = normalizeLinkUrl($("#themeUrlInput").value, "CTA 연결 URL"); }
      catch (error) { toast(error.message, "error"); $("#themeUrlInput").focus(); return; }
      touchTheme(theme);
      closeThemeEditor();
      toast("테마 편집을 완료했습니다.", "success");
    });
    $("#addThemeContentBtn").addEventListener("click", () => openContentDrawer("theme"));
    const updateThemeField = (id, key, action) => $(id).addEventListener("input", event => {
      const theme = currentTheme();
      if (!theme) return;
      theme[key] = event.target.value;
      touchTheme(theme);
      setDirty(action);
    });
    updateThemeField("#themeNameInput", "name", "테마명 수정");
    updateThemeField("#themeSubtitleInput", "subtitle", "테마 보조문구 수정");
    updateThemeField("#themeCtaInput", "ctaLabel", "테마 CTA 문구 수정");
    updateThemeField("#themeUrlInput", "ctaUrl", "테마 CTA URL 수정");
    $("#themeOpenNewWindowInput").addEventListener("change", event => {
      const theme = currentTheme(); if (!theme) return;
      theme.openNewWindow = event.target.checked; touchTheme(theme);
      $("#themeOpenNewWindowLabel").textContent = theme.openNewWindow ? "ON" : "OFF";
      setDirty(`‘${theme.name}’ 새창 열기 ${theme.openNewWindow ? "ON" : "OFF"}`);
    });
    $("#themeVisibleInput").addEventListener("change", event => {
      const theme = currentTheme(); if (!theme) return;
      theme.visible = event.target.checked; touchTheme(theme);
      $("#themeVisibleLabel").textContent = theme.visible ? "ON" : "OFF";
      setDirty(`‘${theme.name}’ 테마 노출 ${theme.visible ? "ON" : "OFF"}`);
    });
    $("#themeImageUploadBtn").addEventListener("click", () => $("#themeImageFileInput").click());
    $("#themeImageDeleteBtn").addEventListener("click", () => {
      const theme = currentTheme(); if (!theme) return;
      theme.image = ""; touchTheme(theme); setDirty(`‘${theme.name}’ 대표 이미지 삭제`); renderThemeEditor(theme);
    });
    $("#themeImageFileInput").addEventListener("change", async event => {
      const file = event.target.files?.[0]; event.target.value = "";
      if (!file) return;
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { toast("JPG, PNG, WebP 이미지만 등록할 수 있습니다.", "error"); return; }
      try {
        const theme = currentTheme(); if (!theme) return;
        theme.image = await fileToDataUrl(file); touchTheme(theme); setDirty(`‘${theme.name}’ 대표 이미지 등록`); renderThemeEditor(theme);
        toast("테마 대표 이미지를 등록했습니다.", "success");
      } catch (error) { toast("이미지를 읽지 못했습니다.", "error"); }
    });
    $("#guestPreviewOptionInput").addEventListener("change", event => { $("#guestPreviewOptionLabel").textContent = event.target.checked ? "ON" : "OFF"; });
    $("#recommendBtn").addEventListener("click", openRecommendations);
    $("#openHistoryBtn").addEventListener("click", openHistoryView);
    $("#historyPeriodFilter").addEventListener("change", event => {
      $("#historyCustomRange").hidden = event.target.value !== "custom";
    });
    $("#historySearchBtn").addEventListener("click", () => applyHistoryFilters());
    $("#historyDetailClose").addEventListener("click", closeHistoryDetail);
    $("#historyDetailConfirm").addEventListener("click", closeHistoryDetail);
    $("#historyDetailBackdrop").addEventListener("click", event => { if (event.target.id === "historyDetailBackdrop") closeHistoryDetail(); });
    $("#contentSearch").addEventListener("input", renderTable);

    bindCopyInput("heroLabelInput", currentHeroBanner, "label", "히어로 배너명 수정", () => {
      touchCurrentHeroBanner();
      $("#heroBannerEditorLabel").textContent = currentHeroBanner().label || "이름 없는 배너";
    });
    bindCopyInput("heroTitleInput", currentHeroBanner, "title", "히어로 배너 메인 타이틀 수정", touchCurrentHeroBanner);
    bindCopyInput("heroSubtitleInput", currentHeroBanner, "subtitle", "히어로 배너 보조문구 수정", touchCurrentHeroBanner);
    bindCopyInput("heroBadgeInput", currentHeroBanner, "badge", "히어로 배너 배지 수정", touchCurrentHeroBanner);
    bindCopyInput("heroTargetUrlInput", currentHeroBanner, "targetUrl", "히어로 배너 타겟 링크 수정", touchCurrentHeroBanner);
    const promoTarget = key => () => currentPromotion()?.[key] || {};
    const promoLiveUpdate = () => { touchCurrentPromotion(); renderPromotionLivePreview(); };
    bindCopyInput("promoNameInput", () => currentPromotion() || {}, "label", "프로모션명 수정", () => {
      touchCurrentPromotion();
      $("#promoEditorLabel").textContent = currentPromotion()?.label || "이름 없는 프로모션";
    });
    bindCopyInput("promoBadgeInput", promoTarget("design"), "badge", "프로모션 배지 수정", promoLiveUpdate);
    bindCopyInput("promoTitleInput", promoTarget("design"), "title", "프로모션 메인 문구 수정", promoLiveUpdate);
    bindCopyInput("promoSubtitleInput", promoTarget("design"), "subtitle", "프로모션 보조문구 수정", promoLiveUpdate);
    bindCopyInput("promoCtaInput", promoTarget("design"), "ctaLabel", "프로모션 디자인형 CTA 수정", promoLiveUpdate);
    bindCopyInput("promoImageCtaInput", promoTarget("image"), "ctaLabel", "프로모션 통이미지형 CTA 수정", promoLiveUpdate);
    bindCopyInput("promoImageTitleInput", promoTarget("image"), "title", "프로모션 통이미지형 카드 제목 수정", promoLiveUpdate);
    bindCopyInput("promoImageSubtitleInput", promoTarget("image"), "subtitle", "프로모션 통이미지형 카드 보조문구 수정", promoLiveUpdate);
    // 광고센터 연동 배너: 제목·내용·URL은 입력하면 개별 수정값으로 저장되고(원본과 같거나 비우면 원본 연동), 등록 방식 표시를 갱신합니다.
    const linkedLiveUpdate = () => { touchCurrentPromotion(); renderPromotionLivePreview(); const promo = currentPromotion(); if (promo) renderLinkedPanel(promo, false); };
    const resyncLinkedInputs = () => { const promo = currentPromotion(); if (promo?.source) renderLinkedPanel(promo, true); };
    bindCopyInput("promoLinkedTitle", promoOverrideTarget, "title", "연동 기획전 제목 수정", linkedLiveUpdate);
    bindCopyInput("promoLinkedContent", promoOverrideTarget, "content", "연동 기획전 내용 수정", linkedLiveUpdate);
    ["promoLinkedTitle", "promoLinkedContent"].forEach(id => $(`#${id}`).addEventListener("blur", resyncLinkedInputs));
    bindCopyInput("promoUrlInput", () => (currentPromotion()?.source ? promoOverrideTarget() : (currentPromotion()?.common || {})), "linkUrl", "프로모션 링크 수정", linkedLiveUpdate);
    $("#promoUrlInput").addEventListener("blur", resyncLinkedInputs);
    $$("[data-override-reset]").forEach(button => button.addEventListener("click", () => restorePromoField(button.dataset.overrideReset)));
    $("#promoRestoreBtn").addEventListener("click", restorePromoAll);
    $("#promoLinkedImageBtn").addEventListener("click", () => $("#promoImageFileInput").click());
    bindCopyInput("sectionDisplayTitleInput", currentSection, "displayTitle", "섹션 Front 타이틀 수정");
    bindCopyInput("sectionSubtitleInput", currentSection, "subtitle", "섹션 보조문구 수정");
    $$("[data-section-badge]").forEach(button => button.addEventListener("click", () => toggleSectionBadge(button.dataset.sectionBadge)));
    bindCopyInput("featuredTitleInput", currentSection, "featuredTitle", "대표 카드 타이틀 수정");
    bindCopyInput("featuredDescriptionInput", currentSection, "featuredDescription", "대표 카드 설명 수정");
    bindCopyInput("featuredCtaInput", currentSection, "featuredCta", "대표 카드 CTA 수정");

    $$('input[name="promoType"]').forEach(input => input.addEventListener("change", () => {
      const promo = currentPromotion();
      if (!promo) return;
      promo.bannerType = input.value;
      touchCurrentPromotion();
      setDirty(`하단 프로모션 배너 유형 ${input.value === "design" ? "디자인형" : "통이미지형"} 선택`);
      renderPromotionSettings();
    }));
    $("#promoOpenNewWindowInput").addEventListener("change", event => {
      const promo = currentPromotion();
      if (!promo) return;
      promo.common.openNewWindow = event.target.checked;
      touchCurrentPromotion();
      setDirty(`하단 프로모션 새창 열기 ${event.target.checked ? "ON" : "OFF"}`);
      renderPromotionSettings();
    });
    $("#promoCommonVisibleInput").addEventListener("change", event => {
      const promo = currentPromotion();
      if (!promo) return;
      promo.common.visible = event.target.checked;
      touchCurrentPromotion();
      setDirty(`하단 프로모션 배너 노출 ${event.target.checked ? "ON" : "OFF"}`);
      renderPromotionSettings();
    });
    $("#promoImageChangeBtn").addEventListener("click", () => $("#promoImageFileInput").click());
    $("#promoImageDeleteBtn").addEventListener("click", () => {
      const promo = currentPromotion();
      if (!promo) return;
      promo.image.imageUrl = "";
      touchCurrentPromotion();
      setDirty("하단 프로모션 통이미지 삭제");
      renderPromotionSettings();
    });
    $("#promoImageFileInput").addEventListener("change", async event => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { toast("JPG, PNG, WebP 이미지만 등록할 수 있습니다.", "error"); return; }
      try {
        const promo = currentPromotion();
        if (!promo) return;
        const dataUrl = await fileToDataUrl(file);
        if (promo.source) {
          // 연동 배너: 이미지를 바꿔도 광고센터 원본 이미지는 그대로이고, 멤버십전용관에서만 이 이미지로 표시됩니다.
          const before = AdCenter.resolveBanner(promo).overridden.imageUrl ? "수정값 이미지" : "원본 이미지";
          setPromoOverride(promo, "imageUrl", dataUrl);
          touchCurrentPromotion();
          setDirty();
          recordHistory(`하단 프로모션 ‘${promoDisplayName(promo)}’ 배너 이미지 변경`, { areaKey: "promotion", area: "공통 설정 > 하단 프로모션", type: "이미지 변경", item: "배너 이미지", before, after: "멤버십전용관 수정 이미지" });
          renderPromotionSettings();
          toast("배너 이미지를 변경했습니다. 광고센터 원본 이미지는 바뀌지 않습니다.", "success");
          return;
        }
        promo.image.imageUrl = dataUrl;
        touchCurrentPromotion();
        setDirty("하단 프로모션 통이미지 등록");
        renderPromotionSettings();
        toast("통이미지 배너를 등록했습니다.", "success");
      } catch (error) { toast("이미지를 읽지 못했습니다.", "error"); }
    });

    $("#heroBannerVisibleInput").addEventListener("change", event => {
      currentHeroBanner().visible = event.target.checked;
      touchCurrentHeroBanner();
      $("#heroBannerVisibleLabel").textContent = event.target.checked ? "ON" : "OFF";
      setDirty(`${currentHeroBanner().label} 노출 ${event.target.checked ? "ON" : "OFF"}`);
      renderHeroBannerManager();
    });
    $("#heroImageChangeBtn").addEventListener("click", () => $("#heroImageFileInput").click());
    $("#heroImageDeleteBtn").addEventListener("click", () => {
      const banner = currentHeroBanner();
      banner.image = "";
      touchCurrentHeroBanner();
      setDirty(`${banner.label} 통이미지 삭제`);
      renderHeroBannerManager();
    });

    $("#heroImageFileInput").addEventListener("change", async event => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;
      if (!file.type.startsWith("image/")) { toast("이미지 파일만 업로드할 수 있습니다.", "error"); return; }
      try {
        const banner = currentHeroBanner();
        banner.image = await fileToDataUrl(file);
        touchCurrentHeroBanner();
        setDirty(`${banner.label} 통이미지 교체`);
        renderHeroBannerManager();
        toast("히어로 배너 통이미지를 교체했습니다.", "success");
      } catch (error) { toast("이미지를 읽지 못했습니다.", "error"); }
    });

    $("#programIconFileInput").addEventListener("change", async event => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file || !programIconTargetId) return;
      if (!file.type.startsWith("image/")) { toast("이미지 파일만 업로드할 수 있습니다.", "error"); return; }
      try {
        const item = commonPageSettings().programShortcuts.find(program => program.id === programIconTargetId);
        if (!item) return;
        item.icon = await fileToDataUrl(file);
        setDirty(`‘${item.label}’ 프로그램 아이콘 교체`);
        renderProgramShortcuts();
        toast("프로그램 원형 아이콘을 교체했습니다.", "success");
      } catch (error) { toast("이미지를 읽지 못했습니다.", "error"); }
      finally { programIconTargetId = null; }
    });

    $("#sectionVisibleInput").addEventListener("change", event => {
      const monthSection = monthSections().find(section => section.id === currentSectionId);
      if (monthSection) monthSection.visible = event.target.checked;
      $("#sectionVisibleLabel").textContent = event.target.checked ? "ON" : "OFF";
      setDirty(`‘${currentSection().adminName}’ 섹션 노출 ${event.target.checked ? "ON" : "OFF"}`);
      renderSections();
    });
    $("#deleteCurrentSectionBtn").addEventListener("click", () => deleteSectionById(currentSectionId));

    $("#changeFeaturedImageBtn").addEventListener("click", () => $("#featuredImageFileInput").click());
    $("#featuredImageFileInput").addEventListener("change", async event => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;
      if (!file.type.startsWith("image/")) { toast("이미지 파일만 업로드할 수 있습니다.", "error"); return; }
      try {
        currentSection().featuredImage = await fileToDataUrl(file);
        $("#featuredImagePreview").src = currentSection().featuredImage;
        setDirty("대표 카드 이미지 변경");
        toast("대표 카드 이미지를 변경했습니다.", "success");
      } catch (error) { toast("이미지를 읽지 못했습니다.", "error"); }
    });

    $$('[data-content-source]').forEach(button => button.addEventListener("click", () => {
      setContentSourceMode(button.dataset.contentSource);
      setTimeout(() => (contentSourceMode === "url" ? $("#urlTitleInput") : $("#clipIdInput")).focus(), 0);
    }));
    ["urlTitleInput", "urlLinkInput"].forEach(id => $(`#${id}`).addEventListener("input", updateUrlContentPreview));
    $("#registerUrlThumbnailBtn").addEventListener("click", () => $("#urlThumbnailFileInput").click());
    $("#clearUrlThumbnailBtn").addEventListener("click", () => {
      urlThumbnailData = "";
      $("#urlThumbnailFileInput").value = "";
      renderUrlThumbnailChoice();
    });
    $("#deleteUrlThumbnailBtn").addEventListener("click", () => {
      urlThumbnailData = "";
      $("#urlThumbnailFileInput").value = "";
      renderUrlThumbnailChoice();
      toast("등록한 썸네일 이미지를 삭제했습니다.", "success");
    });
    $("#urlThumbnailFileInput").addEventListener("change", async event => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;
      if (!file.type.startsWith("image/")) { toast("이미지 파일만 등록할 수 있습니다.", "error"); return; }
      try {
        urlThumbnailData = await fileToDataUrl(file);
        renderUrlThumbnailChoice();
        toast("URL 링크 썸네일 이미지를 등록했습니다.", "success");
      } catch (error) { toast("이미지를 읽지 못했습니다.", "error"); }
    });
    $("#searchClipsBtn").addEventListener("click", searchClips);
    ["clipIdInput", "clipNameInput"].forEach(id => $(`#${id}`).addEventListener("keydown", event => { if (event.key === "Enter") searchClips(); }));
    $("#resetClipFiltersBtn").addEventListener("click", resetClipFilters);
    $("#addSelectedClipsBtn").addEventListener("click", addSelectedClips);
    $$('[data-sample-id]').forEach(button => button.addEventListener("click", () => {
      $("#clipIdInput").value = button.dataset.sampleId;
      $("#clipNameInput").value = "";
      ["clipTypeFilter", "clipTopicFilter", "clipMonthFilter", "clipMemberPolicyFilter"].forEach(id => { $(`#${id}`).value = "all"; });
      searchClips();
    }));
    $("#submitContentBtn").addEventListener("click", submitContent);
    $("#changeThumbBtn").addEventListener("click", () => $("#thumbFileInput").click());
    $("#thumbFileInput").addEventListener("change", async event => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file || !activeClip) return;
      if (!file.type.startsWith("image/")) { toast("이미지 파일만 업로드할 수 있습니다.", "error"); return; }
      try {
        activeClip.membershipThumbnail = await fileToDataUrl(file);
        $("#membershipThumbPreview").src = activeClip.membershipThumbnail;
        toast("멤버십용 썸네일을 변경했습니다.", "success");
      } catch (error) { toast("이미지를 읽지 못했습니다.", "error"); }
    });
    $("#resetThumbBtn").addEventListener("click", () => {
      if (!activeClip) return;
      activeClip.membershipThumbnail = activeClip.baseThumbnail;
      $("#membershipThumbPreview").src = activeClip.membershipThumbnail;
      toast("기본 썸네일로 되돌렸습니다.");
    });
    $("#applyToBaseBtn").addEventListener("click", applyMembershipThumbToBase);

    $("#addRecommendationsBtn").addEventListener("click", addSelectedRecommendations);
    $("#addSectionBtn").addEventListener("click", addSectionSetting);
    $("#saveSectionSettingsBtn").addEventListener("click", saveSectionSettings);

    $$('[data-close-drawer="content"]').forEach(button => button.addEventListener("click", () => closeDrawer("#contentDrawerBackdrop")));
    $$('[data-close-drawer="recommend"]').forEach(button => button.addEventListener("click", () => closeDrawer("#recommendDrawerBackdrop")));
    $$('[data-close-drawer="settings"]').forEach(button => button.addEventListener("click", () => closeDrawer("#sectionSettingsBackdrop")));
    $$(".drawer-backdrop").forEach(backdrop => backdrop.addEventListener("click", event => { if (event.target === backdrop) closeDrawer(`#${backdrop.id}`); }));

    $("#confirmCancel").addEventListener("click", () => closeConfirm(false));
    $("#confirmOk").addEventListener("click", () => closeConfirm(true));
    $("#confirmBackdrop").addEventListener("click", event => { if (event.target.id === "confirmBackdrop") closeConfirm(false); });
    $("#layoutPreviewClose").addEventListener("click", closeLayoutPreview);
    $$('[data-close-layout-preview]').forEach(button => button.addEventListener("click", closeLayoutPreview));
    $("#layoutPreviewBackdrop").addEventListener("click", event => { if (event.target.id === "layoutPreviewBackdrop") closeLayoutPreview(); });
    window.addEventListener("keydown", event => {
      if (event.key !== "Escape") return;
      if ($("#copyMonthBackdrop").classList.contains("open")) closeCopyMonthModal();
      if ($("#adImportBackdrop").classList.contains("open")) closeAdImport();
      if ($("#layoutPreviewBackdrop").classList.contains("open")) closeLayoutPreview();
      if ($("#historyDetailBackdrop").classList.contains("open")) closeHistoryDetail();
    });

    window.addEventListener("beforeunload", event => {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = "";
    });
    window.addEventListener("pagehide", () => releaseLocks());
    // 다른 접속에서 저장·편집 잠금이 바뀌면 화면 반영(프로토타입 시뮬레이션)
    // 광고센터 원본이 바뀌면(프로토타입: 콘솔 simulate) 공통 설정 적용 없이 연동 배너 목록·편집 화면에 자동 반영
    const refreshLinkedBanners = () => { if (currentAdminView === "main") renderPromotionManager(); };
    window.addEventListener("membership-adcenter-change", refreshLinkedBanners);
    window.addEventListener("storage", event => {
      if (AdCenter && event.key === AdCenter.STORAGE_KEY) { refreshLinkedBanners(); return; }
      if (event.key === STORAGE_KEY && event.newValue) refreshFromStorage();
      else if (event.key === EDIT_LOCK_KEY) { renderStatus(); if (currentAdminView === "content") renderSections(); }
    });
  }

  bindGlobalEvents();
  renderAll();
})();
