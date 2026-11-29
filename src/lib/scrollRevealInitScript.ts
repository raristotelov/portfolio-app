import { SCROLL_REVEAL_ATTRIBUTE, SCROLL_REVEAL_FAILSAFE_MS, SCROLL_REVEAL_READY_ATTRIBUTE } from "@/constants/scrollReveal";

export const scrollRevealInitScript = `
(function () {
	if (typeof window.IntersectionObserver !== "function") {
		return;
	}

	var root = document.documentElement;

	root.setAttribute(${JSON.stringify(SCROLL_REVEAL_ATTRIBUTE)}, "");

	window.setTimeout(function () {
		if (!root.hasAttribute(${JSON.stringify(SCROLL_REVEAL_READY_ATTRIBUTE)})) {
			root.removeAttribute(${JSON.stringify(SCROLL_REVEAL_ATTRIBUTE)});
		}
	}, ${SCROLL_REVEAL_FAILSAFE_MS});
})();
`;
