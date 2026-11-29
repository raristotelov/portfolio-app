import { useCallback, useEffect, useRef, useState, type DragEvent, type FocusEvent, type MouseEvent, type PointerEvent } from "react";
import {
	EDGE_FADE_SHARE,
	FOCUS_VISIBLE_SELECTOR,
	MOUSE_POINTER_TYPE,
	MOVE_RESUME_DELAY_MS,
	NO_MOUSE_BUTTONS_PRESSED,
	PRIMARY_MOUSE_BUTTON,
} from "@/constants/testimonials";
import {
	focusShiftPx,
	hasExceededDragThreshold,
	isHorizontalWheel,
	shiftAnimationTime,
	translateFromTime,
	wheelDeltaToPx,
} from "@/lib/marqueeMovement";

interface Gesture {
	pointerId: number;
	startX: number;
	lastX: number;
	isDragging: boolean;
}

export function useMarqueeMovement(durationMs: number) {
	const marqueeRef = useRef<HTMLDivElement>(null);
	const trackRef = useRef<HTMLDivElement>(null);
	const setRef = useRef<HTMLUListElement>(null);
	const gestureRef = useRef<Gesture | null>(null);
	const resumeTimerRef = useRef<number | null>(null);
	const shouldSuppressClickRef = useRef(false);
	const [isMoving, setIsMoving] = useState(false);
	const [isDragging, setIsDragging] = useState(false);

	const getAnimations = useCallback(() => {
		const track = trackRef.current;

		return track && typeof track.getAnimations === "function" ? track.getAnimations() : [];
	}, []);

	const moveBy = useCallback(
		(deltaPx: number) => {
			const animations = getAnimations();
			const setWidthPx = setRef.current?.offsetWidth ?? 0;

			animations.forEach((animation) => {
				if (typeof animation.currentTime === "number") {
					animation.currentTime = shiftAnimationTime(animation.currentTime, deltaPx, setWidthPx, durationMs);
				}
			});

			return animations.length > 0;
		},
		[durationMs, getAnimations],
	);

	const clearResumeTimer = useCallback(() => {
		if (resumeTimerRef.current !== null) {
			window.clearTimeout(resumeTimerRef.current);
			resumeTimerRef.current = null;
		}
	}, []);

	const startMoving = useCallback(() => {
		clearResumeTimer();
		setIsMoving(true);
	}, [clearResumeTimer]);

	const scheduleResume = useCallback(() => {
		clearResumeTimer();
		resumeTimerRef.current = window.setTimeout(() => {
			resumeTimerRef.current = null;
			setIsMoving(false);
		}, MOVE_RESUME_DELAY_MS);
	}, [clearResumeTimer]);

	const stopMoving = useCallback(() => {
		clearResumeTimer();
		setIsMoving(false);
	}, [clearResumeTimer]);

	useEffect(() => clearResumeTimer, [clearResumeTimer]);

	useEffect(() => {
		const marquee = marqueeRef.current;

		if (!marquee) {
			return;
		}

		function handleWheel(event: WheelEvent) {
			if (!isHorizontalWheel(event.deltaX, event.deltaY) || !moveBy(-wheelDeltaToPx(event.deltaX, event.deltaMode))) {
				return;
			}

			event.preventDefault();
			startMoving();
			scheduleResume();
		}

		marquee.addEventListener("wheel", handleWheel, { passive: false });

		return () => marquee.removeEventListener("wheel", handleWheel);
	}, [moveBy, startMoving, scheduleResume]);

	function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
		shouldSuppressClickRef.current = false;

		const isPrimaryButton = event.pointerType !== MOUSE_POINTER_TYPE || event.button === PRIMARY_MOUSE_BUTTON;

		if (!event.isPrimary || !isPrimaryButton || getAnimations().length === 0) {
			return;
		}

		gestureRef.current = { pointerId: event.pointerId, startX: event.clientX, lastX: event.clientX, isDragging: false };
	}

	function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
		const gesture = gestureRef.current;

		if (!gesture || gesture.pointerId !== event.pointerId) {
			return;
		}

		if (event.pointerType === MOUSE_POINTER_TYPE && event.buttons === NO_MOUSE_BUTTONS_PRESSED) {
			endGesture(event);

			return;
		}

		if (!gesture.isDragging) {
			if (!hasExceededDragThreshold(event.clientX - gesture.startX)) {
				return;
			}

			gesture.isDragging = true;
			shouldSuppressClickRef.current = true;
			event.currentTarget.setPointerCapture(event.pointerId);
			window.getSelection()?.removeAllRanges();
			setIsDragging(true);
			startMoving();
		}

		moveBy(event.clientX - gesture.lastX);
		gesture.lastX = event.clientX;
	}

	function endGesture(event: PointerEvent<HTMLDivElement>) {
		const gesture = gestureRef.current;

		if (!gesture || gesture.pointerId !== event.pointerId) {
			return;
		}

		gestureRef.current = null;

		if (gesture.isDragging) {
			setIsDragging(false);
			scheduleResume();
		}
	}

	function handlePointerCancel(event: PointerEvent<HTMLDivElement>) {
		shouldSuppressClickRef.current = false;
		endGesture(event);
	}

	function handleClickCapture(event: MouseEvent<HTMLDivElement>) {
		if (!shouldSuppressClickRef.current) {
			return;
		}

		shouldSuppressClickRef.current = false;
		event.preventDefault();
		event.stopPropagation();
	}

	function handleKeyDownCapture() {
		shouldSuppressClickRef.current = false;
	}

	function handleFocus(event: FocusEvent<HTMLDivElement>) {
		const target: EventTarget = event.target;
		const marquee = marqueeRef.current;
		const setWidthPx = setRef.current?.offsetWidth ?? 0;

		if (!(target instanceof Element) || !marquee || !target.matches(FOCUS_VISIBLE_SELECTOR)) {
			return;
		}

		const card = target.closest("li");
		const time = getAnimations()[0]?.currentTime;

		if (!card || typeof time !== "number") {
			return;
		}

		const marqueeRect = marquee.getBoundingClientRect();
		const cardRect = card.getBoundingClientRect();
		const fadePx = marqueeRect.width * EDGE_FADE_SHARE;
		const shiftPx = focusShiftPx(
			cardRect.left,
			cardRect.right,
			marqueeRect.left + fadePx,
			marqueeRect.right - fadePx,
			translateFromTime(time, durationMs, setWidthPx),
			setWidthPx,
		);

		if (shiftPx !== 0) {
			moveBy(shiftPx);
		}
	}

	function handleDragStart(event: DragEvent<HTMLDivElement>) {
		event.preventDefault();
	}

	return {
		marqueeRef,
		trackRef,
		setRef,
		isMoving,
		isDragging,
		stopMoving,
		handlers: {
			onPointerDown: handlePointerDown,
			onPointerMove: handlePointerMove,
			onPointerUp: endGesture,
			onPointerCancel: handlePointerCancel,
			onClickCapture: handleClickCapture,
			onKeyDownCapture: handleKeyDownCapture,
			onFocus: handleFocus,
			onDragStart: handleDragStart,
		},
	};
}
