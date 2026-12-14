(function (global) {
  "use strict";

  const STORAGE_KEY = "kidkids_membership_curation_v2";
  const LEGACY_STORAGE_KEY = "kidkids_membership_curation_v1";
  const cardLimit = 8;
  const previewLimit = 3; // 비회원이 상세까지 볼 수 있는 맛보기 카드 최대 개수
  const defaultFaqs = [
    { q: "멤버십전용관은 누가 이용할 수 있나요?", a: "멤버십전용관은 유료회원만 이용할 수 있는 전용 콘텐츠 공간입니다. 로그인 후 회원 등급에 따라 콘텐츠 접근이 결정됩니다." },
    { q: "유료회원이 되면 모든 콘텐츠를 이용할 수 있나요?", a: "네, 유료회원으로 전환하시면 멤버십 전용 콘텐츠를 모두 이용하실 수 있습니다." },
    { q: "일반회원도 콘텐츠를 볼 수 있나요?", a: "일반회원도 무료 콘텐츠는 체험할 수 있으며, 포인트 사용이나 멤버십 구매를 통해 더 다양한 전용 콘텐츠를 이용할 수 있습니다." },
    { q: "로그인했는데 이용이 안 되는 경우는 무엇인가요?", a: "로그인은 되었지만 회원 등급이 일반회원인 경우 전용 콘텐츠 이용이 제한됩니다. 멤버십 가입 여부와 유효기간을 확인해 주세요." },
    { q: "멤버십 콘텐츠는 계속 추가되나요?", a: "네, 멤버십 전용 콘텐츠는 매달 새로운 테마에 맞춰 새롭게 편성됩니다. 수업자료·프로그램·AI 콘텐츠 등 다양한 콘텐츠를 매달 새로운 구성으로 만나보실 수 있습니다." }
  ];

  function normalize(settings) {
    return {
      // The old automatic mode could retain a dormant manual list.
      items: settings?.mode !== "latest" && Array.isArray(settings?.items) ? settings.items.slice(0, cardLimit) : [],
      replacements: Array.isArray(settings?.replacements) ? settings.replacements : [],
      // 맛보기(비회원 상세 열람) 클립 ID 목록. 기본값은 모두 잠금
      previews: [...new Set((Array.isArray(settings?.previews) ? settings.previews : []).map(String))],
      faqs: (Array.isArray(settings?.faqs) ? settings.faqs : defaultFaqs).map(faq => ({
        q: String(faq?.q ?? ""),
        a: String(faq?.a ?? ""),
        visible: faq?.visible !== false
      }))
    };
  }

  const isPreview = (settings, item) => Boolean(item?.id) && settings.previews.includes(String(item.id));

  function isMemberClip(item) {
    const policy = item?.memberPolicyLabel || item?.memberPolicy;
    return Boolean(item?.id && item.source !== "url" &&
      (item.access === "유료" || policy === "정회원" || policy === "멀티회원"));
  }

  function latestCards(state, common) {
    const hiddenSections = new Set((common?.sections || []).filter(section => section.visible === false).map(section => section.id));
    const seen = new Set();
    const cards = [];
    // 현재 운영 중인 월의 발행본만 기준으로 사용. 발행 후 임시저장·불러오기한 편성은 다시 발행하기 전까지 반영하지 않음
    const monthKeys = Object.keys(state?.months || {}).sort().reverse();
    const liveKey = state?.months?.[state.liveMonthKey]?.published?.sections
      ? state.liveMonthKey
      : monthKeys.find(key => state.months[key].published?.sections || state.months[key].status === "published");
    for (const key of liveKey ? [liveKey] : []) {
      const month = state.months[key];
      const publishedSections = month.published?.sections || month.sections;
      if (!publishedSections) continue;
      const items = publishedSections
        .filter(section => section.visible !== false && !hiddenSections.has(section.id))
        .flatMap(section => section.id === "solution" && Array.isArray(section.themeGroups)
          ? section.themeGroups.filter(theme => theme.visible !== false).flatMap(theme => theme.items || [])
          : section.items || [])
        .filter(item => isMemberClip(item) && item.visible !== false)
        .sort((first, second) => Number(Boolean(second.isNew)) - Number(Boolean(first.isNew)));
      for (const item of items) {
        const id = String(item.id);
        if (seen.has(id)) continue;
        seen.add(id);
        cards.push(item);
        // Keep enough candidates to refill positions after edited cards are skipped.
        if (cards.length === cardLimit * 2) return cards;
      }
    }
    return cards;
  }

  function composeCards(settings, latest) {
    const rows = settings.items.map((item, index) => ({ item, kind: "pinned", index }));
    const remaining = cardLimit - rows.length;
    const replacements = settings.replacements
      .map((entry, index) => ({ ...entry, index }))
      .sort((first, second) => first.slot - second.slot)
      .slice(0, remaining);
    const skipped = new Set(rows.map(row => String(row.item.id)));
    for (const entry of replacements) {
      skipped.add(String(entry.item.id));
      skipped.add(String(entry.sourceId));
    }
    const automatic = latest.filter(item => !skipped.has(String(item.id)));
    let nextAuto = 0;
    let nextReplacement = 0;
    for (let slot = 0; slot < remaining; slot++) {
      const entry = replacements[nextReplacement];
      if (entry && (entry.slot <= slot || remaining - slot <= replacements.length - nextReplacement)) {
        rows.push({ item: entry.item, kind: "replacement", index: entry.index });
        nextReplacement++;
      } else if (nextAuto < automatic.length) {
        rows.push({ item: automatic[nextAuto++], kind: "automatic", slot });
      }
    }
    return rows;
  }

  function readApplied(defaultState) {
    try {
      const saved = global.localStorage.getItem(STORAGE_KEY) || global.localStorage.getItem(LEGACY_STORAGE_KEY);
      const state = saved ? JSON.parse(saved) : defaultState;
      const common = state?.appliedCommonSettings;
      return { settings: normalize(common?.guest), latest: latestCards(state, common) };
    } catch (error) {
      return { settings: normalize(), latest: [] };
    }
  }

  function readFront() {
    if (new URLSearchParams(global.location.search).get("guestPreview") === "1") {
      try {
        const preview = global.opener?.getMembershipGuestPreview?.();
        if (preview) return preview;
      } catch (error) { /* 다른 출처에서 열린 경우 적용된 설정 사용 */ }
    }
    return readApplied();
  }

  function imageUrl(value) {
    if (!value || typeof value !== "string") return "";
    if (/^data:image\/(?:png|jpe?g|gif|webp|avif);base64,[a-z0-9+/=]+$/i.test(value)) return value;
    try {
      const url = new URL(value, global.document.baseURI);
      if (url.protocol === "https:" || url.protocol === "http:") return url.href;
      if (url.protocol === "file:" && global.location.protocol === "file:" && !/^[a-z][\w+.-]*:|^[\\/]/i.test(value)) return url.href;
    } catch (error) { /* 유효한 썸네일 주소가 없으면 기본 배경 사용 */ }
    return "";
  }

  global.MembershipGuestSettings = { normalize, isMemberClip, isPreview, composeCards, readApplied, readFront, imageUrl, cardLimit, previewLimit };
})(window);
