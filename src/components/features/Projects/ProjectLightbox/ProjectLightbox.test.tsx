import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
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
} from "@/constants/projects";
import type { Project } from "@/types/project";
import { FIRST_PROJECT_NAME, makeProject } from "../projectsTestUtils";
import ProjectLightbox, { type LightboxGeometry } from "./ProjectLightbox";

const EXIT_TIMEOUT_MS = 3000;

const GEOMETRY: LightboxGeometry = {
	slotRects: {},
	offscreenSlotNames: [],
	popupWidth: 720,
	viewportWidth: 1280,
	viewportHeight: 800,
};

const GEOMETRY_WITH_SLOT: LightboxGeometry = {
	...GEOMETRY,
	slotRects: { [FIRST_PROJECT_NAME]: { x: 100, y: 100, width: 360, height: 400 } },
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
}

const OPEN_STATE: LightboxState = { project: makeProject(), projectNumber: 2, projectCount: 3, geometry: GEOMETRY };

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

	describe("switching projects", () => {
		it("shows the new project's popup and reports the switch once the old one has left", async () => {
			const { update, callbacks } = renderLightbox({ project: makeProject({ name: "Alpha" }), projectNumber: 1 });

			update({ project: makeProject({ name: "Beta" }), projectNumber: 2 });

			await waitFor(() => expect(callbacks.onSwitchComplete).toHaveBeenCalled(), { timeout: EXIT_TIMEOUT_MS });
			expect(screen.getByRole("dialog", { name: "Beta" })).toBeInTheDocument();
			expect(screen.getByText("2 / 3")).toBeInTheDocument();
		});
	});
});
