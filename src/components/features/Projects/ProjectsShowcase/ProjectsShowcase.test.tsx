import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
	KEY_ARROW_LEFT,
	KEY_ARROW_RIGHT,
	KEY_ESCAPE,
	PROJECT_CLOSE_LABEL,
	PROJECT_NEXT_LABEL,
	PROJECT_PREVIOUS_LABEL,
	PROJECTS_STRIP_NEXT_LABEL,
	PROJECTS_STRIP_PREVIOUS_LABEL,
} from "@/constants/projects";
import { FakeResizeObserver } from "../../Testimonials/testimonialsTestUtils";
import { FIRST_PROJECT_NAME, makeProjects, SECOND_PROJECT_NAME, THIRD_PROJECT_NAME } from "../projectsTestUtils";
import ProjectsShowcase from "./ProjectsShowcase";

const TITLE = "Projects";
const SETTLE_TIMEOUT_MS = 3000;
const ITEM_WIDTH_PX = 100;
const ITEM_HEIGHT_PX = 100;
const VIEWPORT_WIDTH_PX = 200;

function ShowcaseUnderTest() {
	return <ProjectsShowcase title={TITLE} projects={makeProjects()} />;
}

function openCard(name: string) {
	return userEvent.click(screen.getByRole("button", { name: `Open ${name}` }));
}

function getDialog() {
	return screen.getByRole("dialog");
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
});
