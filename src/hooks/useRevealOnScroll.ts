import { useEffect, useRef, useState } from "react";
import { REDUCED_MOTION_QUERY, SCROLL_REVEAL_ROOT_MARGIN, SCROLL_REVEAL_THRESHOLD } from "@/constants/scrollReveal";

export type RevealStatus = "idle" | "hidden" | "revealed";

function prefersReducedMotion() {
	return typeof window.matchMedia === "function" && window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

export function useRevealOnScroll<T extends Element>() {
	const ref = useRef<T>(null);
	const [status, setStatus] = useState<RevealStatus>("idle");

	useEffect(() => {
		const element = ref.current;

		if (!element || typeof IntersectionObserver === "undefined" || prefersReducedMotion()) {
			return;
		}

		const observer = new IntersectionObserver(
			(entries) => {
				entries.forEach((entry) => {
					if (entry.isIntersecting) {
						setStatus("revealed");
						observer.disconnect();
					} else {
						setStatus((current) => (current === "revealed" ? current : "hidden"));
					}
				});
			},
			{ threshold: SCROLL_REVEAL_THRESHOLD, rootMargin: SCROLL_REVEAL_ROOT_MARGIN },
		);

		observer.observe(element);

		return () => observer.disconnect();
	}, []);

	return { ref, status };
}
