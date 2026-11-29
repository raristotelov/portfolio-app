"use client";

import { useCallback, useState, type FocusEvent, type MouseEvent, type PointerEvent } from "react";
import {
	MOUSE_POINTER_TYPE,
	MS_PER_SECOND,
	TESTIMONIAL_CARD_GAP_PX,
	TESTIMONIAL_CARD_WIDTH_PX,
	TESTIMONIALS_INTERACTIVE_SELECTOR,
	TESTIMONIALS_SECONDS_PER_CARD,
} from "@/constants/testimonials";
import { useMarqueeMovement } from "@/hooks/useMarqueeMovement";
import { useOutsideTap } from "@/hooks/useOutsideTap";
import { useUniformCardHeight } from "@/hooks/useUniformCardHeight";
import type { Testimonial } from "@/types/testimonial";
import TestimonialCard from "../TestimonialCard";
import styles from "./TestimonialsMarquee.module.scss";

interface TestimonialsMarqueeProps {
	testimonials: Testimonial[];
}

export default function TestimonialsMarquee({ testimonials }: TestimonialsMarqueeProps) {
	const [isTapPaused, setIsTapPaused] = useState(false);
	const [expandedIds, setExpandedIds] = useState<string[]>([]);
	const [collapsingIds, setCollapsingIds] = useState<string[]>([]);
	const scrollDurationSeconds = testimonials.length * TESTIMONIALS_SECONDS_PER_CARD;
	const scrollDuration = `${scrollDurationSeconds}s`;
	const { marqueeRef, trackRef, setRef, isMoving, isDragging, stopMoving, handlers } = useMarqueeMovement(scrollDurationSeconds * MS_PER_SECOND);
	useUniformCardHeight(marqueeRef);

	const isPaused = isTapPaused || expandedIds.length > 0 || isMoving;
	const oneSetWidth = `${testimonials.length * (TESTIMONIAL_CARD_WIDTH_PX + TESTIMONIAL_CARD_GAP_PX)}px`;

	const finishCollapse = useCallback((id: string) => {
		setCollapsingIds((current) => current.filter((collapsingId) => collapsingId !== id));
	}, []);

	function collapse(ids: string[]) {
		if (ids.length === 0) {
			return;
		}

		setExpandedIds((current) => current.filter((expandedId) => !ids.includes(expandedId)));
		setCollapsingIds((current) => [...current.filter((collapsingId) => !ids.includes(collapsingId)), ...ids]);
	}

	useOutsideTap(marqueeRef, expandedIds.length > 0, () => collapse(expandedIds));

	function toggleExpanded(id: string) {
		if (expandedIds.includes(id)) {
			collapse([id]);

			return;
		}

		collapse(expandedIds);
		setExpandedIds((current) => [...current, id]);
		finishCollapse(id);
	}

	function handleStripClick(event: MouseEvent<HTMLDivElement>) {
		if (event.target instanceof Element && event.target.closest(TESTIMONIALS_INTERACTIVE_SELECTOR)) {
			return;
		}

		if (isPaused) {
			resume();
		} else {
			setIsTapPaused(true);
		}
	}

	function resume() {
		stopMoving();
		setIsTapPaused(false);
		collapse(expandedIds);
	}

	function collapseExpanded() {
		if (!isTapPaused) {
			collapse(expandedIds);
		}
	}

	function handleCardPointerLeave(event: PointerEvent<HTMLLIElement>, id: string) {
		if (event.pointerType === MOUSE_POINTER_TYPE && expandedIds.includes(id)) {
			collapse([id]);
		}
	}

	function handleBlur(event: FocusEvent<HTMLDivElement>) {
		if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
			collapseExpanded();
		}
	}

	return (
		<div
			ref={marqueeRef}
			className={styles.marquee}
			style={{ maxWidth: oneSetWidth }}
			data-paused={isPaused}
			data-dragging={isDragging}
			onClick={handleStripClick}
			onBlur={handleBlur}
			{...handlers}
		>
			<div ref={trackRef} className={styles.track} style={{ animationDuration: scrollDuration }}>
				<ul ref={setRef} className={styles.set}>
					{testimonials.map((testimonial) => (
						<li
							key={testimonial.linkedin}
							className={styles.item}
							onPointerLeave={(event) => handleCardPointerLeave(event, testimonial.linkedin)}
						>
							<TestimonialCard
								testimonial={testimonial}
								isExpanded={expandedIds.includes(testimonial.linkedin)}
								isCollapsing={collapsingIds.includes(testimonial.linkedin)}
								onToggleExpanded={toggleExpanded}
								onCollapseEnd={finishCollapse}
							/>
						</li>
					))}
				</ul>

				<ul className={`${styles.set} ${styles.setCopy}`} aria-hidden="true">
					{testimonials.map((testimonial) => (
						<li
							key={testimonial.linkedin}
							className={styles.item}
							onPointerLeave={(event) => handleCardPointerLeave(event, testimonial.linkedin)}
						>
							<TestimonialCard
								testimonial={testimonial}
								isExpanded={expandedIds.includes(testimonial.linkedin)}
								isCollapsing={collapsingIds.includes(testimonial.linkedin)}
								onToggleExpanded={toggleExpanded}
								onCollapseEnd={finishCollapse}
								isDecorative
							/>
						</li>
					))}
				</ul>
			</div>
		</div>
	);
}
