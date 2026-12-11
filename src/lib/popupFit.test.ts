import { PROJECT_POPUP_FIT_ATTEMPTS, PROJECT_POPUP_MEDIA_ASPECT_RATIO } from "@/constants/projects";
import { fitPopup, type PopupStage, type PopupWidthLimits } from "./popupFit";

const MAX_WIDTH = 720;
const MIN_WIDTH = 300;
const LIMITS: PopupWidthLimits = { maxWidth: MAX_WIDTH, minWidth: MIN_WIDTH };
const STAGE_HEIGHT = 600;
const STAGE_PADDING = 20;
const AVAILABLE_HEIGHT = STAGE_HEIGHT - 2 * STAGE_PADDING;

type HeightForWidth = (width: number) => number;

interface StageOptions {
	heightForWidth: HeightForWidth;
	clientHeight?: number;
	paddingTop?: string;
	paddingBottom?: string;
}

interface StubbedStage extends PopupStage {
	measure: jest.Mock;
}

function makeStage({
	heightForWidth,
	clientHeight = STAGE_HEIGHT,
	paddingTop = `${STAGE_PADDING}px`,
	paddingBottom = `${STAGE_PADDING}px`,
}: StageOptions): StubbedStage {
	const stage = document.createElement("div");
	const frame = document.createElement("div");

	stage.style.paddingTop = paddingTop;
	stage.style.paddingBottom = paddingBottom;
	Object.defineProperty(stage, "clientHeight", { value: clientHeight, configurable: true });

	const measure = jest.fn(() => heightForWidth(Number.parseFloat(frame.style.width)));

	frame.getBoundingClientRect = () => ({ height: measure() }) as DOMRect;
	stage.appendChild(frame);

	return { stage, frame, measure };
}

const scalesWithWidth = (extraHeight: number): HeightForWidth => {
	return (width) => width / PROJECT_POPUP_MEDIA_ASPECT_RATIO + extraHeight;
};

const FITS_AT_MAX = scalesWithWidth(100);
const FITS_AFTER_NARROWING = scalesWithWidth(300);
const NEVER_FITS = scalesWithWidth(700);

describe("fitPopup", () => {
	describe("normal design", () => {
		it("keeps the maximum width when the popup already fits", () => {
			const normal = makeStage({ heightForWidth: FITS_AT_MAX });
			const compact = makeStage({ heightForWidth: FITS_AT_MAX });

			const fit = fitPopup(normal, compact, LIMITS);

			expect(fit.width).toBe(MAX_WIDTH);
			expect(fit.isCompact).toBe(false);
		});

		it("measures the normal design only once when it fits at the maximum width", () => {
			const normal = makeStage({ heightForWidth: FITS_AT_MAX });
			const compact = makeStage({ heightForWidth: FITS_AT_MAX });

			fitPopup(normal, compact, LIMITS);

			expect(normal.measure).toHaveBeenCalledTimes(1);
			expect(compact.measure).not.toHaveBeenCalled();
		});

		it("applies the width it measured to the normal frame", () => {
			const normal = makeStage({ heightForWidth: FITS_AT_MAX });
			const compact = makeStage({ heightForWidth: FITS_AT_MAX });

			fitPopup(normal, compact, LIMITS);

			expect(normal.frame.style.width).toBe(`${MAX_WIDTH}px`);
		});

		it("treats a popup exactly as tall as the available height as fitting", () => {
			const normal = makeStage({ heightForWidth: () => AVAILABLE_HEIGHT });
			const compact = makeStage({ heightForWidth: FITS_AT_MAX });

			const fit = fitPopup(normal, compact, LIMITS);

			expect(fit).toMatchObject({ width: MAX_WIDTH, isCompact: false });
		});

		it("subtracts the stage padding from the stage height to get the available height", () => {
			const normal = makeStage({ heightForWidth: () => AVAILABLE_HEIGHT + 1 });
			const compact = makeStage({ heightForWidth: FITS_AT_MAX });

			const fit = fitPopup(normal, compact, LIMITS);

			expect(fit.isCompact).toBe(true);
		});

		it("narrows the width by the overflow times the media aspect ratio until the popup fits", () => {
			const normal = makeStage({ heightForWidth: FITS_AFTER_NARROWING });
			const compact = makeStage({ heightForWidth: FITS_AT_MAX });
			const overflowAtMax = FITS_AFTER_NARROWING(MAX_WIDTH) - AVAILABLE_HEIGHT;
			const expectedWidth = Math.floor(MAX_WIDTH - overflowAtMax * PROJECT_POPUP_MEDIA_ASPECT_RATIO);

			const fit = fitPopup(normal, compact, LIMITS);

			expect(fit).toMatchObject({ width: expectedWidth, isCompact: false });
			expect(expectedWidth).toBeLessThan(MAX_WIDTH);
			expect(expectedWidth).toBeGreaterThan(MIN_WIDTH);
		});

		it("leaves the frame at the width it settled on after narrowing", () => {
			const normal = makeStage({ heightForWidth: FITS_AFTER_NARROWING });
			const compact = makeStage({ heightForWidth: FITS_AT_MAX });

			const fit = fitPopup(normal, compact, LIMITS);

			expect(normal.frame.style.width).toBe(`${fit.width}px`);
		});

		it("does not touch the compact stage when the normal design fits", () => {
			const normal = makeStage({ heightForWidth: FITS_AFTER_NARROWING });
			const compact = makeStage({ heightForWidth: FITS_AT_MAX });

			fitPopup(normal, compact, LIMITS);

			expect(compact.frame.style.width).toBe("");
		});

		it("never narrows below the minimum width", () => {
			const normal = makeStage({ heightForWidth: NEVER_FITS });
			const compact = makeStage({ heightForWidth: NEVER_FITS });

			fitPopup(normal, compact, LIMITS);

			expect(normal.frame.style.width).toBe(`${MIN_WIDTH}px`);
		});
	});

	describe("compact design", () => {
		it("switches to the compact design at the maximum width when it fits there", () => {
			const normal = makeStage({ heightForWidth: NEVER_FITS });
			const compact = makeStage({ heightForWidth: FITS_AT_MAX });

			const fit = fitPopup(normal, compact, LIMITS);

			expect(fit).toMatchObject({ width: MAX_WIDTH, isCompact: true });
		});

		it("narrows the compact design the same way when it only fits after narrowing", () => {
			const normal = makeStage({ heightForWidth: NEVER_FITS });
			const compact = makeStage({ heightForWidth: FITS_AFTER_NARROWING });
			const overflowAtMax = FITS_AFTER_NARROWING(MAX_WIDTH) - AVAILABLE_HEIGHT;
			const expectedWidth = Math.floor(MAX_WIDTH - overflowAtMax * PROJECT_POPUP_MEDIA_ASPECT_RATIO);

			const fit = fitPopup(normal, compact, LIMITS);

			expect(fit).toMatchObject({ width: expectedWidth, isCompact: true });
		});

		it("falls back to the compact design at the minimum width when neither design fits", () => {
			const normal = makeStage({ heightForWidth: NEVER_FITS });
			const compact = makeStage({ heightForWidth: NEVER_FITS });

			const fit = fitPopup(normal, compact, LIMITS);

			expect(fit).toMatchObject({ width: MIN_WIDTH, isCompact: true });
		});

		it("prefers the normal design over the compact one when both would fit", () => {
			const normal = makeStage({ heightForWidth: FITS_AFTER_NARROWING });
			const compact = makeStage({ heightForWidth: FITS_AT_MAX });

			expect(fitPopup(normal, compact, LIMITS).isCompact).toBe(false);
		});
	});

	describe("limits", () => {
		it("returns the minimum width right away when the minimum equals the maximum and the popup does not fit", () => {
			const normal = makeStage({ heightForWidth: NEVER_FITS });
			const compact = makeStage({ heightForWidth: NEVER_FITS });

			const fit = fitPopup(normal, compact, { maxWidth: MIN_WIDTH, minWidth: MIN_WIDTH });

			expect(fit).toMatchObject({ width: MIN_WIDTH, isCompact: true });
			expect(normal.measure).toHaveBeenCalledTimes(1);
		});

		it("gives up on the normal design after the allowed number of attempts", () => {
			const barelyOverflowing: HeightForWidth = () => AVAILABLE_HEIGHT + 1;
			const normal = makeStage({ heightForWidth: barelyOverflowing });
			const compact = makeStage({ heightForWidth: FITS_AT_MAX });

			const fit = fitPopup(normal, compact, LIMITS);

			expect(normal.measure).toHaveBeenCalledTimes(PROJECT_POPUP_FIT_ATTEMPTS);
			expect(fit).toMatchObject({ width: MAX_WIDTH, isCompact: true });
		});

		it("falls back to the minimum width when the compact design also runs out of attempts", () => {
			const barelyOverflowing: HeightForWidth = () => AVAILABLE_HEIGHT + 1;
			const normal = makeStage({ heightForWidth: barelyOverflowing });
			const compact = makeStage({ heightForWidth: barelyOverflowing });

			const fit = fitPopup(normal, compact, LIMITS);

			expect(compact.measure).toHaveBeenCalledTimes(PROJECT_POPUP_FIT_ATTEMPTS);
			expect(fit).toMatchObject({ width: MIN_WIDTH, isCompact: true });
		});
	});

	describe("vertical offset", () => {
		it("is half the difference between the top and bottom padding of the normal stage", () => {
			const normal = makeStage({ heightForWidth: FITS_AT_MAX, paddingTop: "40px", paddingBottom: "10px" });
			const compact = makeStage({ heightForWidth: FITS_AT_MAX, paddingTop: "8px", paddingBottom: "24px" });

			expect(fitPopup(normal, compact, LIMITS).offsetY).toBe(15);
		});

		it("comes from the compact stage when the compact design is chosen", () => {
			const normal = makeStage({ heightForWidth: NEVER_FITS, paddingTop: "40px", paddingBottom: "10px" });
			const compact = makeStage({ heightForWidth: FITS_AT_MAX, paddingTop: "8px", paddingBottom: "24px" });

			expect(fitPopup(normal, compact, LIMITS).offsetY).toBe(-8);
		});

		it("comes from the compact stage when neither design fits", () => {
			const normal = makeStage({ heightForWidth: NEVER_FITS, paddingTop: "40px", paddingBottom: "10px" });
			const compact = makeStage({ heightForWidth: NEVER_FITS, paddingTop: "8px", paddingBottom: "24px" });

			expect(fitPopup(normal, compact, LIMITS).offsetY).toBe(-8);
		});

		it("is zero when the padding is symmetrical", () => {
			const normal = makeStage({ heightForWidth: FITS_AT_MAX });
			const compact = makeStage({ heightForWidth: FITS_AT_MAX });

			expect(fitPopup(normal, compact, LIMITS).offsetY).toBe(0);
		});

		it("treats missing padding as zero", () => {
			const normal = makeStage({ heightForWidth: FITS_AT_MAX, paddingTop: "", paddingBottom: "" });
			const compact = makeStage({ heightForWidth: FITS_AT_MAX });

			expect(fitPopup(normal, compact, LIMITS).offsetY).toBe(0);
		});

		it("uses the padding to work out the available height", () => {
			const heightBetweenTheTwo = STAGE_HEIGHT - 10;
			const normal = makeStage({ heightForWidth: () => heightBetweenTheTwo, paddingTop: "0px", paddingBottom: "0px" });
			const compact = makeStage({ heightForWidth: FITS_AT_MAX });

			expect(fitPopup(normal, compact, LIMITS).isCompact).toBe(false);
		});
	});
});
