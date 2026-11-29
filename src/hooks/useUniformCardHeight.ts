import { useLayoutEffect, type RefObject } from "react";
import {
	ABSOLUTE_POSITION,
	TESTIMONIAL_AUTHOR_HEIGHT_PROPERTY,
	TESTIMONIAL_AUTHOR_SELECTOR,
	TESTIMONIAL_CARD_HEIGHT_PROPERTY,
	TESTIMONIAL_CARD_OPEN_ATTRIBUTE,
	TESTIMONIAL_CARD_OPEN_SELECTOR,
	TESTIMONIAL_CARD_SELECTOR,
} from "@/constants/testimonials";
import { getTallestHeight, parsePixels } from "@/lib/cardHeight";

function measureNaturalHeight(card: HTMLElement) {
	const style = window.getComputedStyle(card);
	const flowChildren = Array.from(card.children).filter((child) => window.getComputedStyle(child).position !== ABSOLUTE_POSITION);
	const content = flowChildren.reduce((sum, child) => sum + child.getBoundingClientRect().height, 0);
	const gaps = Math.max(flowChildren.length - 1, 0) * parsePixels(style.rowGap);
	const chrome =
		parsePixels(style.paddingTop) + parsePixels(style.paddingBottom) + parsePixels(style.borderTopWidth) + parsePixels(style.borderBottomWidth);

	return content + gaps + chrome;
}

function measureAuthorNaturalHeight(author: HTMLElement) {
	const style = window.getComputedStyle(author);
	const content = getTallestHeight(Array.from(author.children).map((child) => child.getBoundingClientRect().height));
	const chrome =
		parsePixels(style.paddingTop) + parsePixels(style.paddingBottom) + parsePixels(style.borderTopWidth) + parsePixels(style.borderBottomWidth);

	return content + chrome;
}

export function useUniformCardHeight(containerRef: RefObject<HTMLElement | null>) {
	useLayoutEffect(() => {
		const container = containerRef.current;
		const firstSet = container?.querySelector("ul");

		if (!container || !firstSet) {
			return;
		}

		const cards = Array.from(firstSet.querySelectorAll<HTMLElement>(TESTIMONIAL_CARD_SELECTOR));
		const authors = cards.flatMap((card) => {
			const author = card.querySelector<HTMLElement>(TESTIMONIAL_AUTHOR_SELECTOR);

			return author ? [author] : [];
		});

		const measure = () => {
			if (container.querySelector(TESTIMONIAL_CARD_OPEN_SELECTOR)) {
				return;
			}

			const tallestAuthor = getTallestHeight(authors.map(measureAuthorNaturalHeight));

			container.style.setProperty(TESTIMONIAL_AUTHOR_HEIGHT_PROPERTY, `${tallestAuthor}px`);

			const tallest = getTallestHeight(cards.map(measureNaturalHeight));

			container.style.setProperty(TESTIMONIAL_CARD_HEIGHT_PROPERTY, `${tallest}px`);
		};

		measure();
		document.fonts?.ready.then(measure);

		const openStateObserver = new MutationObserver(measure);

		openStateObserver.observe(container, { attributes: true, attributeFilter: [TESTIMONIAL_CARD_OPEN_ATTRIBUTE], subtree: true });

		const resizeObserver = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);

		cards.forEach((card) => {
			resizeObserver?.observe(card);
			Array.from(card.children).forEach((child) => resizeObserver?.observe(child));
		});

		return () => {
			openStateObserver.disconnect();
			resizeObserver?.disconnect();
		};
	}, [containerRef]);
}
