import { DRAG_THRESHOLD_PX, WHEEL_DELTA_MODE_LINE, WHEEL_LINE_HEIGHT_PX } from "@/constants/testimonials";
import {
	focusShiftPx,
	hasExceededDragThreshold,
	isHorizontalWheel,
	shiftAnimationTime,
	translateFromTime,
	wheelDeltaToPx,
	wrapTime,
} from "./marqueeMovement";

const DURATION_MS = 10000;
const SET_WIDTH_PX = 1000;
const PIXEL_DELTA_MODE = 0;

describe("wrapTime", () => {
	it("keeps a time inside the duration unchanged", () => {
		expect(wrapTime(2500, DURATION_MS)).toBe(2500);
	});

	it("wraps a time past the duration back to the start", () => {
		expect(wrapTime(DURATION_MS + 500, DURATION_MS)).toBe(500);
	});

	it("wraps a negative time to the end of the duration", () => {
		expect(wrapTime(-500, DURATION_MS)).toBe(DURATION_MS - 500);
	});

	it("maps the duration itself to zero", () => {
		expect(wrapTime(DURATION_MS, DURATION_MS)).toBe(0);
	});

	it("returns the time unchanged for a non-positive duration", () => {
		expect(wrapTime(500, 0)).toBe(500);
	});
});

describe("shiftAnimationTime", () => {
	it("moves the animation back when the strip is dragged to the right", () => {
		expect(shiftAnimationTime(5000, 100, SET_WIDTH_PX, DURATION_MS)).toBe(4000);
	});

	it("moves the animation forward when the strip is dragged to the left", () => {
		expect(shiftAnimationTime(5000, -100, SET_WIDTH_PX, DURATION_MS)).toBe(6000);
	});

	it("wraps backwards past the start of the loop", () => {
		expect(shiftAnimationTime(500, 100, SET_WIDTH_PX, DURATION_MS)).toBe(DURATION_MS - 500);
	});

	it("wraps forwards past the end of the loop", () => {
		expect(shiftAnimationTime(DURATION_MS - 500, -100, SET_WIDTH_PX, DURATION_MS)).toBe(500);
	});

	it("lands on the same frame when dragged by exactly one set width", () => {
		expect(shiftAnimationTime(3000, SET_WIDTH_PX, SET_WIDTH_PX, DURATION_MS)).toBe(3000);
	});

	it("leaves the time alone when the set has no measured width", () => {
		expect(shiftAnimationTime(5000, 100, 0, DURATION_MS)).toBe(5000);
	});
});

describe("hasExceededDragThreshold", () => {
	it("is false for a movement below the threshold", () => {
		expect(hasExceededDragThreshold(DRAG_THRESHOLD_PX - 1)).toBe(false);
	});

	it("is true at the threshold", () => {
		expect(hasExceededDragThreshold(DRAG_THRESHOLD_PX)).toBe(true);
	});

	it("is true for a movement past the threshold in either direction", () => {
		expect(hasExceededDragThreshold(-DRAG_THRESHOLD_PX - 1)).toBe(true);
	});
});

describe("isHorizontalWheel", () => {
	it("is true when the horizontal delta dominates", () => {
		expect(isHorizontalWheel(30, 5)).toBe(true);
	});

	it("is false for a vertical wheel", () => {
		expect(isHorizontalWheel(0, 40)).toBe(false);
	});

	it("is false when the vertical delta dominates", () => {
		expect(isHorizontalWheel(5, 30)).toBe(false);
	});
});

describe("wheelDeltaToPx", () => {
	it("returns pixel deltas unchanged", () => {
		expect(wheelDeltaToPx(12, PIXEL_DELTA_MODE)).toBe(12);
	});

	it("converts line deltas to pixels", () => {
		expect(wheelDeltaToPx(3, WHEEL_DELTA_MODE_LINE)).toBe(3 * WHEEL_LINE_HEIGHT_PX);
	});
});

describe("translateFromTime", () => {
	it("is zero at the start of the loop", () => {
		expect(translateFromTime(0, DURATION_MS, SET_WIDTH_PX)).toBeCloseTo(0);
	});

	it("is minus one set width at the end of the loop", () => {
		expect(translateFromTime(DURATION_MS - 1, DURATION_MS, SET_WIDTH_PX)).toBeCloseTo(-SET_WIDTH_PX, 0);
	});

	it("is halfway through the set at half the duration", () => {
		expect(translateFromTime(DURATION_MS / 2, DURATION_MS, SET_WIDTH_PX)).toBe(-SET_WIDTH_PX / 2);
	});
});

describe("focusShiftPx", () => {
	const VISIBLE_LEFT = 80;
	const VISIBLE_RIGHT = 920;
	const CARD_WIDTH = 400;
	const TRANSLATE = -1000;

	function shift(cardLeft: number, translate = TRANSLATE) {
		return focusShiftPx(cardLeft, cardLeft + CARD_WIDTH, VISIBLE_LEFT, VISIBLE_RIGHT, translate, SET_WIDTH_PX * 2);
	}

	it("does not shift a card that is already inside the visible area", () => {
		expect(shift(200)).toBe(0);
	});

	it("shifts a card hidden past the right edge fully inside", () => {
		expect(shift(1100)).toBe(VISIBLE_RIGHT - 1100 - CARD_WIDTH);
	});

	it("shifts a card under the right edge fade fully inside", () => {
		expect(shift(700)).toBe(VISIBLE_RIGHT - 700 - CARD_WIDTH);
	});

	it("shifts a card hidden past the left edge fully inside", () => {
		expect(shift(-600)).toBe(VISIBLE_LEFT + 600);
	});

	it("shifts a card under the left edge fade fully inside", () => {
		expect(shift(20)).toBe(VISIBLE_LEFT - 20);
	});

	it("never shifts the loop beyond its start", () => {
		expect(shift(-300, -100)).toBe(100);
	});

	it("never shifts the loop beyond its end", () => {
		expect(shift(1500, -SET_WIDTH_PX * 2 + 50)).toBe(-50);
	});

	it("aligns a card wider than the visible area to its left edge", () => {
		expect(focusShiftPx(300, 1300, VISIBLE_LEFT, VISIBLE_RIGHT, TRANSLATE, SET_WIDTH_PX * 2)).toBe(VISIBLE_LEFT - 300);
	});

	it("does nothing without a measured set width", () => {
		expect(focusShiftPx(1100, 1500, VISIBLE_LEFT, VISIBLE_RIGHT, TRANSLATE, 0)).toBe(0);
	});
});
