import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
	KEY_ARROW_LEFT,
	KEY_ARROW_RIGHT,
	KEY_ESCAPE,
	PROJECT_CLOSE_LABEL,
	PROJECT_NEXT_LABEL,
	PROJECT_POPUP_MAX_WIDTH_PX,
	PROJECT_POPUP_VIEWPORT_GUTTER_PX,
	PROJECT_PREVIOUS_LABEL,
	PROJECT_SLOT_ATTRIBUTE,
	PROJECT_SWIPE_OFFSET_THRESHOLD_PX,
	PROJECTS_STRIP_NEXT_LABEL,
	PROJECTS_STRIP_PREVIOUS_LABEL,
} from "@/constants/projects";
import { FakeResizeObserver } from "../../Testimonials/testimonialsTestUtils";
import {
	FIRST_PROJECT_NAME,
	installFullScreenLayout,
	installPointerEventShim,
	makeProjects,
	SECOND_PROJECT_NAME,
	swipe,
	THIRD_PROJECT_NAME,
} from "../projectsTestUtils";
import ProjectsShowcase from "./ProjectsShowcase";

const TITLE = "Projects";
const SETTLE_TIMEOUT_MS = 3000;
const FRAME_SETTLE_MS = 100;
const SLOW_SWIPE_MS = 1000;
const SWIPE_DISTANCE_PX = PROJECT_SWIPE_OFFSET_THRESHOLD_PX + 70;
const SIZING_STAGE_SELECTOR = 'div[aria-hidden="true"][inert]';
const SIZING_STAGES_PER_OPEN = 2;
const ITEM_WIDTH_PX = 100;
const ITEM_HEIGHT_PX = 100;
const VIEWPORT_WIDTH_PX = 200;
const VIEWPORT_HEIGHT_PX = 1000;
const STRIP_ARROW_PLACEMENTS = 2;

function ShowcaseUnderTest() {
	return <ProjectsShowcase title={TITLE} projects={makeProjects()} />;
}

function openCard(name: string) {
	return userEvent.click(screen.getByRole("button", { name: `Open ${name}` }));
}

function getDialog() {
	return screen.getByRole("dialog");
}

function getSizingStages() {
	return document.body.querySelectorAll('div[aria-hidden="true"][inert]');
}

function watchSizingStages() {
	let sizingStagesAdded = 0;

	function countAdded(records: MutationRecord[]) {
		records.forEach((record) =>
			record.addedNodes.forEach((node) => {
				if (node instanceof HTMLElement && node.matches(SIZING_STAGE_SELECTOR)) {
					sizingStagesAdded += 1;
				}
			}),
		);
	}

	const observer = new MutationObserver(countAdded);
	observer.observe(document.body, { childList: true });

	return {
		read() {
			countAdded(observer.takeRecords());

			return sizingStagesAdded;
		},
		stop() {
			observer.disconnect();
		},
	};
}

function getDialogSlide(name: string) {
	const slide = within(getDialog()).getByRole("heading", { level: 3, name }).closest("[data-shrinking]");

	if (!(slide instanceof HTMLElement)) {
		throw new Error(`Slide for ${name} not rendered`);
	}

	return slide;
}

function getCardHolder(name: string) {
	const holder = screen.getByRole("button", { name: `Open ${name}` }).closest("[data-reveal]")?.firstElementChild;

	if (!(holder instanceof HTMLElement)) {
		throw new Error(`Card holder for ${name} not rendered`);
	}

	return holder;
}

function waitForFrames(durationMs: number) {
	return act(async () => {
		await new Promise((resolve) => setTimeout(resolve, durationMs));
	});
}

function makeRect(left: number, width: number): DOMRect {
	return {
		x: left,
		y: 0,
		left,
		top: 0,
		right: left + width,
		bottom: ITEM_HEIGHT_PX,
		width,
		height: ITEM_HEIGHT_PX,
		toJSON: () => ({}),
	};
}

async function waitForOnlyProjectInDialog(name: string) {
	await waitFor(
		() => {
			const headings = within(getDialog()).getAllByRole("heading", { level: 3 });

			expect(headings.map((heading) => heading.textContent)).toEqual([name]);
		},
		{ timeout: SETTLE_TIMEOUT_MS },
	);
}

describe("ProjectsShowcase", () => {
	const originalResizeObserver = globalThis.ResizeObserver;

	beforeEach(() => {
		FakeResizeObserver.instances = [];
		globalThis.ResizeObserver = FakeResizeObserver;
		jest.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
			x: 0,
			y: 0,
			left: 0,
			top: 0,
			right: ITEM_WIDTH_PX,
			bottom: ITEM_HEIGHT_PX,
			width: ITEM_WIDTH_PX,
			height: ITEM_HEIGHT_PX,
			toJSON: () => ({}),
		});
	});

	afterEach(() => {
		globalThis.ResizeObserver = originalResizeObserver;
		FakeResizeObserver.instances = [];
		jest.restoreAllMocks();
		document.documentElement.style.overflow = "";
	});

	describe("strip", () => {
		it("renders the title as a heading", () => {
			render(<ShowcaseUnderTest />);

			expect(screen.getByRole("heading", { level: 2, name: TITLE })).toBeInTheDocument();
		});

		it("renders one card per project in order", () => {
			render(<ShowcaseUnderTest />);

			expect(screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent)).toEqual([
				FIRST_PROJECT_NAME,
				SECOND_PROJECT_NAME,
				THIRD_PROJECT_NAME,
			]);
		});

		it("wraps every card in the scroll reveal", () => {
			render(<ShowcaseUnderTest />);

			screen.getAllByRole("heading", { level: 3 }).forEach((heading) => {
				expect(heading.closest("[data-reveal]")).not.toBeNull();
			});
		});

		it("renders no dialog initially", () => {
			render(<ShowcaseUnderTest />);

			expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
		});

		it("hides the strip arrows when all cards fit", () => {
			render(<ShowcaseUnderTest />);

			expect(screen.queryByRole("button", { name: PROJECTS_STRIP_NEXT_LABEL })).not.toBeInTheDocument();
			expect(screen.queryByRole("button", { name: PROJECTS_STRIP_PREVIOUS_LABEL })).not.toBeInTheDocument();
		});
	});

	describe("strip arrows when the cards overflow", () => {
		let scrollTo: jest.Mock;

		beforeEach(() => {
			scrollTo = jest.fn();
			jest.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(VIEWPORT_WIDTH_PX);
			jest.spyOn(Element.prototype, "scrollWidth", "get").mockReturnValue(ITEM_WIDTH_PX * 3);
			Object.defineProperty(Element.prototype, "scrollTo", { value: scrollTo, configurable: true, writable: true });
		});

		afterEach(() => {
			Reflect.deleteProperty(Element.prototype, "scrollTo");
		});

		it("shows the previous and next arrows", () => {
			render(<ShowcaseUnderTest />);

			expect(screen.getAllByRole("button", { name: PROJECTS_STRIP_PREVIOUS_LABEL }).length).toBeGreaterThan(0);
			expect(screen.getAllByRole("button", { name: PROJECTS_STRIP_NEXT_LABEL }).length).toBeGreaterThan(0);
		});

		it("disables the previous arrows at the start and keeps the next arrows enabled", () => {
			render(<ShowcaseUnderTest />);

			screen.getAllByRole("button", { name: PROJECTS_STRIP_PREVIOUS_LABEL }).forEach((button) => expect(button).toBeDisabled());
			screen.getAllByRole("button", { name: PROJECTS_STRIP_NEXT_LABEL }).forEach((button) => expect(button).toBeEnabled());
		});

		it("scrolls the strip forward by a page when a next arrow is clicked", async () => {
			render(<ShowcaseUnderTest />);

			await userEvent.click(screen.getAllByRole("button", { name: PROJECTS_STRIP_NEXT_LABEL })[0]);

			expect(scrollTo).toHaveBeenCalledWith({ left: ITEM_WIDTH_PX });
		});

		it("renders the arrows beside the strip and in the bottom row", () => {
			render(<ShowcaseUnderTest />);

			expect(screen.getAllByRole("button", { name: PROJECTS_STRIP_PREVIOUS_LABEL })).toHaveLength(STRIP_ARROW_PLACEMENTS);
			expect(screen.getAllByRole("button", { name: PROJECTS_STRIP_NEXT_LABEL })).toHaveLength(STRIP_ARROW_PLACEMENTS);
		});

		it("scrolls the strip forward by a page when the bottom row next arrow is clicked", async () => {
			render(<ShowcaseUnderTest />);
			const nextArrows = screen.getAllByRole("button", { name: PROJECTS_STRIP_NEXT_LABEL });

			await userEvent.click(nextArrows[nextArrows.length - 1]);

			expect(scrollTo).toHaveBeenCalledWith({ left: ITEM_WIDTH_PX });
		});

		it("keeps the bottom row previous arrow disabled at the start of the strip", () => {
			render(<ShowcaseUnderTest />);
			const previousArrows = screen.getAllByRole("button", { name: PROJECTS_STRIP_PREVIOUS_LABEL });

			expect(previousArrows[previousArrows.length - 1]).toBeDisabled();
		});

		it("does not scroll when the disabled bottom row previous arrow is clicked", async () => {
			render(<ShowcaseUnderTest />);
			const previousArrows = screen.getAllByRole("button", { name: PROJECTS_STRIP_PREVIOUS_LABEL });

			await userEvent.click(previousArrows[previousArrows.length - 1]);

			expect(scrollTo).not.toHaveBeenCalled();
		});
	});

	describe("opening a project", () => {
		it("opens a dialog for the clicked card", async () => {
			render(<ShowcaseUnderTest />);

			await openCard(SECOND_PROJECT_NAME);

			expect(screen.getByRole("dialog", { name: SECOND_PROJECT_NAME })).toBeInTheDocument();
		});

		it("shows the position of the opened project out of the total", async () => {
			render(<ShowcaseUnderTest />);

			await openCard(SECOND_PROJECT_NAME);

			expect(screen.getByText("2 / 3")).toBeInTheDocument();
		});

		it("opens with Previous disabled on the first project", async () => {
			render(<ShowcaseUnderTest />);

			await openCard(FIRST_PROJECT_NAME);

			expect(screen.getByRole("button", { name: PROJECT_PREVIOUS_LABEL })).toBeDisabled();
		});

		it("opens with Next disabled on the last project", async () => {
			render(<ShowcaseUnderTest />);

			await openCard(THIRD_PROJECT_NAME);

			expect(screen.getByRole("button", { name: PROJECT_NEXT_LABEL })).toBeDisabled();
		});

		it("removes the hidden sizing copies once the dialog is open", async () => {
			render(<ShowcaseUnderTest />);

			await openCard(SECOND_PROJECT_NAME);

			expect(getSizingStages()).toHaveLength(0);
		});

		it("shows a single heading for the opened project in the accessibility tree", async () => {
			render(<ShowcaseUnderTest />);

			await openCard(SECOND_PROJECT_NAME);

			expect(screen.getAllByRole("heading", { level: 3, name: SECOND_PROJECT_NAME })).toHaveLength(2);
			expect(within(getDialog()).getAllByRole("heading", { level: 3, name: SECOND_PROJECT_NAME })).toHaveLength(1);
		});
	});

	describe("popup sizing", () => {
		const originalInnerWidth = window.innerWidth;

		function setInnerWidth(width: number) {
			Object.defineProperty(window, "innerWidth", { value: width, configurable: true, writable: true });
		}

		function getFrame() {
			return getDialog().firstElementChild?.nextElementSibling;
		}

		afterEach(() => {
			setInnerWidth(originalInnerWidth);
		});

		it("opens at the maximum width in the regular design when the popup fits the viewport", async () => {
			jest.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(VIEWPORT_HEIGHT_PX);
			setInnerWidth(1280);
			render(<ShowcaseUnderTest />);

			await openCard(FIRST_PROJECT_NAME);

			expect(getDialog()).toHaveAttribute("data-compact", "false");
			expect(getFrame()).toHaveStyle({ width: `${PROJECT_POPUP_MAX_WIDTH_PX}px` });
		});

		it("limits the width to the viewport minus the gutters on narrow screens", async () => {
			jest.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(VIEWPORT_HEIGHT_PX);
			setInnerWidth(400);
			render(<ShowcaseUnderTest />);

			await openCard(FIRST_PROJECT_NAME);

			expect(getFrame()).toHaveStyle({ width: `${400 - 2 * PROJECT_POPUP_VIEWPORT_GUTTER_PX}px` });
		});

		it("falls back to the compact design at the card width when the popup cannot fit the stage", async () => {
			render(<ShowcaseUnderTest />);

			await openCard(FIRST_PROJECT_NAME);

			expect(getDialog()).toHaveAttribute("data-compact", "true");
			expect(getFrame()).toHaveStyle({ width: `${ITEM_WIDTH_PX}px` });
		});

		it("sizes the popup again when switching to a neighbour", async () => {
			jest.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(VIEWPORT_HEIGHT_PX);
			render(<ShowcaseUnderTest />);
			await openCard(FIRST_PROJECT_NAME);

			await userEvent.click(screen.getByRole("button", { name: PROJECT_NEXT_LABEL }));

			await waitForOnlyProjectInDialog(SECOND_PROJECT_NAME);
			expect(getSizingStages()).toHaveLength(0);
			expect(getDialog()).toHaveAttribute("data-compact", "false");
		});

		it("sizes and opens another project after the dialog was closed", async () => {
			render(<ShowcaseUnderTest />);
			await openCard(FIRST_PROJECT_NAME);
			fireEvent.keyDown(document, { key: KEY_ESCAPE });
			await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument(), { timeout: SETTLE_TIMEOUT_MS });

			await openCard(SECOND_PROJECT_NAME);

			expect(screen.getByRole("dialog", { name: SECOND_PROJECT_NAME })).toBeInTheDocument();
			expect(getSizingStages()).toHaveLength(0);
		});
	});

	describe("navigating between projects", () => {
		it("shows the next project when Next is clicked", async () => {
			render(<ShowcaseUnderTest />);
			await openCard(FIRST_PROJECT_NAME);

			await userEvent.click(screen.getByRole("button", { name: PROJECT_NEXT_LABEL }));

			await waitForOnlyProjectInDialog(SECOND_PROJECT_NAME);
			expect(screen.getByText("2 / 3")).toBeInTheDocument();
		});

		it("shows the previous project when Previous is clicked", async () => {
			render(<ShowcaseUnderTest />);
			await openCard(THIRD_PROJECT_NAME);

			await userEvent.click(screen.getByRole("button", { name: PROJECT_PREVIOUS_LABEL }));

			await waitForOnlyProjectInDialog(SECOND_PROJECT_NAME);
			expect(screen.getByText("2 / 3")).toBeInTheDocument();
		});

		it("shows the next project on ArrowRight", async () => {
			render(<ShowcaseUnderTest />);
			await openCard(FIRST_PROJECT_NAME);

			fireEvent.keyDown(document, { key: KEY_ARROW_RIGHT });

			await waitForOnlyProjectInDialog(SECOND_PROJECT_NAME);
		});

		it("shows the previous project on ArrowLeft", async () => {
			render(<ShowcaseUnderTest />);
			await openCard(SECOND_PROJECT_NAME);

			fireEvent.keyDown(document, { key: KEY_ARROW_LEFT });

			await waitForOnlyProjectInDialog(FIRST_PROJECT_NAME);
		});

		it("stays on the first project when ArrowLeft is pressed", async () => {
			render(<ShowcaseUnderTest />);
			await openCard(FIRST_PROJECT_NAME);

			fireEvent.keyDown(document, { key: KEY_ARROW_LEFT });
			await act(async () => {
				await Promise.resolve();
			});

			expect(screen.getByText("1 / 3")).toBeInTheDocument();
		});

		it("stays on the last project when ArrowRight is pressed", async () => {
			render(<ShowcaseUnderTest />);
			await openCard(THIRD_PROJECT_NAME);

			fireEvent.keyDown(document, { key: KEY_ARROW_RIGHT });
			await act(async () => {
				await Promise.resolve();
			});

			expect(screen.getByText("3 / 3")).toBeInTheDocument();
		});

		it("advances by a single project when Next is pressed twice before the first switch settles", async () => {
			render(<ShowcaseUnderTest />);
			await openCard(FIRST_PROJECT_NAME);

			fireEvent.keyDown(document, { key: KEY_ARROW_RIGHT });
			fireEvent.keyDown(document, { key: KEY_ARROW_RIGHT });

			await waitForOnlyProjectInDialog(SECOND_PROJECT_NAME);
			expect(screen.getByText("2 / 3")).toBeInTheDocument();
		});

		it("can step through every project in order", async () => {
			render(<ShowcaseUnderTest />);
			await openCard(FIRST_PROJECT_NAME);

			await userEvent.click(screen.getByRole("button", { name: PROJECT_NEXT_LABEL }));
			await waitForOnlyProjectInDialog(SECOND_PROJECT_NAME);
			await userEvent.click(screen.getByRole("button", { name: PROJECT_NEXT_LABEL }));

			await waitForOnlyProjectInDialog(THIRD_PROJECT_NAME);
			expect(screen.getByRole("button", { name: PROJECT_NEXT_LABEL })).toBeDisabled();
		});
	});

	describe("closing", () => {
		it("closes the dialog with the close button", async () => {
			render(<ShowcaseUnderTest />);
			await openCard(FIRST_PROJECT_NAME);

			await userEvent.click(screen.getByRole("button", { name: PROJECT_CLOSE_LABEL }));

			await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument(), { timeout: SETTLE_TIMEOUT_MS });
		});

		it("closes the dialog with Escape", async () => {
			render(<ShowcaseUnderTest />);
			await openCard(FIRST_PROJECT_NAME);

			fireEvent.keyDown(document, { key: KEY_ESCAPE });

			await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument(), { timeout: SETTLE_TIMEOUT_MS });
		});

		it("closes the dialog when the backdrop is clicked", async () => {
			render(<ShowcaseUnderTest />);
			await openCard(FIRST_PROJECT_NAME);
			const backdrop = getDialog().firstElementChild;

			if (!(backdrop instanceof HTMLElement)) {
				throw new Error("Backdrop not rendered");
			}

			await userEvent.click(backdrop);

			await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument(), { timeout: SETTLE_TIMEOUT_MS });
		});

		it("returns focus to the card of the project that was open", async () => {
			render(<ShowcaseUnderTest />);
			await openCard(SECOND_PROJECT_NAME);

			await userEvent.click(screen.getByRole("button", { name: PROJECT_CLOSE_LABEL }));

			await waitFor(() => expect(screen.getByRole("button", { name: `Open ${SECOND_PROJECT_NAME}` })).toHaveFocus(), {
				timeout: SETTLE_TIMEOUT_MS,
			});
		});

		it("returns focus to the card of the project last shown after navigating", async () => {
			render(<ShowcaseUnderTest />);
			await openCard(FIRST_PROJECT_NAME);
			await userEvent.click(screen.getByRole("button", { name: PROJECT_NEXT_LABEL }));
			await waitForOnlyProjectInDialog(SECOND_PROJECT_NAME);

			fireEvent.keyDown(document, { key: KEY_ESCAPE });

			await waitFor(() => expect(screen.getByRole("button", { name: `Open ${SECOND_PROJECT_NAME}` })).toHaveFocus(), {
				timeout: SETTLE_TIMEOUT_MS,
			});
		});

		it("can reopen a project after closing", async () => {
			render(<ShowcaseUnderTest />);
			await openCard(FIRST_PROJECT_NAME);
			fireEvent.keyDown(document, { key: KEY_ESCAPE });
			await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument(), { timeout: SETTLE_TIMEOUT_MS });

			await openCard(THIRD_PROJECT_NAME);

			expect(screen.getByRole("dialog", { name: THIRD_PROJECT_NAME })).toBeInTheDocument();
		});
	});

	describe("full-screen popup on phones", () => {
		let viewport: ReturnType<typeof installFullScreenLayout>;
		let sizingWatcher: ReturnType<typeof watchSizingStages>;

		function getFrame() {
			return getDialog().firstElementChild?.nextElementSibling;
		}

		beforeEach(() => {
			viewport = installFullScreenLayout();
			sizingWatcher = watchSizingStages();
		});

		afterEach(() => {
			sizingWatcher.stop();
			viewport.restore();
		});

		describe("opening", () => {
			it("reads the popup layout marker from the styles", async () => {
				render(<ShowcaseUnderTest />);

				await openCard(FIRST_PROJECT_NAME);

				expect(viewport.readLayout).toHaveBeenCalled();
			});

			it("opens the dialog for the clicked card", async () => {
				render(<ShowcaseUnderTest />);

				await openCard(SECOND_PROJECT_NAME);

				expect(screen.getByRole("dialog", { name: SECOND_PROJECT_NAME })).toBeInTheDocument();
				expect(screen.getByText("2 / 3")).toBeInTheDocument();
			});

			it("opens without rendering the hidden sizing copies", async () => {
				render(<ShowcaseUnderTest />);

				await openCard(SECOND_PROJECT_NAME);

				expect(sizingWatcher.read()).toBe(0);
				expect(getSizingStages()).toHaveLength(0);
			});

			it("renders the hidden sizing copies when the layout is not full-screen", async () => {
				viewport.setFullScreen(false);
				render(<ShowcaseUnderTest />);

				await openCard(SECOND_PROJECT_NAME);

				expect(sizingWatcher.read()).toBe(SIZING_STAGES_PER_OPEN);
			});

			it("fills the screen width in the regular design", async () => {
				render(<ShowcaseUnderTest />);

				await openCard(FIRST_PROJECT_NAME);

				expect(getFrame()).toHaveStyle({ width: "100%" });
				expect(getDialog()).toHaveAttribute("data-compact", "false");
			});

			it("marks the dialog as having navigation controls", async () => {
				render(<ShowcaseUnderTest />);

				await openCard(FIRST_PROJECT_NAME);

				expect(getDialog()).toHaveAttribute("data-has-controls", "true");
			});

			it("fades in rather than sliding in", async () => {
				render(<ShowcaseUnderTest />);

				await openCard(FIRST_PROJECT_NAME);

				expect(getDialogSlide(FIRST_PROJECT_NAME).style.transform).not.toContain("translateX");
			});

			it("fades in again after a previous session ended on a switch", async () => {
				render(<ShowcaseUnderTest />);
				await openCard(FIRST_PROJECT_NAME);
				await userEvent.click(screen.getByRole("button", { name: PROJECT_NEXT_LABEL }));
				await waitForOnlyProjectInDialog(SECOND_PROJECT_NAME);
				fireEvent.keyDown(document, { key: KEY_ESCAPE });
				await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument(), { timeout: SETTLE_TIMEOUT_MS });

				await openCard(THIRD_PROJECT_NAME);

				expect(getDialogSlide(THIRD_PROJECT_NAME).style.transform).not.toContain("translateX");
			});
		});

		describe("cards behind the popup", () => {
			it("keeps the opened project's card visible", async () => {
				render(<ShowcaseUnderTest />);

				await openCard(SECOND_PROJECT_NAME);
				await waitForFrames(FRAME_SETTLE_MS);

				expect(getCardHolder(SECOND_PROJECT_NAME)).toHaveStyle({ opacity: "1" });
			});

			it("keeps every card visible after switching to a neighbour", async () => {
				render(<ShowcaseUnderTest />);
				await openCard(FIRST_PROJECT_NAME);

				await userEvent.click(screen.getByRole("button", { name: PROJECT_NEXT_LABEL }));
				await waitForOnlyProjectInDialog(SECOND_PROJECT_NAME);
				await waitForFrames(FRAME_SETTLE_MS);

				[FIRST_PROJECT_NAME, SECOND_PROJECT_NAME, THIRD_PROJECT_NAME].forEach((name) => {
					expect(getCardHolder(name)).toHaveStyle({ opacity: "1" });
				});
			});

			it("hides the opened project's card when the popup is not full-screen", async () => {
				viewport.setFullScreen(false);
				render(<ShowcaseUnderTest />);

				await openCard(SECOND_PROJECT_NAME);

				await waitFor(() => expect(getCardHolder(SECOND_PROJECT_NAME)).toHaveStyle({ opacity: "0" }), { timeout: SETTLE_TIMEOUT_MS });
			});
		});

		describe("switching projects", () => {
			it("shows the next project when Next is clicked", async () => {
				render(<ShowcaseUnderTest />);
				await openCard(FIRST_PROJECT_NAME);

				await userEvent.click(screen.getByRole("button", { name: PROJECT_NEXT_LABEL }));

				await waitForOnlyProjectInDialog(SECOND_PROJECT_NAME);
				expect(screen.getByText("2 / 3")).toBeInTheDocument();
				expect(sizingWatcher.read()).toBe(0);
			});

			it("shows the previous project on ArrowLeft", async () => {
				render(<ShowcaseUnderTest />);
				await openCard(SECOND_PROJECT_NAME);

				fireEvent.keyDown(document, { key: KEY_ARROW_LEFT });

				await waitForOnlyProjectInDialog(FIRST_PROJECT_NAME);
			});

			it("slides the next project in from the right", async () => {
				render(<ShowcaseUnderTest />);
				await openCard(FIRST_PROJECT_NAME);

				fireEvent.click(screen.getByRole("button", { name: PROJECT_NEXT_LABEL }));

				expect(getDialogSlide(SECOND_PROJECT_NAME).style.transform).toContain("translateX(100%)");
				await waitForOnlyProjectInDialog(SECOND_PROJECT_NAME);
			});

			it("slides the previous project in from the left", async () => {
				render(<ShowcaseUnderTest />);
				await openCard(SECOND_PROJECT_NAME);

				fireEvent.click(screen.getByRole("button", { name: PROJECT_PREVIOUS_LABEL }));

				expect(getDialogSlide(FIRST_PROJECT_NAME).style.transform).toContain("translateX(-100%)");
				await waitForOnlyProjectInDialog(FIRST_PROJECT_NAME);
			});

			it("stays on the last project when Next is pressed there", async () => {
				render(<ShowcaseUnderTest />);
				await openCard(THIRD_PROJECT_NAME);

				fireEvent.keyDown(document, { key: KEY_ARROW_RIGHT });
				await waitForFrames(FRAME_SETTLE_MS);

				expect(screen.getByText("3 / 3")).toBeInTheDocument();
			});
		});

		describe("switching to a project that is scrolled out of the strip", () => {
			let scrollTo: jest.Mock;

			beforeEach(() => {
				scrollTo = jest.fn();
				jest.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(VIEWPORT_WIDTH_PX);
				jest.spyOn(Element.prototype, "scrollWidth", "get").mockReturnValue(ITEM_WIDTH_PX * 3);
				Object.defineProperty(Element.prototype, "scrollTo", { value: scrollTo, configurable: true, writable: true });
				jest.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
					if (this.hasAttribute(PROJECT_SLOT_ATTRIBUTE)) {
						const index = Array.from(this.parentElement?.children ?? []).indexOf(this);

						return makeRect(index * ITEM_WIDTH_PX, ITEM_WIDTH_PX);
					}

					if (this.hasAttribute("data-count")) {
						return makeRect(0, VIEWPORT_WIDTH_PX);
					}

					return makeRect(0, ITEM_WIDTH_PX);
				});
			});

			afterEach(() => {
				Reflect.deleteProperty(Element.prototype, "scrollTo");
			});

			it("switches immediately without waiting for the strip to finish scrolling", async () => {
				render(<ShowcaseUnderTest />);
				await openCard(SECOND_PROJECT_NAME);

				fireEvent.click(screen.getByRole("button", { name: PROJECT_NEXT_LABEL }));

				expect(screen.getByText("3 / 3")).toBeInTheDocument();
				await waitForOnlyProjectInDialog(THIRD_PROJECT_NAME);
			});

			it("scrolls the strip to reveal the project it switched to", async () => {
				render(<ShowcaseUnderTest />);
				await openCard(SECOND_PROJECT_NAME);

				fireEvent.click(screen.getByRole("button", { name: PROJECT_NEXT_LABEL }));

				expect(scrollTo).toHaveBeenCalledWith({ left: ITEM_WIDTH_PX });
				await waitForOnlyProjectInDialog(THIRD_PROJECT_NAME);
			});

			it("does not switch until the strip has finished scrolling when the popup is not full-screen", async () => {
				viewport.setFullScreen(false);
				render(<ShowcaseUnderTest />);
				await openCard(SECOND_PROJECT_NAME);

				fireEvent.click(screen.getByRole("button", { name: PROJECT_NEXT_LABEL }));

				expect(screen.getByText("2 / 3")).toBeInTheDocument();
				expect(scrollTo).toHaveBeenCalledWith({ left: ITEM_WIDTH_PX });
				await waitForOnlyProjectInDialog(THIRD_PROJECT_NAME);
			});
		});

		describe("swiping", () => {
			let restorePointerEvent: () => void;

			beforeEach(() => {
				restorePointerEvent = installPointerEventShim();
			});

			afterEach(() => {
				restorePointerEvent();
			});

			it("shows the next project after swiping left", async () => {
				render(<ShowcaseUnderTest />);
				await openCard(SECOND_PROJECT_NAME);

				await swipe(within(getDialog()).getByRole("heading", { level: 3, name: SECOND_PROJECT_NAME }), -SWIPE_DISTANCE_PX, SLOW_SWIPE_MS);

				await waitForOnlyProjectInDialog(THIRD_PROJECT_NAME);
				expect(screen.getByText("3 / 3")).toBeInTheDocument();
			});

			it("shows the previous project after swiping right", async () => {
				render(<ShowcaseUnderTest />);
				await openCard(SECOND_PROJECT_NAME);

				await swipe(within(getDialog()).getByRole("heading", { level: 3, name: SECOND_PROJECT_NAME }), SWIPE_DISTANCE_PX, SLOW_SWIPE_MS);

				await waitForOnlyProjectInDialog(FIRST_PROJECT_NAME);
				expect(screen.getByText("1 / 3")).toBeInTheDocument();
			});

			it("stays on the first project when swiping right", async () => {
				render(<ShowcaseUnderTest />);
				await openCard(FIRST_PROJECT_NAME);

				await swipe(within(getDialog()).getByRole("heading", { level: 3, name: FIRST_PROJECT_NAME }), SWIPE_DISTANCE_PX, SLOW_SWIPE_MS);
				await waitForFrames(FRAME_SETTLE_MS);

				expect(screen.getByText("1 / 3")).toBeInTheDocument();
			});
		});

		describe("closing", () => {
			it("closes the dialog with the close button", async () => {
				render(<ShowcaseUnderTest />);
				await openCard(FIRST_PROJECT_NAME);

				await userEvent.click(screen.getByRole("button", { name: PROJECT_CLOSE_LABEL }));

				await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument(), { timeout: SETTLE_TIMEOUT_MS });
			});

			it("closes and unmounts the dialog after switching to a neighbour", async () => {
				render(<ShowcaseUnderTest />);
				await openCard(FIRST_PROJECT_NAME);
				await userEvent.click(screen.getByRole("button", { name: PROJECT_NEXT_LABEL }));
				await waitForOnlyProjectInDialog(SECOND_PROJECT_NAME);

				fireEvent.keyDown(document, { key: KEY_ESCAPE });

				await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument(), { timeout: SETTLE_TIMEOUT_MS });
				expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(3);
			});

			it("returns focus to the card of the project last shown after switching", async () => {
				render(<ShowcaseUnderTest />);
				await openCard(FIRST_PROJECT_NAME);
				await userEvent.click(screen.getByRole("button", { name: PROJECT_NEXT_LABEL }));
				await waitForOnlyProjectInDialog(SECOND_PROJECT_NAME);

				fireEvent.keyDown(document, { key: KEY_ESCAPE });

				await waitFor(() => expect(screen.getByRole("button", { name: `Open ${SECOND_PROJECT_NAME}` })).toHaveFocus(), {
					timeout: SETTLE_TIMEOUT_MS,
				});
			});

			it("fades out instead of sliding out after a switch", async () => {
				render(<ShowcaseUnderTest />);
				await openCard(FIRST_PROJECT_NAME);
				await userEvent.click(screen.getByRole("button", { name: PROJECT_NEXT_LABEL }));
				await waitForOnlyProjectInDialog(SECOND_PROJECT_NAME);
				await waitFor(() => expect(getDialogSlide(SECOND_PROJECT_NAME).style.transform).toBe("none"), { timeout: SETTLE_TIMEOUT_MS });

				fireEvent.keyDown(document, { key: KEY_ESCAPE });
				await waitForFrames(FRAME_SETTLE_MS);

				expect(getDialogSlide(SECOND_PROJECT_NAME).style.transform).not.toContain("translateX");
				await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument(), { timeout: SETTLE_TIMEOUT_MS });
			});

			it("can open another project after closing", async () => {
				render(<ShowcaseUnderTest />);
				await openCard(FIRST_PROJECT_NAME);
				await userEvent.click(screen.getByRole("button", { name: PROJECT_NEXT_LABEL }));
				await waitForOnlyProjectInDialog(SECOND_PROJECT_NAME);
				fireEvent.keyDown(document, { key: KEY_ESCAPE });
				await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument(), { timeout: SETTLE_TIMEOUT_MS });

				await openCard(THIRD_PROJECT_NAME);

				expect(screen.getByRole("dialog", { name: THIRD_PROJECT_NAME })).toBeInTheDocument();
				expect(screen.getByText("3 / 3")).toBeInTheDocument();
			});
		});
	});
});
