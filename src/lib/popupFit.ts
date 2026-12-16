import { PROJECT_POPUP_FIT_ATTEMPTS, PROJECT_POPUP_MEDIA_ASPECT_RATIO } from "@/constants/projects";
import { parsePixels } from "./cardHeight";

export interface PopupWidthLimits {
	maxWidth: number;
	minWidth: number;
}

export interface PopupStage {
	stage: HTMLElement;
	frame: HTMLElement;
}

export interface PopupFit {
	width: number;
	isCompact: boolean;
	offsetY: number;
}

function readStagePadding(stage: HTMLElement) {
	const { paddingTop, paddingBottom } = getComputedStyle(stage);

	return { top: parsePixels(paddingTop), bottom: parsePixels(paddingBottom) };
}

function readOffsetY(stage: HTMLElement) {
	const { top, bottom } = readStagePadding(stage);

	return (top - bottom) / 2;
}

function shrinkToFit({ stage, frame }: PopupStage, { maxWidth, minWidth }: PopupWidthLimits) {
	const { top, bottom } = readStagePadding(stage);
	const availableHeight = stage.clientHeight - top - bottom;
	let width = maxWidth;

	for (let attempt = 0; attempt < PROJECT_POPUP_FIT_ATTEMPTS; attempt += 1) {
		frame.style.width = `${width}px`;

		const overflow = frame.getBoundingClientRect().height - availableHeight;

		if (overflow <= 0) {
			return width;
		}

		if (width <= minWidth) {
			return null;
		}

		width = Math.max(minWidth, Math.floor(width - overflow * PROJECT_POPUP_MEDIA_ASPECT_RATIO));
	}

	return null;
}

export function fitPopup(normal: PopupStage, compact: PopupStage, limits: PopupWidthLimits): PopupFit {
	const normalWidth = shrinkToFit(normal, limits);

	if (normalWidth !== null) {
		return { width: normalWidth, isCompact: false, offsetY: readOffsetY(normal.stage) };
	}

	return {
		width: shrinkToFit(compact, limits) ?? limits.minWidth,
		isCompact: true,
		offsetY: readOffsetY(compact.stage),
	};
}
