import { useEffect, useRef, useState } from "react";
import { REDUCED_MOTION_QUERY, SCROLL_REVEAL_ROOT_MARGIN, SCROLL_REVEAL_STAGGER_MS, SCROLL_REVEAL_THRESHOLD } from "@/constants/scrollReveal";

export type RevealStatus = "idle" | "hidden" | "revealed";

let revealsInCurrentFrame = 0;

function claimRevealOrder() {
	if (revealsInCurrentFrame === 0) {
		requestAnimationFrame(() => {
			revealsInCurrentFrame = 0;
		});
	}

	const order = revealsInCurrentFrame;

	revealsInCurrentFrame += 1;

	return order;
}

function prefersReducedMotion() {
	return typeof window.matchMedia === "function" && window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

export function useRevealOnScroll<T extends Element>() {
	const ref = useRef<T>(null);
	const [status, setStatus] = useState<RevealStatus>("idle");
	const [revealOrder, setRevealOrder] = useState(0);

	useEffect(() => {
		const element = ref.current;

		if (!element || typeof IntersectionObserver === "undefined" || prefersReducedMotion()) {
			return;
		}

		let hasBeenHidden = false;

		const observer = new IntersectionObserver(
			(entries) => {
				entries.forEach((entry) => {
					if (entry.isIntersecting) {
						observer.disconnect();

						if (hasBeenHidden) {
							setRevealOrder(claimRevealOrder());
							setStatus("revealed");
						}
					} else {
						hasBeenHidden = true;
						setStatus((current) => (current === "revealed" ? current : "hidden"));
					}
				});
			},
			{ threshold: SCROLL_REVEAL_THRESHOLD, rootMargin: SCROLL_REVEAL_ROOT_MARGIN },
		);

		observer.observe(element);

		return () => observer.disconnect();
	}, []);

	return { ref, status, revealDelayMs: revealOrder * SCROLL_REVEAL_STAGGER_MS };
}
