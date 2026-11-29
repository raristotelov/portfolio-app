import { DRAG_THRESHOLD_PX, WHEEL_DELTA_MODE_LINE, WHEEL_LINE_HEIGHT_PX } from "@/constants/testimonials";

export function wrapTime(timeMs: number, durationMs: number) {
	if (durationMs <= 0) {
		return timeMs;
	}

	return ((timeMs % durationMs) + durationMs) % durationMs;
}

export function shiftAnimationTime(currentTimeMs: number, deltaPx: number, setWidthPx: number, durationMs: number) {
	if (setWidthPx <= 0 || durationMs <= 0) {
		return currentTimeMs;
	}

	return wrapTime(currentTimeMs - (deltaPx * durationMs) / setWidthPx, durationMs);
}

export function hasExceededDragThreshold(distancePx: number) {
	return Math.abs(distancePx) >= DRAG_THRESHOLD_PX;
}

export function isHorizontalWheel(deltaX: number, deltaY: number) {
	return deltaX !== 0 && Math.abs(deltaX) > Math.abs(deltaY);
}

export function wheelDeltaToPx(delta: number, deltaMode: number) {
	return deltaMode === WHEEL_DELTA_MODE_LINE ? delta * WHEEL_LINE_HEIGHT_PX : delta;
}

export function focusShiftPx(
	cardLeft: number,
	cardRight: number,
	visibleLeft: number,
	visibleRight: number,
	translatePx: number,
	setWidthPx: number,
) {
	if (setWidthPx <= 0) {
		return 0;
	}

	const widestLeft = visibleRight - (cardRight - cardLeft);
	const targetLeft = Math.max(visibleLeft, Math.min(cardLeft, widestLeft));
	const targetTranslate = Math.min(0, Math.max(-setWidthPx, translatePx + targetLeft - cardLeft));

	return targetTranslate - translatePx;
}

export function translateFromTime(timeMs: number, durationMs: number, setWidthPx: number) {
	return durationMs > 0 ? -(wrapTime(timeMs, durationMs) / durationMs) * setWidthPx : 0;
}
