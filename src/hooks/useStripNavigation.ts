import { useCallback, useEffect, useState, type RefObject } from "react";
import { PROJECT_SCROLL_EDGE_TOLERANCE_PX, PROJECT_SCROLL_SETTLE_FRAMES, PROJECT_SCROLL_SETTLED_TOLERANCE_PX } from "@/constants/projects";

interface StripEdges {
	canScroll: boolean;
	isAtStart: boolean;
	isAtEnd: boolean;
	firstVisibleIndex: number;
	lastVisibleIndex: number;
}

const INITIAL_EDGES: StripEdges = { canScroll: false, isAtStart: true, isAtEnd: true, firstVisibleIndex: 0, lastVisibleIndex: Infinity };

function measureVisibleRange(track: HTMLElement) {
	const trackStyle = getComputedStyle(track);
	const trackRect = track.getBoundingClientRect();
	const contentLeft = trackRect.left + (parseFloat(trackStyle.paddingLeft) || 0);
	const contentRight = trackRect.right - (parseFloat(trackStyle.paddingRight) || 0);
	const items = Array.from(track.children);
	const isInView = (item: Element) => {
		const { left, right } = item.getBoundingClientRect();

		return left < contentRight && right > contentLeft;
	};

	const firstVisibleIndex = items.findIndex(isInView);

	if (firstVisibleIndex === -1) {
		return { firstVisibleIndex: INITIAL_EDGES.firstVisibleIndex, lastVisibleIndex: INITIAL_EDGES.lastVisibleIndex };
	}

	return { firstVisibleIndex, lastVisibleIndex: items.findLastIndex(isInView) };
}

function waitForScrollToSettle(track: HTMLElement, targetScrollLeft: number) {
	return new Promise<void>((resolve) => {
		let previousScrollLeft = track.scrollLeft;
		let stillFrames = 0;

		const check = () => {
			const scrollLeft = track.scrollLeft;

			stillFrames = scrollLeft === previousScrollLeft ? stillFrames + 1 : 0;
			previousScrollLeft = scrollLeft;

			if (Math.abs(scrollLeft - targetScrollLeft) <= PROJECT_SCROLL_SETTLED_TOLERANCE_PX || stillFrames >= PROJECT_SCROLL_SETTLE_FRAMES) {
				resolve();

				return;
			}

			requestAnimationFrame(check);
		};

		requestAnimationFrame(check);
	});
}

function areEdgesEqual(a: StripEdges, b: StripEdges) {
	return (
		a.canScroll === b.canScroll &&
		a.isAtStart === b.isAtStart &&
		a.isAtEnd === b.isAtEnd &&
		a.firstVisibleIndex === b.firstVisibleIndex &&
		a.lastVisibleIndex === b.lastVisibleIndex
	);
}

function measureItemStep(track: HTMLElement) {
	const firstItem = track.firstElementChild;

	if (!firstItem) {
		return 0;
	}

	const gap = parseFloat(getComputedStyle(track).columnGap) || 0;

	return firstItem.getBoundingClientRect().width + gap;
}

function measureItemsPerView(track: HTMLElement, itemStep: number) {
	const trackStyle = getComputedStyle(track);
	const gap = parseFloat(trackStyle.columnGap) || 0;
	const paddingInline = (parseFloat(trackStyle.paddingLeft) || 0) + (parseFloat(trackStyle.paddingRight) || 0);
	const visibleWidth = track.clientWidth - paddingInline;

	return Math.max(1, Math.floor((visibleWidth + gap + PROJECT_SCROLL_EDGE_TOLERANCE_PX) / itemStep));
}

function getPageStarts(itemCount: number, itemsPerView: number) {
	const lastStart = Math.max(0, itemCount - itemsPerView);
	const pageStarts: number[] = [];

	for (let start = 0; start < lastStart; start += itemsPerView) {
		pageStarts.push(start);
	}

	pageStarts.push(lastStart);

	return pageStarts;
}

export function useStripNavigation(trackRef: RefObject<HTMLElement | null>) {
	const [edges, setEdges] = useState<StripEdges>(INITIAL_EDGES);

	const syncEdges = useCallback(() => {
		const track = trackRef.current;

		if (!track) {
			return;
		}

		const maxScroll = track.scrollWidth - track.clientWidth;
		const nextEdges: StripEdges = {
			canScroll: maxScroll > PROJECT_SCROLL_EDGE_TOLERANCE_PX,
			isAtStart: track.scrollLeft <= PROJECT_SCROLL_EDGE_TOLERANCE_PX,
			isAtEnd: track.scrollLeft >= maxScroll - PROJECT_SCROLL_EDGE_TOLERANCE_PX,
			...measureVisibleRange(track),
		};

		setEdges((previousEdges) => (areEdgesEqual(previousEdges, nextEdges) ? previousEdges : nextEdges));
	}, [trackRef]);

	useEffect(() => {
		const track = trackRef.current;

		if (!track) {
			return;
		}

		syncEdges();
		track.addEventListener("scroll", syncEdges, { passive: true });
		const resizeObserver = new ResizeObserver(syncEdges);
		resizeObserver.observe(track);

		return () => {
			track.removeEventListener("scroll", syncEdges);
			resizeObserver.disconnect();
		};
	}, [trackRef, syncEdges]);

	function scrollByPage(direction: -1 | 1) {
		const track = trackRef.current;

		if (!track) {
			return;
		}

		const itemStep = measureItemStep(track);

		if (itemStep === 0) {
			return;
		}

		const pageStarts = getPageStarts(track.childElementCount, measureItemsPerView(track, itemStep));
		const currentStart = Math.round(track.scrollLeft / itemStep);
		const targetStart = direction === 1 ? pageStarts.find((start) => start > currentStart) : pageStarts.findLast((start) => start < currentStart);

		if (targetStart === undefined) {
			return;
		}

		track.scrollTo({ left: targetStart * itemStep });
	}

	function revealItem(index: number) {
		const track = trackRef.current;

		if (!track) {
			return Promise.resolve();
		}

		const { firstVisibleIndex, lastVisibleIndex } = measureVisibleRange(track);
		const itemStep = measureItemStep(track);

		if ((index >= firstVisibleIndex && index <= lastVisibleIndex) || itemStep === 0) {
			return Promise.resolve();
		}

		const pageStarts = getPageStarts(track.childElementCount, measureItemsPerView(track, itemStep));
		const targetStart = pageStarts.findLast((start) => start <= index) ?? 0;
		const maxScroll = track.scrollWidth - track.clientWidth;
		const targetScrollLeft = Math.min(Math.max(targetStart * itemStep, 0), maxScroll);

		track.scrollTo({ left: targetScrollLeft });

		return waitForScrollToSettle(track, targetScrollLeft);
	}

	function readVisibleRange() {
		const track = trackRef.current;

		return track
			? measureVisibleRange(track)
			: { firstVisibleIndex: INITIAL_EDGES.firstVisibleIndex, lastVisibleIndex: INITIAL_EDGES.lastVisibleIndex };
	}

	return { ...edges, scrollByPage, revealItem, readVisibleRange };
}
