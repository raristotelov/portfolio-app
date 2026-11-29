import { useEffect, type TransitionEvent } from "react";
import { REDUCED_MOTION_QUERY } from "@/constants/scrollReveal";
import { COLLAPSE_TRANSITION_FALLBACK_MS, COLLAPSE_TRANSITION_PROPERTY } from "@/constants/testimonials";

function prefersReducedMotion() {
	return typeof window.matchMedia === "function" && window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

export function useCollapseTransition(id: string, isCollapsing: boolean, onCollapseEnd: (id: string) => void) {
	useEffect(() => {
		if (!isCollapsing) {
			return;
		}

		const delay = prefersReducedMotion() ? 0 : COLLAPSE_TRANSITION_FALLBACK_MS;
		const timer = window.setTimeout(() => onCollapseEnd(id), delay);

		return () => window.clearTimeout(timer);
	}, [id, isCollapsing, onCollapseEnd]);

	function handleTransitionEnd(event: TransitionEvent<HTMLElement>) {
		if (event.target === event.currentTarget && event.propertyName === COLLAPSE_TRANSITION_PROPERTY) {
			onCollapseEnd(id);
		}
	}

	return { handleTransitionEnd };
}
