(function () {
  "use strict";

  const selector = "#dc-root #sec-theme .mk2-gallery";
  const minimumCards = 5;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canHover = window.matchMedia("(hover: hover)");
  let gallery;
  let control;
  let cards = [];
  let manuallyPaused = false;
  let resumeAfter = 0;

  function pauseForInteraction() {
    resumeAfter = Date.now() + 7000;
  }

  function syncControl() {
    if (!control) return;
    control.hidden = cards.length < minimumCards || reducedMotion.matches;
    control.textContent = manuallyPaused ? "자동 넘김 재생" : "자동 넘김 정지";
  }

  function syncGallery() {
    const nextGallery = document.querySelector(selector);
    if (nextGallery !== gallery) {
      gallery = nextGallery;
      control?.remove();
      control = null;
      if (gallery) {
        gallery.tabIndex = 0;
        gallery.setAttribute("role", "region");
        gallery.setAttribute("aria-label", "명화 콘텐츠 카드 목록");
        ["pointerdown", "pointerup", "wheel", "keydown"].forEach(event => {
          gallery.addEventListener(event, pauseForInteraction, { passive: true });
        });
        control = document.createElement("button");
        control.type = "button";
        control.className = "mk-art-autoplay";
        control.addEventListener("click", () => {
          manuallyPaused = !manuallyPaused;
          if (manuallyPaused) gallery.scrollTo({ left: gallery.scrollLeft, behavior: "instant" });
          syncControl();
        });
        gallery.previousElementSibling?.append(control);
      }
    }
    cards = gallery ? [...gallery.children].filter(card => card.matches(".mk2-gcell:not([hidden])")) : [];
    gallery?.classList.toggle("mk-art-gallery-five", cards.length === minimumCards && !reducedMotion.matches);
    syncControl();
  }

  function advance() {
    if (!gallery || cards.length < minimumCards || reducedMotion.matches || document.hidden || manuallyPaused) return;
    if (Date.now() < resumeAfter || gallery.contains(document.activeElement)) return;
    if (canHover.matches && gallery.matches(":hover")) return;

    const bounds = gallery.getBoundingClientRect();
    const visibleHeight = Math.min(bounds.bottom, window.innerHeight) - Math.max(bounds.top, 0);
    if (visibleHeight < Math.min(bounds.height / 2, 120) || bounds.height === 0) return;

    const max = gallery.scrollWidth - gallery.clientWidth;
    if (max <= 2) return;
    const current = gallery.scrollLeft;
    const nextCard = cards.find(card => card.getBoundingClientRect().left > bounds.left + 2);
    const next = nextCard ? current + nextCard.getBoundingClientRect().left - bounds.left : max;
    gallery.scrollTo({ left: current >= max - 2 ? 0 : Math.min(next, max), behavior: "smooth" });
  }

  syncGallery();
  reducedMotion.addEventListener("change", syncGallery);
  new MutationObserver(records => {
    if (records.some(record => record.target === gallery || record.target.parentElement === gallery ||
      [...record.addedNodes, ...record.removedNodes].some(node =>
        node.nodeType === 1 && (node.matches(selector) || node.querySelector(selector) || (gallery && node.contains(gallery)))
      ))) syncGallery();
  }).observe(document.body, { childList: true, subtree: true, attributeFilter: ["hidden"] });
  window.setInterval(advance, 3500);
})();
