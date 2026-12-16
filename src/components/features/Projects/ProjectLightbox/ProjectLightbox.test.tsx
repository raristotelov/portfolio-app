import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
	KEY_ARROW_LEFT,
	KEY_ARROW_RIGHT,
	KEY_ESCAPE,
	KEY_TAB,
	PROJECT_CLOSE_LABEL,
	PROJECT_DIALOG_TITLE_ID,
	PROJECT_NEXT_LABEL,
	PROJECT_PREVIOUS_LABEL,
	PROJECT_SWIPE_OFFSET_THRESHOLD_PX,
} from "@/constants/projects";
import type { Project, ProjectSwitchDirection } from "@/types/project";
import { FIRST_PROJECT_NAME, installPointerEventShim, installVisualViewport, makeProject, SECOND_PROJECT_NAME, swipe } from "../projectsTestUtils";
import type { PopupFit, PopupWidthLimits } from "@/lib/popupFit";
import ProjectLightbox, { ProjectPopupSizer, type LightboxGeometry } from "./ProjectLightbox";

const EXIT_TIMEOUT_MS = 3000;
const FRAME_SETTLE_MS = 100;
const SLOW_SWIPE_MS = 1000;
const FAST_SWIPE_MS = 20;
const FLICK_DISTANCE_PX = 30;
const SWIPE_DISTANCE_PX = 150;

const GEOMETRY: LightboxGeometry = {
	slotRects: {},
	offscreenSlotNames: [],
	popupWidth: 720,
	isCompact: false,
	isFullScreen: false,
	popupOffsetY: 0,
	viewportWidth: 1280,
	viewportHeight: 800,
};

const GEOMETRY_WITH_SLOT: LightboxGeometry = {
	...GEOMETRY,
	slotRects: { [FIRST_PROJECT_NAME]: { x: 100, y: 100, width: 360, height: 400 } },
};

const FULL_SCREEN_GEOMETRY: LightboxGeometry = {
	...GEOMETRY,
	popupWidth: 400,
	isFullScreen: true,
	viewportWidth: 400,
	viewportHeight: 800,
};

const FULL_SCREEN_GEOMETRY_WITH_SLOT: LightboxGeometry = {
	...FULL_SCREEN_GEOMETRY,
	slotRects: GEOMETRY_WITH_SLOT.slotRects,
};

interface LightboxCallbacks {
	onClose: jest.Mock;
	onPrevious: jest.Mock;
	onNext: jest.Mock;
	onExitComplete: jest.Mock;
	onSwitchComplete: jest.Mock;
}

function makeCallbacks(): LightboxCallbacks {
	return { onClose: jest.fn(), onPrevious: jest.fn(), onNext: jest.fn(), onExitComplete: jest.fn(), onSwitchComplete: jest.fn() };
}

interface LightboxState {
	project: Project | null;
	projectNumber: number;
	projectCount: number;
	geometry: LightboxGeometry | null;
	switchDirection: ProjectSwitchDirection;
}

const OPEN_STATE: LightboxState = {
	project: makeProject(),
	projectNumber: 2,
	projectCount: 3,
	geometry: GEOMETRY,
	switchDirection: 0,
};

function renderLightbox(state: Partial<LightboxState> = {}, callbacks: LightboxCallbacks = makeCallbacks()) {
	const view = render(<ProjectLightbox {...OPEN_STATE} {...state} {...callbacks} />);

	return {
		...view,
		callbacks,
		update: (next: Partial<LightboxState>) => view.rerender(<ProjectLightbox {...OPEN_STATE} {...state} {...next} {...callbacks} />),
	};
}

function getBackdrop() {
	const backdrop = screen.getByRole("dialog").firstElementChild;

	if (!(backdrop instanceof HTMLElement)) {
		throw new Error("Backdrop not rendered");
	}

	return backdrop;
}

function getSlideTransform() {
	const slide = screen.getByRole("dialog").querySelector("[data-shrinking]");

	if (!(slide instanceof HTMLElement)) {
		throw new Error("Slide not rendered");
	}

	return slide.style.transform;
}

function getSlideOf(projectName: string) {
	const slide = screen.getByRole("heading", { name: projectName }).closest("[data-shrinking]");

	if (!(slide instanceof HTMLElement)) {
		throw new Error(`Slide for ${projectName} not rendered`);
	}

	return slide;
}

function getFrame() {
	return getBackdrop().nextElementSibling;
}

function waitForFrames(durationMs: number) {
	return act(async () => {
		await new Promise((resolve) => setTimeout(resolve, durationMs));
	});
}

describe("ProjectLightbox", () => {
	afterEach(() => {
		document.documentElement.style.overflow = "";
	});

	describe("visibility", () => {
		it("renders nothing when there is no project", () => {
			renderLightbox({ project: null });

			expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
		});

		it("renders nothing when the geometry has not been measured", () => {
			renderLightbox({ geometry: null });

			expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
		});

		it("renders the dialog in a portal on the document body", () => {
			const { container } = renderLightbox();

			expect(container).toBeEmptyDOMElement();
			expect(document.body).toContainElement(screen.getByRole("dialog"));
		});

		it("renders the popup for the project inside the dialog", () => {
			renderLightbox({ project: makeProject({ name: "Console" }) });

			expect(within(screen.getByRole("dialog")).getByRole("heading", { name: "Console" })).toBeInTheDocument();
		});
	});

	describe("dialog semantics", () => {
		it("is a modal dialog", () => {
			renderLightbox();

			expect(screen.getByRole("dialog")).toHaveAttribute("aria-modal", "true");
		});

		it("is labelled by the project name", () => {
			renderLightbox({ project: makeProject({ name: "Console" }) });

			expect(screen.getByRole("dialog")).toHaveAttribute("aria-labelledby", PROJECT_DIALOG_TITLE_ID);
			expect(screen.getByRole("dialog", { name: "Console" })).toBeInTheDocument();
		});

		it("moves focus into the dialog when it opens", () => {
			renderLightbox();

			expect(screen.getByRole("dialog")).toContainElement(document.activeElement as HTMLElement);
		});

		it("locks page scrolling while open", () => {
			renderLightbox();

			expect(document.documentElement.style.overflow).toBe("hidden");
		});

		it("traps Tab inside the dialog", () => {
			renderLightbox();
			const dialog = screen.getByRole("dialog");
			const focusables = [...dialog.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")];
			const last = focusables[focusables.length - 1];
			last.focus();

			fireEvent.keyDown(document, { key: KEY_TAB });

			expect(focusables[0]).toHaveFocus();
		});
	});

	describe("project counter and navigation buttons", () => {
		it("shows the current position out of the total", () => {
			renderLightbox({ projectNumber: 2, projectCount: 3 });

			expect(screen.getByText("2 / 3")).toBeInTheDocument();
		});

		it("announces counter changes politely", () => {
			renderLightbox({ projectNumber: 2, projectCount: 3 });

			expect(screen.getByText("2 / 3")).toHaveAttribute("aria-live", "polite");
		});

		it("enables both buttons in the middle of the list", () => {
			renderLightbox({ projectNumber: 2, projectCount: 3 });

			expect(screen.getByRole("button", { name: PROJECT_PREVIOUS_LABEL })).toBeEnabled();
			expect(screen.getByRole("button", { name: PROJECT_NEXT_LABEL })).toBeEnabled();
		});

		it("disables Previous at the first project without wrapping around", () => {
			renderLightbox({ projectNumber: 1, projectCount: 3 });

			expect(screen.getByRole("button", { name: PROJECT_PREVIOUS_LABEL })).toBeDisabled();
			expect(screen.getByRole("button", { name: PROJECT_NEXT_LABEL })).toBeEnabled();
		});

		it("disables Next at the last project without wrapping around", () => {
			renderLightbox({ projectNumber: 3, projectCount: 3 });

			expect(screen.getByRole("button", { name: PROJECT_NEXT_LABEL })).toBeDisabled();
			expect(screen.getByRole("button", { name: PROJECT_PREVIOUS_LABEL })).toBeEnabled();
		});

		it("hides the navigation controls and counter when there is a single project", () => {
			renderLightbox({ projectNumber: 1, projectCount: 1 });

			expect(screen.queryByRole("button", { name: PROJECT_PREVIOUS_LABEL })).not.toBeInTheDocument();
			expect(screen.queryByRole("button", { name: PROJECT_NEXT_LABEL })).not.toBeInTheDocument();
			expect(screen.queryByText("1 / 1")).not.toBeInTheDocument();
		});

		it("calls onPrevious when Previous is clicked", async () => {
			const { callbacks } = renderLightbox();

			await userEvent.click(screen.getByRole("button", { name: PROJECT_PREVIOUS_LABEL }));

			expect(callbacks.onPrevious).toHaveBeenCalledTimes(1);
		});

		it("calls onNext when Next is clicked", async () => {
			const { callbacks } = renderLightbox();

			await userEvent.click(screen.getByRole("button", { name: PROJECT_NEXT_LABEL }));

			expect(callbacks.onNext).toHaveBeenCalledTimes(1);
		});

		it("does not call onPrevious when the disabled Previous button is clicked", async () => {
			const { callbacks } = renderLightbox({ projectNumber: 1 });

			await userEvent.click(screen.getByRole("button", { name: PROJECT_PREVIOUS_LABEL }));

			expect(callbacks.onPrevious).not.toHaveBeenCalled();
		});

		it("does not call onNext when the disabled Next button is clicked", async () => {
			const { callbacks } = renderLightbox({ projectNumber: 3 });

			await userEvent.click(screen.getByRole("button", { name: PROJECT_NEXT_LABEL }));

			expect(callbacks.onNext).not.toHaveBeenCalled();
		});
	});

	describe("keyboard", () => {
		it("calls onPrevious on ArrowLeft when a previous project exists", () => {
			const { callbacks } = renderLightbox({ projectNumber: 2 });

			fireEvent.keyDown(document, { key: KEY_ARROW_LEFT });

			expect(callbacks.onPrevious).toHaveBeenCalledTimes(1);
			expect(callbacks.onNext).not.toHaveBeenCalled();
		});

		it("calls onNext on ArrowRight when a next project exists", () => {
			const { callbacks } = renderLightbox({ projectNumber: 2 });

			fireEvent.keyDown(document, { key: KEY_ARROW_RIGHT });

			expect(callbacks.onNext).toHaveBeenCalledTimes(1);
			expect(callbacks.onPrevious).not.toHaveBeenCalled();
		});

		it("ignores ArrowLeft at the first project", () => {
			const { callbacks } = renderLightbox({ projectNumber: 1 });

			fireEvent.keyDown(document, { key: KEY_ARROW_LEFT });

			expect(callbacks.onPrevious).not.toHaveBeenCalled();
		});

		it("ignores ArrowRight at the last project", () => {
			const { callbacks } = renderLightbox({ projectNumber: 3 });

			fireEvent.keyDown(document, { key: KEY_ARROW_RIGHT });

			expect(callbacks.onNext).not.toHaveBeenCalled();
		});

		it("still allows ArrowRight at the first project", () => {
			const { callbacks } = renderLightbox({ projectNumber: 1 });

			fireEvent.keyDown(document, { key: KEY_ARROW_RIGHT });

			expect(callbacks.onNext).toHaveBeenCalledTimes(1);
		});

		it("still allows ArrowLeft at the last project", () => {
			const { callbacks } = renderLightbox({ projectNumber: 3 });

			fireEvent.keyDown(document, { key: KEY_ARROW_LEFT });

			expect(callbacks.onPrevious).toHaveBeenCalledTimes(1);
		});

		it("ignores both arrows when there is a single project", () => {
			const { callbacks } = renderLightbox({ projectNumber: 1, projectCount: 1 });

			fireEvent.keyDown(document, { key: KEY_ARROW_LEFT });
			fireEvent.keyDown(document, { key: KEY_ARROW_RIGHT });

			expect(callbacks.onPrevious).not.toHaveBeenCalled();
			expect(callbacks.onNext).not.toHaveBeenCalled();
		});

		it("does not react to arrow keys while closed", () => {
			const { callbacks } = renderLightbox({ project: null });

			fireEvent.keyDown(document, { key: KEY_ARROW_RIGHT });

			expect(callbacks.onNext).not.toHaveBeenCalled();
		});
	});

	describe("closing", () => {
		it("calls onClose on Escape", () => {
			const { callbacks } = renderLightbox();

			fireEvent.keyDown(document, { key: KEY_ESCAPE });

			expect(callbacks.onClose).toHaveBeenCalledTimes(1);
		});

		it("calls onClose when the backdrop is clicked", async () => {
			const { callbacks } = renderLightbox();

			await userEvent.click(getBackdrop());

			expect(callbacks.onClose).toHaveBeenCalledTimes(1);
		});

		it("calls onClose when the popup close button is clicked", async () => {
			const { callbacks } = renderLightbox();

			await userEvent.click(screen.getByRole("button", { name: PROJECT_CLOSE_LABEL }));

			expect(callbacks.onClose).toHaveBeenCalledTimes(1);
		});

		it("does not close when the dialog content is clicked", async () => {
			const { callbacks } = renderLightbox({ project: makeProject({ name: "Console" }) });

			await userEvent.click(screen.getByRole("heading", { name: "Console" }));

			expect(callbacks.onClose).not.toHaveBeenCalled();
		});

		it("removes the dialog and reports the exit once the project is cleared", async () => {
			const { update, callbacks } = renderLightbox();

			update({ project: null });

			await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument(), { timeout: EXIT_TIMEOUT_MS });
			expect(callbacks.onExitComplete).toHaveBeenCalled();
		});

		it("restores page scrolling after closing", async () => {
			const { update } = renderLightbox();

			update({ project: null });

			await waitFor(() => expect(document.documentElement.style.overflow).toBe(""), { timeout: EXIT_TIMEOUT_MS });
		});

		it("shows an inert card stand-in for the project while it shrinks back to its card", async () => {
			const { update } = renderLightbox({ project: makeProject({ name: FIRST_PROJECT_NAME }), geometry: GEOMETRY_WITH_SLOT });

			update({ project: null });

			const standIn = await screen.findByRole("button", { name: `Open ${FIRST_PROJECT_NAME}` });

			expect(standIn.closest("[inert]")).not.toBeNull();
		});
	});

	describe("compact mode", () => {
		function getPopupRoot() {
			const root = screen.getByRole("dialog").querySelector("[data-has-gallery]");

			if (!(root instanceof HTMLElement)) {
				throw new Error("Popup not rendered");
			}

			return root;
		}

		it("does not mark the overlay as compact for a regular geometry", () => {
			renderLightbox({ geometry: { ...GEOMETRY, isCompact: false } });

			expect(screen.getByRole("dialog")).toHaveAttribute("data-compact", "false");
		});

		it("marks the overlay as compact when the geometry is compact", () => {
			renderLightbox({ geometry: { ...GEOMETRY, isCompact: true } });

			expect(screen.getByRole("dialog")).toHaveAttribute("data-compact", "true");
		});

		it("renders the popup in its regular design for a regular geometry", () => {
			renderLightbox({ geometry: { ...GEOMETRY, isCompact: false } });

			expect(getPopupRoot()).toHaveAttribute("data-compact", "false");
		});

		it("passes compact mode on to the popup", () => {
			renderLightbox({ geometry: { ...GEOMETRY, isCompact: true } });

			expect(getPopupRoot()).toHaveAttribute("data-compact", "true");
		});

		it("sizes the frame to the popup width from the geometry", () => {
			renderLightbox({ geometry: { ...GEOMETRY, popupWidth: 480 } });

			expect(getBackdrop().nextElementSibling).toHaveStyle({ width: "480px" });
		});

		it("offsets the zoom origin vertically by the popup offset so it grows from its card", () => {
			const withoutOffset = renderLightbox({ geometry: { ...GEOMETRY_WITH_SLOT, popupOffsetY: 0 } });
			const transformWithoutOffset = getSlideTransform();
			withoutOffset.unmount();

			renderLightbox({ geometry: { ...GEOMETRY_WITH_SLOT, popupOffsetY: 20 } });

			expect(transformWithoutOffset).toContain("translateY(-100px)");
			expect(getSlideTransform()).toContain("translateY(-120px)");
		});
	});

	describe("popup sizer", () => {
		const LIMITS: PopupWidthLimits = { maxWidth: 720, minWidth: 300 };
		const COMPACT_STAGE_SELECTOR = '[data-compact="true"][aria-hidden="true"][inert]';
		const SIZING_STAGES_SELECTOR = 'div[aria-hidden="true"][inert]';

		function renderSizer(onSized: (fit: PopupFit) => void = jest.fn(), limits: PopupWidthLimits = LIMITS) {
			return render(<ProjectPopupSizer project={makeProject({ name: "Console" })} limits={limits} onSized={onSized} />);
		}

		function stubFrameHeights({
			normalHeight,
			compactHeight,
			stageHeight,
		}: {
			normalHeight: number;
			compactHeight: number;
			stageHeight: number;
		}) {
			jest.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(stageHeight);
			jest.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
				const isCompactFrame = this.closest(COMPACT_STAGE_SELECTOR) !== null;

				return { height: isCompactFrame ? compactHeight : normalHeight } as DOMRect;
			});
		}

		afterEach(() => {
			jest.restoreAllMocks();
		});

		it("renders nothing inside its own container because it uses a portal", () => {
			const { container } = renderSizer();

			expect(container).toBeEmptyDOMElement();
			expect(document.body.querySelectorAll(SIZING_STAGES_SELECTOR)).toHaveLength(2);
		});

		it("renders a regular and a compact copy of the popup", () => {
			renderSizer();

			const [normal, compact] = document.body.querySelectorAll(SIZING_STAGES_SELECTOR);

			expect(normal.querySelector("[data-has-gallery]")).toHaveAttribute("data-compact", "false");
			expect(compact.querySelector("[data-has-gallery]")).toHaveAttribute("data-compact", "true");
		});

		it("hides both copies from assistive technology and from interaction", () => {
			renderSizer();

			document.body.querySelectorAll(SIZING_STAGES_SELECTOR).forEach((stage) => {
				expect(stage).toHaveAttribute("aria-hidden", "true");
				expect(stage).toHaveAttribute("inert");
			});
		});

		it("exposes no dialog, heading or button to the accessibility tree", () => {
			renderSizer();

			expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
			expect(screen.queryByRole("heading")).not.toBeInTheDocument();
			expect(screen.queryByRole("button")).not.toBeInTheDocument();
		});

		it("always includes the Read more button in both copies so their height is measured with it", () => {
			renderSizer();

			document.body.querySelectorAll(SIZING_STAGES_SELECTOR).forEach((stage) => {
				expect(within(stage as HTMLElement).getByText("Read more")).toBeInTheDocument();
			});
		});

		it("gives the two copies different heading ids", () => {
			renderSizer();

			const ids = [...document.body.querySelectorAll(`${SIZING_STAGES_SELECTOR} h3`)].map((heading) => heading.id);

			expect(ids).toHaveLength(2);
			expect(new Set(ids).size).toBe(2);
			expect(ids).not.toContain(PROJECT_DIALOG_TITLE_ID);
		});

		it("reports the fit exactly once", () => {
			const onSized = jest.fn();

			renderSizer(onSized);

			expect(onSized).toHaveBeenCalledTimes(1);
		});

		it("reports the maximum width in the regular design when the popup fits", () => {
			const onSized = jest.fn();

			renderSizer(onSized);

			expect(onSized).toHaveBeenCalledWith({ width: LIMITS.maxWidth, isCompact: false, offsetY: 0 });
		});

		it("reports the compact design when only the compact copy fits the stage", () => {
			stubFrameHeights({ normalHeight: 900, compactHeight: 300, stageHeight: 500 });
			const onSized = jest.fn();

			renderSizer(onSized);

			expect(onSized).toHaveBeenCalledWith({ width: LIMITS.maxWidth, isCompact: true, offsetY: 0 });
		});

		it("reports the minimum width in the compact design when neither copy fits the stage", () => {
			stubFrameHeights({ normalHeight: 900, compactHeight: 900, stageHeight: 500 });
			const onSized = jest.fn();

			renderSizer(onSized);

			expect(onSized).toHaveBeenCalledWith({ width: LIMITS.minWidth, isCompact: true, offsetY: 0 });
		});

		it("does not report again when it re-renders with the same limits and callback", () => {
			const onSized = jest.fn();
			const view = renderSizer(onSized);

			view.rerender(<ProjectPopupSizer project={makeProject({ name: "Console" })} limits={LIMITS} onSized={onSized} />);

			expect(onSized).toHaveBeenCalledTimes(1);
		});

		it("removes its copies when it unmounts", () => {
			const { unmount } = renderSizer();

			unmount();

			expect(document.body.querySelectorAll(SIZING_STAGES_SELECTOR)).toHaveLength(0);
		});

		it("does not duplicate the visible dialog title when shown next to the open lightbox", () => {
			renderLightbox({ project: makeProject({ name: "Console" }) });

			render(<ProjectPopupSizer project={makeProject({ name: "Console" })} limits={LIMITS} onSized={jest.fn()} />);

			expect(screen.getAllByRole("heading", { name: "Console" })).toHaveLength(1);
			expect(screen.getAllByRole("dialog")).toHaveLength(1);
			expect(document.querySelectorAll(`#${PROJECT_DIALOG_TITLE_ID}`)).toHaveLength(1);
		});
	});

	describe("switching projects", () => {
		it("shows the new project's popup and reports the switch once the old one has left", async () => {
			const { update, callbacks } = renderLightbox({ project: makeProject({ name: "Alpha" }), projectNumber: 1 });

			update({ project: makeProject({ name: "Beta" }), projectNumber: 2 });

			await waitFor(() => expect(callbacks.onSwitchComplete).toHaveBeenCalled(), { timeout: EXIT_TIMEOUT_MS });
			expect(screen.getByRole("dialog", { name: "Beta" })).toBeInTheDocument();
			expect(screen.getByText("2 / 3")).toBeInTheDocument();
		});
	});

	describe("controls marker", () => {
		it("marks the overlay as having controls when there are several projects", () => {
			renderLightbox({ projectNumber: 1, projectCount: 3 });

			expect(screen.getByRole("dialog")).toHaveAttribute("data-has-controls", "true");
		});

		it("marks the overlay as having no controls when there is a single project", () => {
			renderLightbox({ projectNumber: 1, projectCount: 1 });

			expect(screen.getByRole("dialog")).toHaveAttribute("data-has-controls", "false");
		});

		it("marks the overlay the same way in full-screen mode", () => {
			renderLightbox({ projectNumber: 1, projectCount: 1, geometry: FULL_SCREEN_GEOMETRY });

			expect(screen.getByRole("dialog")).toHaveAttribute("data-has-controls", "false");
		});
	});

	describe("full-screen mode", () => {
		it("fills the width of the screen instead of using the popup width", () => {
			renderLightbox({ geometry: { ...FULL_SCREEN_GEOMETRY, popupWidth: 375 } });

			expect(getFrame()).toHaveStyle({ width: "100%" });
		});

		it("keeps the popup width in pixels when not full-screen", () => {
			renderLightbox({ geometry: { ...GEOMETRY, popupWidth: 375 } });

			expect(getFrame()).toHaveStyle({ width: "375px" });
		});

		it("renders the popup in its regular design", () => {
			renderLightbox({ geometry: FULL_SCREEN_GEOMETRY });

			expect(screen.getByRole("dialog").querySelector("[data-has-gallery]")).toHaveAttribute("data-compact", "false");
		});

		it("still shows the navigation controls and counter", () => {
			renderLightbox({ geometry: FULL_SCREEN_GEOMETRY, projectNumber: 2, projectCount: 3 });

			expect(screen.getByRole("button", { name: PROJECT_PREVIOUS_LABEL })).toBeEnabled();
			expect(screen.getByRole("button", { name: PROJECT_NEXT_LABEL })).toBeEnabled();
			expect(screen.getByText("2 / 3")).toBeInTheDocument();
		});

		it("fades in on open instead of zooming out of the card", () => {
			renderLightbox({ project: makeProject({ name: FIRST_PROJECT_NAME }), geometry: FULL_SCREEN_GEOMETRY_WITH_SLOT, switchDirection: 0 });

			const slide = getSlideOf(FIRST_PROJECT_NAME);

			expect(slide).toHaveStyle({ opacity: "0" });
			expect(slide.style.transform).not.toMatch(/translate|scale/);
		});

		it("zooms out of the card when not full-screen", () => {
			renderLightbox({ project: makeProject({ name: FIRST_PROJECT_NAME }), geometry: GEOMETRY_WITH_SLOT, switchDirection: 0 });

			expect(getSlideOf(FIRST_PROJECT_NAME).style.transform).toMatch(/translate/);
		});

		it("slides in from the right when switching forward", () => {
			renderLightbox({ geometry: FULL_SCREEN_GEOMETRY, switchDirection: 1 });

			expect(getSlideOf(FIRST_PROJECT_NAME).style.transform).toContain("translateX(100%)");
		});

		it("slides in from the left when switching backward", () => {
			renderLightbox({ geometry: FULL_SCREEN_GEOMETRY, switchDirection: -1 });

			expect(getSlideOf(FIRST_PROJECT_NAME).style.transform).toContain("translateX(-100%)");
		});

		it("replaces the previous project with the next one once the old slide has left", async () => {
			const { update, callbacks } = renderLightbox({
				project: makeProject({ name: FIRST_PROJECT_NAME }),
				projectNumber: 1,
				geometry: FULL_SCREEN_GEOMETRY,
			});

			update({ project: makeProject({ name: SECOND_PROJECT_NAME }), projectNumber: 2, switchDirection: 1 });

			expect(getSlideOf(SECOND_PROJECT_NAME).style.transform).toContain("translateX(100%)");
			await waitFor(() => expect(callbacks.onSwitchComplete).toHaveBeenCalled(), { timeout: EXIT_TIMEOUT_MS });
			expect(
				within(screen.getByRole("dialog"))
					.getAllByRole("heading", { level: 3 })
					.map((heading) => heading.textContent),
			).toEqual([SECOND_PROJECT_NAME]);
		});

		it("keeps the popup instead of a card stand-in while closing", async () => {
			const { update } = renderLightbox({ project: makeProject({ name: FIRST_PROJECT_NAME }), geometry: FULL_SCREEN_GEOMETRY_WITH_SLOT });

			update({ project: null });

			expect(getSlideOf(FIRST_PROJECT_NAME)).toHaveAttribute("data-shrinking", "false");
			expect(screen.queryByRole("button", { name: `Open ${FIRST_PROJECT_NAME}` })).not.toBeInTheDocument();
			expect(screen.getByRole("button", { name: PROJECT_CLOSE_LABEL })).toBeInTheDocument();
			await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument(), { timeout: EXIT_TIMEOUT_MS });
		});

		it("shrinks to a card stand-in while closing when not full-screen", () => {
			const { update } = renderLightbox({ project: makeProject({ name: FIRST_PROJECT_NAME }), geometry: GEOMETRY_WITH_SLOT });

			update({ project: null });

			expect(getSlideOf(FIRST_PROJECT_NAME)).toHaveAttribute("data-shrinking", "true");
		});

		it("removes the dialog and reports the exit once the project is cleared", async () => {
			const { update, callbacks } = renderLightbox({ geometry: FULL_SCREEN_GEOMETRY_WITH_SLOT });

			update({ project: null });

			await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument(), { timeout: EXIT_TIMEOUT_MS });
			expect(callbacks.onExitComplete).toHaveBeenCalled();
		});

		it("closes with a fade when the switch direction was reset to none", async () => {
			const { update } = renderLightbox({ geometry: FULL_SCREEN_GEOMETRY, switchDirection: 1 });
			await waitFor(() => expect(getSlideOf(FIRST_PROJECT_NAME).style.transform).toBe("none"), { timeout: EXIT_TIMEOUT_MS });
			update({ switchDirection: 0 });

			update({ project: null, switchDirection: 0 });
			await waitForFrames(FRAME_SETTLE_MS);

			expect(getSlideOf(FIRST_PROJECT_NAME).style.transform).not.toContain("translateX");
		});

		it("slides out when closed while the switch direction is still set", async () => {
			const { update } = renderLightbox({ geometry: FULL_SCREEN_GEOMETRY, switchDirection: 1 });
			await waitFor(() => expect(getSlideOf(FIRST_PROJECT_NAME).style.transform).toBe("none"), { timeout: EXIT_TIMEOUT_MS });

			update({ project: null, switchDirection: 1 });
			await waitForFrames(FRAME_SETTLE_MS);

			expect(getSlideOf(FIRST_PROJECT_NAME).style.transform).toContain("translateX(-");
		});
	});

	describe("swiping in full-screen mode", () => {
		let restorePointerEvent: () => void;

		function renderSwipeable(state: Partial<LightboxState> = {}) {
			return renderLightbox({ project: makeProject({ name: FIRST_PROJECT_NAME }), geometry: FULL_SCREEN_GEOMETRY, ...state });
		}

		function getSwipeTarget() {
			return screen.getByRole("heading", { name: FIRST_PROJECT_NAME });
		}

		beforeEach(() => {
			restorePointerEvent = installPointerEventShim();
		});

		afterEach(() => {
			restorePointerEvent();
			jest.restoreAllMocks();
		});

		it("leaves one-finger movement to the browser while the page is pinch-zoomed", async () => {
			const viewport = installVisualViewport();
			const { callbacks } = renderSwipeable();

			expect(getSlideOf(FIRST_PROJECT_NAME)).toHaveAttribute("data-swipeable", "true");

			viewport.setScale(2);
			await swipe(getSwipeTarget(), -SWIPE_DISTANCE_PX, SLOW_SWIPE_MS);
			await waitForFrames(FRAME_SETTLE_MS);

			expect(getSlideOf(FIRST_PROJECT_NAME)).toHaveAttribute("data-swipeable", "false");
			expect(screen.getByRole("dialog")).toHaveAttribute("data-page-zoomed", "true");
			expect(callbacks.onNext).not.toHaveBeenCalled();

			viewport.setScale(1);

			expect(getSlideOf(FIRST_PROJECT_NAME)).toHaveAttribute("data-swipeable", "true");

			viewport.restore();
		});

		it("goes to the next project after a slow swipe left beyond the distance threshold", async () => {
			const { callbacks } = renderSwipeable();

			await swipe(getSwipeTarget(), -(PROJECT_SWIPE_OFFSET_THRESHOLD_PX + 1), SLOW_SWIPE_MS);

			await waitFor(() => expect(callbacks.onNext).toHaveBeenCalledTimes(1));
			expect(callbacks.onPrevious).not.toHaveBeenCalled();
		});

		it("goes to the previous project after a slow swipe right beyond the distance threshold", async () => {
			const { callbacks } = renderSwipeable();

			await swipe(getSwipeTarget(), PROJECT_SWIPE_OFFSET_THRESHOLD_PX + 1, SLOW_SWIPE_MS);

			await waitFor(() => expect(callbacks.onPrevious).toHaveBeenCalledTimes(1));
			expect(callbacks.onNext).not.toHaveBeenCalled();
		});

		it("goes to the next project after a short fast flick left", async () => {
			const { callbacks } = renderSwipeable();

			await swipe(getSwipeTarget(), -FLICK_DISTANCE_PX, FAST_SWIPE_MS);

			await waitFor(() => expect(callbacks.onNext).toHaveBeenCalledTimes(1));
			expect(callbacks.onPrevious).not.toHaveBeenCalled();
		});

		it("goes to the previous project after a short fast flick right", async () => {
			const { callbacks } = renderSwipeable();

			await swipe(getSwipeTarget(), FLICK_DISTANCE_PX, FAST_SWIPE_MS);

			await waitFor(() => expect(callbacks.onPrevious).toHaveBeenCalledTimes(1));
			expect(callbacks.onNext).not.toHaveBeenCalled();
		});

		it("ignores a short slow drag and still reacts to a later full swipe", async () => {
			const { callbacks } = renderSwipeable();

			await swipe(getSwipeTarget(), -FLICK_DISTANCE_PX, SLOW_SWIPE_MS);
			await waitForFrames(FRAME_SETTLE_MS);
			await swipe(getSwipeTarget(), -SWIPE_DISTANCE_PX, SLOW_SWIPE_MS);

			await waitFor(() => expect(callbacks.onNext).toHaveBeenCalledTimes(1));
			await waitForFrames(FRAME_SETTLE_MS);
			expect(callbacks.onNext).toHaveBeenCalledTimes(1);
		});

		it("does not switch when the slow drag only reaches the distance threshold", async () => {
			const { callbacks } = renderSwipeable();

			await swipe(getSwipeTarget(), -PROJECT_SWIPE_OFFSET_THRESHOLD_PX, SLOW_SWIPE_MS);
			await waitForFrames(FRAME_SETTLE_MS);
			await swipe(getSwipeTarget(), SWIPE_DISTANCE_PX, SLOW_SWIPE_MS);

			await waitFor(() => expect(callbacks.onPrevious).toHaveBeenCalledTimes(1));
			expect(callbacks.onNext).not.toHaveBeenCalled();
		});

		it("does not go to a previous project from the first project", async () => {
			const { callbacks } = renderSwipeable({ projectNumber: 1 });

			await swipe(getSwipeTarget(), SWIPE_DISTANCE_PX, SLOW_SWIPE_MS);
			await waitForFrames(FRAME_SETTLE_MS);
			await swipe(getSwipeTarget(), -SWIPE_DISTANCE_PX, SLOW_SWIPE_MS);

			await waitFor(() => expect(callbacks.onNext).toHaveBeenCalledTimes(1));
			expect(callbacks.onPrevious).not.toHaveBeenCalled();
		});

		it("does not go to a next project from the last project", async () => {
			const { callbacks } = renderSwipeable({ projectNumber: 3 });

			await swipe(getSwipeTarget(), -SWIPE_DISTANCE_PX, SLOW_SWIPE_MS);
			await waitForFrames(FRAME_SETTLE_MS);
			await swipe(getSwipeTarget(), SWIPE_DISTANCE_PX, SLOW_SWIPE_MS);

			await waitFor(() => expect(callbacks.onPrevious).toHaveBeenCalledTimes(1));
			expect(callbacks.onNext).not.toHaveBeenCalled();
		});

		it("does not switch when there is a single project", async () => {
			const { callbacks } = renderSwipeable({ projectNumber: 1, projectCount: 1 });

			await swipe(getSwipeTarget(), -SWIPE_DISTANCE_PX, SLOW_SWIPE_MS);
			await waitForFrames(FRAME_SETTLE_MS);

			expect(callbacks.onNext).not.toHaveBeenCalled();
			expect(callbacks.onPrevious).not.toHaveBeenCalled();
		});

		it("does not switch on a swipe when the popup is not full-screen", async () => {
			const { callbacks } = renderSwipeable({ geometry: GEOMETRY });

			await swipe(getSwipeTarget(), -SWIPE_DISTANCE_PX, SLOW_SWIPE_MS);
			await waitForFrames(FRAME_SETTLE_MS);

			expect(callbacks.onNext).not.toHaveBeenCalled();
			expect(callbacks.onPrevious).not.toHaveBeenCalled();
		});

		describe("starting inside the screenshot thumbnails strip", () => {
			const GALLERY = [
				{ src: "/projects/main.jpg", label: "Main" },
				{ src: "/projects/terminal.jpg", label: "Terminal" },
				{ src: "/projects/voice.jpg", label: "Voice" },
			];

			function renderGallery() {
				const view = renderSwipeable({ project: makeProject({ name: FIRST_PROJECT_NAME, screenshots: GALLERY }) });
				const thumb = screen.getByRole("button", { name: "Show Terminal screenshot" });
				const strip = thumb.parentElement;

				if (!strip) {
					throw new Error("Thumbnails strip not rendered");
				}

				return { ...view, thumb, strip };
			}

			function makeScrollable(strip: HTMLElement, overflowX: string) {
				strip.style.setProperty("overflow-x", overflowX);
				Object.defineProperty(strip, "scrollWidth", { value: 600, configurable: true });
				Object.defineProperty(strip, "clientWidth", { value: 300, configurable: true });
			}

			it("does not start a swipe when the strip scrolls horizontally", async () => {
				const { callbacks, thumb, strip } = renderGallery();
				makeScrollable(strip, "auto");

				await swipe(thumb, -SWIPE_DISTANCE_PX, SLOW_SWIPE_MS);
				await waitForFrames(FRAME_SETTLE_MS);

				expect(callbacks.onNext).not.toHaveBeenCalled();
			});

			it("does not start a swipe when the strip is set to always show a scrollbar", async () => {
				const { callbacks, thumb, strip } = renderGallery();
				makeScrollable(strip, "scroll");

				await swipe(thumb, -SWIPE_DISTANCE_PX, SLOW_SWIPE_MS);
				await waitForFrames(FRAME_SETTLE_MS);

				expect(callbacks.onNext).not.toHaveBeenCalled();
			});

			it("starts a swipe when the strip has nothing to scroll", async () => {
				const { callbacks, thumb, strip } = renderGallery();
				strip.style.setProperty("overflow-x", "auto");

				await swipe(thumb, -SWIPE_DISTANCE_PX, SLOW_SWIPE_MS);

				await waitFor(() => expect(callbacks.onNext).toHaveBeenCalledTimes(1));
			});

			it("starts a swipe when the strip overflows but does not allow scrolling", async () => {
				const { callbacks, thumb, strip } = renderGallery();
				makeScrollable(strip, "hidden");

				await swipe(thumb, -SWIPE_DISTANCE_PX, SLOW_SWIPE_MS);

				await waitFor(() => expect(callbacks.onNext).toHaveBeenCalledTimes(1));
			});

			it("still starts a swipe from the heading outside the strip", async () => {
				const { callbacks, strip } = renderGallery();
				makeScrollable(strip, "auto");

				await swipe(getSwipeTarget(), -SWIPE_DISTANCE_PX, SLOW_SWIPE_MS);

				await waitFor(() => expect(callbacks.onNext).toHaveBeenCalledTimes(1));
			});
		});
	});
});
