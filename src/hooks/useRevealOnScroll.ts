import { useEffect, useRef, useState } from "react";
import {
	REDUCED_MOTION_QUERY,
	SCROLL_REVEAL_MAX_STAGGER_STEPS,
	SCROLL_REVEAL_READY_ATTRIBUTE,
	SCROLL_REVEAL_ROOT_MARGIN,
	SCROLL_REVEAL_STAGGER_MS,
	SCROLL_REVEAL_THRESHOLD,
} from "@/constants/scrollReveal";

export type RevealStatus = "idle" | "hidden" | "revealed";

type RevealListener = (isIntersecting: boolean, order: number) => void;

interface Registration {
	listener: RevealListener;
	hasReported: boolean;
}

const registrations = new Map<Element, Registration>();

let sharedObserver: IntersectionObserver | null = null;

function compareDocumentOrder(a: Element, b: Element) {
	if (a === b) {
		return 0;
	}

	return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
}

function isPartlyInViewport({ top, bottom }: DOMRectReadOnly) {
	return top < window.innerHeight && bottom > 0;
}

function handleEntries(entries: IntersectionObserverEntry[]) {
	const latestEntries = new Map<Element, IntersectionObserverEntry>();

	entries.forEach((entry) => latestEntries.set(entry.target, entry));

	const batch = Array.from(latestEntries.values())
		.filter((entry) => registrations.has(entry.target))
		.map((entry) => {
			const registration = registrations.get(entry.target);
			const isFirstReport = registration ? !registration.hasReported : false;

			if (registration) {
				registration.hasReported = true;
			}

			return { entry, shouldReveal: entry.isIntersecting || (isFirstReport && isPartlyInViewport(entry.boundingClientRect)) };
		});

	batch.filter(({ shouldReveal }) => !shouldReveal).forEach(({ entry }) => registrations.get(entry.target)?.listener(false, 0));

	batch
		.filter(({ shouldReveal }) => shouldReveal)
		.map(({ entry }) => entry)
		.sort((a, b) => compareDocumentOrder(a.target, b.target))
		.forEach((entry, order) => {
			const registration = registrations.get(entry.target);

			registrations.delete(entry.target);
			sharedObserver?.unobserve(entry.target);
			registration?.listener(true, order);
		});

	releaseObserverIfUnused();
}

function getSharedObserver() {
	if (!sharedObserver) {
		sharedObserver = new IntersectionObserver(handleEntries, {
			threshold: SCROLL_REVEAL_THRESHOLD,
			rootMargin: SCROLL_REVEAL_ROOT_MARGIN,
		});
	}

	return sharedObserver;
}

function releaseObserverIfUnused() {
	if (registrations.size === 0 && sharedObserver) {
		sharedObserver.disconnect();
		sharedObserver = null;
	}
}

function register(element: Element, listener: RevealListener) {
	registrations.set(element, { listener, hasReported: false });
	getSharedObserver().observe(element);
}

function unregister(element: Element) {
	if (!registrations.delete(element)) {
		return;
	}

	sharedObserver?.unobserve(element);
	releaseObserverIfUnused();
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

		document.documentElement.setAttribute(SCROLL_REVEAL_READY_ATTRIBUTE, "");

		if (!element || typeof IntersectionObserver === "undefined" || prefersReducedMotion()) {
			return;
		}

		register(element, (isIntersecting, order) => {
			if (isIntersecting) {
				setRevealOrder(order);
				setStatus("revealed");
			} else {
				setStatus("hidden");
			}
		});

		return () => unregister(element);
	}, []);

	return { ref, status, revealDelayMs: Math.min(revealOrder, SCROLL_REVEAL_MAX_STAGGER_STEPS) * SCROLL_REVEAL_STAGGER_MS };
}
