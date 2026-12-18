/*
 * 하단 프로모션(디자인형) 배경 스타일 정의 — 관리자·전체 미리보기·Front가 같은 값을 쓰도록 이 파일 하나로 관리합니다.
 *
 * - 배경: linear-gradient(90deg, 시작 컬러 0%, 종료 컬러 100%)
 * - 카드형 썸네일(비율 5:3, 모서리 12px) 위에 배지·CTA 문구를 올려 표시 (membership-promo-card.css)
 * - 문구는 모든 스타일에서 흰색 계열 (밝은 배경용 어두운 글자색 분기 없음)
 * - 신규 등록 기본 스타일: 주황(orange)
 *
 * 저장 데이터에는 스타일의 id(colorPreset)만 저장합니다. 컬러 HEX는 저장하지 않으므로
 * 이 파일의 값이 바뀌면 같은 id를 쓰는 기존 배너에도 새 컬러가 적용됩니다.
 * 이 목록에 없는 id(이전 버전의 brown·yellow·white·black 등)는 저장값을 지우거나 바꾸지 않고,
 * 화면에 그릴 때만 기본 스타일(주황)로 대체해서 보여줍니다.
 */
(function (global) {
  "use strict";

  const DEFAULT_ID = "orange";

  // 순서 = 관리자 선택 영역(4열)의 표시 순서
  const definitions = [
    ["deepgreen", "딥그린", "#193A30", "#285546"],
    ["orange", "주황", "#7A3009", "#A74706"],
    ["gold", "골드", "#514407", "#7B670C"],
    ["red", "빨강", "#64141E", "#982431"],
    ["pink", "분홍", "#5E1946", "#8D3169"],
    ["purple", "보라", "#3D2269", "#6243A1"],
    ["navy", "남색", "#172B77", "#2C4EB5"],
    ["blue", "파랑", "#0C3F65", "#17688F"],
    ["teal", "청록", "#0B4548", "#16716C"],
    ["green", "초록", "#10452A", "#217044"],
    ["charcoal", "차콜", "#303640", "#505B6B"]
  ];

  const gradientOf = (from, to) => `linear-gradient(90deg, ${from} 0%, ${to} 100%)`;

  const presets = Object.freeze(definitions.map(([id, label, from, to]) =>
    Object.freeze({ id, label, from, to, gradient: gradientOf(from, to) })));

  // 이전 버전에서 쓰던 스타일 이름(안내 문구용). 현재 목록에는 없습니다.
  const legacyLabels = Object.freeze({ brown: "브라운", yellow: "노랑", white: "흰색", black: "검정" });

  const defaultPreset = presets.find(preset => preset.id === DEFAULT_ID);

  /**
   * 저장된 id → 화면에 쓸 스타일.
   * known=false이면 현재 목록에 없는 값이라 기본 스타일로 대체한 것입니다. (저장 데이터는 그대로 둡니다)
   */
  function resolve(id) {
    const found = presets.find(preset => preset.id === id);
    return { preset: found || defaultPreset, known: Boolean(found), savedId: id || "" };
  }

  global.MembershipPromoStyles = Object.freeze({
    presets,
    defaultId: DEFAULT_ID,
    defaultPreset,
    legacyLabels,
    resolve,
    gradientOf
  });
})(window);
