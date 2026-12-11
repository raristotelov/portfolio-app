import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
	PROJECT_CLOSE_LABEL,
	PROJECT_HIDE_DETAILS_LABEL,
	PROJECT_LINK_LABELS,
	PROJECT_MORE_DETAILS_LABEL,
	PROJECT_POPUP_STACK_LIMIT,
	PROJECTS_NEW_TAB_HINT_ID,
} from "@/constants/projects";
import { CLAMPED_TEXT, stubTextMeasurement, UNCLAMPED_TEXT, type TextMetrics } from "../../Testimonials/testimonialsTestUtils";
import { makeProject } from "../projectsTestUtils";
import type { Project } from "@/types/project";
import ProjectPopup from "./ProjectPopup";

const TITLE_ID = "popup-title";
const SIX_ITEM_STACK = ["One", "Two", "Three", "Four", "Five", "Six"];
const GALLERY = [
	{ src: "/projects/main.jpg", label: "Main" },
	{ src: "/projects/terminal.jpg", label: "Terminal" },
	{ src: "/projects/voice.jpg", label: "Voice" },
];

describe("ProjectPopup", () => {
	let restoreTextMeasurement: () => void;

	interface RenderOptions {
		metrics?: TextMetrics;
		onClose?: () => void;
		isCompact?: boolean;
		alwaysShowMoreDetails?: boolean;
	}

	function renderPopup(project: Project, { metrics = UNCLAMPED_TEXT, onClose = jest.fn(), isCompact, alwaysShowMoreDetails }: RenderOptions = {}) {
		restoreTextMeasurement = stubTextMeasurement(metrics);

		return render(
			<ProjectPopup
				project={project}
				titleId={TITLE_ID}
				isCompact={isCompact}
				alwaysShowMoreDetails={alwaysShowMoreDetails}
				onClose={onClose}
			/>,
		);
	}

	function getStackChips() {
		const [stack] = screen.getAllByRole("list");

		return within(stack).getAllByRole("listitem");
	}

	afterEach(() => {
		restoreTextMeasurement?.();
	});

	describe("content", () => {
		it("renders the project name as a heading carrying the title id", () => {
			renderPopup(makeProject({ name: "Console" }));

			expect(screen.getByRole("heading", { name: "Console" })).toHaveAttribute("id", TITLE_ID);
		});

		it("renders the project description", () => {
			renderPopup(makeProject({ description: "Native desktop assistant." }));

			expect(screen.getByText("Native desktop assistant.")).toBeInTheDocument();
		});

		it("calls onClose when the close button is clicked", async () => {
			const onClose = jest.fn();
			renderPopup(makeProject(), { onClose });

			await userEvent.click(screen.getByRole("button", { name: PROJECT_CLOSE_LABEL }));

			expect(onClose).toHaveBeenCalledTimes(1);
		});
	});

	describe("stack chips", () => {
		it("shows every chip and no overflow chip when the stack is within the limit", () => {
			const stack = ["One", "Two", "Three", "Four"];
			renderPopup(makeProject({ stack }));

			expect(getStackChips().map((chip) => chip.textContent)).toEqual(stack);
		});

		it("shows only the first chips plus a +N chip when the stack exceeds the limit", () => {
			renderPopup(makeProject({ stack: SIX_ITEM_STACK }));

			expect(getStackChips().map((chip) => chip.textContent)).toEqual([...SIX_ITEM_STACK.slice(0, PROJECT_POPUP_STACK_LIMIT), "+2"]);
		});

		it("counts a single hidden chip as +1", () => {
			renderPopup(makeProject({ stack: ["One", "Two", "Three", "Four", "Five"] }));

			expect(screen.getByText("+1")).toBeInTheDocument();
		});
	});

	describe("screenshots", () => {
		it("renders a single screenshot without thumbnails or counter", () => {
			renderPopup(makeProject({ screenshots: [{ src: "/projects/main.jpg", label: "Main" }] }));

			expect(screen.queryByRole("button", { name: /^Show .* screenshot$/ })).not.toBeInTheDocument();
			expect(screen.queryByText(/^\d+\/\d+$/)).not.toBeInTheDocument();
		});

		it("describes the active screenshot with the project name and its label", () => {
			renderPopup(makeProject({ name: "Console", screenshots: [{ src: "/projects/main.jpg", label: "Main" }] }));

			expect(screen.getByRole("img", { name: "Console — Main" })).toBeInTheDocument();
		});

		it("renders no image when the project has no screenshots", () => {
			const { container } = renderPopup(makeProject({ screenshots: [] }));

			expect(container.querySelector("img")).not.toBeInTheDocument();
		});

		it("renders one thumbnail button per screenshot when there are several", () => {
			renderPopup(makeProject({ screenshots: GALLERY }));

			expect(screen.getAllByRole("button", { name: /^Show .* screenshot$/ })).toHaveLength(GALLERY.length);
		});

		it("shows a 1/N counter initially", () => {
			renderPopup(makeProject({ screenshots: GALLERY }));

			expect(screen.getByText("1/3")).toBeInTheDocument();
		});

		it("marks the first thumbnail as pressed initially", () => {
			renderPopup(makeProject({ screenshots: GALLERY }));

			expect(screen.getByRole("button", { name: "Show Main screenshot" })).toHaveAttribute("aria-pressed", "true");
			expect(screen.getByRole("button", { name: "Show Terminal screenshot" })).toHaveAttribute("aria-pressed", "false");
		});

		it("updates the counter when a thumbnail is clicked", async () => {
			renderPopup(makeProject({ screenshots: GALLERY }));

			await userEvent.click(screen.getByRole("button", { name: "Show Voice screenshot" }));

			expect(screen.getByText("3/3")).toBeInTheDocument();
		});

		it("moves the pressed state to the clicked thumbnail", async () => {
			renderPopup(makeProject({ screenshots: GALLERY }));

			await userEvent.click(screen.getByRole("button", { name: "Show Terminal screenshot" }));

			expect(screen.getByRole("button", { name: "Show Terminal screenshot" })).toHaveAttribute("aria-pressed", "true");
			expect(screen.getByRole("button", { name: "Show Main screenshot" })).toHaveAttribute("aria-pressed", "false");
		});

		it("describes only the newly selected screenshot after a thumbnail click", async () => {
			renderPopup(makeProject({ name: "Console", screenshots: GALLERY }));

			await userEvent.click(screen.getByRole("button", { name: "Show Terminal screenshot" }));

			expect(screen.getByRole("img", { name: "Console — Terminal" })).toBeInTheDocument();
			expect(screen.queryByRole("img", { name: "Console — Main" })).not.toBeInTheDocument();
		});
	});

	describe("links", () => {
		it("renders only the links the project provides", () => {
			renderPopup(makeProject({ links: { live: "https://live.example", figma: "https://figma.example" } }));

			expect(screen.getByRole("link", { name: PROJECT_LINK_LABELS.live })).toHaveAttribute("href", "https://live.example");
			expect(screen.getByRole("link", { name: PROJECT_LINK_LABELS.figma })).toHaveAttribute("href", "https://figma.example");
			expect(screen.queryByRole("link", { name: PROJECT_LINK_LABELS.code })).not.toBeInTheDocument();
		});

		it("renders no links when the project has none", () => {
			renderPopup(makeProject({ links: {} }));

			expect(screen.queryAllByRole("link")).toHaveLength(0);
		});

		it("omits a link whose value is an empty string", () => {
			renderPopup(makeProject({ links: { live: "", code: "https://code.example" } }));

			expect(screen.queryByRole("link", { name: PROJECT_LINK_LABELS.live })).not.toBeInTheDocument();
			expect(screen.getByRole("link", { name: PROJECT_LINK_LABELS.code })).toBeInTheDocument();
		});

		it("opens links in a new tab without leaking the opener and points to the new-tab hint", () => {
			renderPopup(makeProject({ links: { live: "https://live.example", code: "https://code.example", figma: "https://figma.example" } }));

			screen.getAllByRole("link").forEach((link) => {
				expect(link).toHaveAttribute("target", "_blank");
				expect(link).toHaveAttribute("rel", "noopener noreferrer");
				expect(link).toHaveAttribute("aria-describedby", PROJECTS_NEW_TAB_HINT_ID);
			});
		});

		it("renders the links in live, code, design order", () => {
			renderPopup(makeProject({ links: { figma: "https://figma.example", code: "https://code.example", live: "https://live.example" } }));

			expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual([
				PROJECT_LINK_LABELS.live,
				PROJECT_LINK_LABELS.code,
				PROJECT_LINK_LABELS.figma,
			]);
		});
	});

	describe("more details button", () => {
		it("is hidden when the description fits and the stack is within the limit", () => {
			renderPopup(makeProject({ stack: ["One", "Two", "Three", "Four"] }), { metrics: UNCLAMPED_TEXT });

			expect(screen.queryByRole("button", { name: PROJECT_MORE_DETAILS_LABEL })).not.toBeInTheDocument();
		});

		it("is shown when the description is clamped", () => {
			renderPopup(makeProject({ stack: ["One"] }), { metrics: CLAMPED_TEXT });

			expect(screen.getByRole("button", { name: PROJECT_MORE_DETAILS_LABEL })).toBeInTheDocument();
		});

		it("is shown when the stack has more chips than the popup limit even if the description fits", () => {
			renderPopup(makeProject({ stack: SIX_ITEM_STACK }), { metrics: UNCLAMPED_TEXT });

			expect(screen.getByRole("button", { name: PROJECT_MORE_DETAILS_LABEL })).toBeInTheDocument();
		});

		it("starts collapsed", () => {
			renderPopup(makeProject(), { metrics: CLAMPED_TEXT });

			expect(screen.getByRole("button", { name: PROJECT_MORE_DETAILS_LABEL })).toHaveAttribute("aria-expanded", "false");
			expect(screen.queryByRole("button", { name: PROJECT_HIDE_DETAILS_LABEL })).not.toBeInTheDocument();
		});

		it("is shown when always requested even though the description fits and the stack is within the limit", () => {
			renderPopup(makeProject({ stack: ["One", "Two"] }), { metrics: UNCLAMPED_TEXT, alwaysShowMoreDetails: true });

			expect(screen.getByRole("button", { name: PROJECT_MORE_DETAILS_LABEL })).toBeInTheDocument();
		});

		it("is not forced when always showing is explicitly turned off", () => {
			renderPopup(makeProject({ stack: ["One", "Two"] }), { metrics: UNCLAMPED_TEXT, alwaysShowMoreDetails: false });

			expect(screen.queryByRole("button", { name: PROJECT_MORE_DETAILS_LABEL })).not.toBeInTheDocument();
		});
	});

	describe("compact mode", () => {
		function getPopupRoot(container: HTMLElement) {
			const root = container.firstElementChild;

			if (!(root instanceof HTMLElement)) {
				throw new Error("Popup not rendered");
			}

			return root;
		}

		it("is not compact by default", () => {
			const { container } = renderPopup(makeProject());

			expect(getPopupRoot(container)).toHaveAttribute("data-compact", "false");
		});

		it("marks the popup as compact when isCompact is set", () => {
			const { container } = renderPopup(makeProject(), { isCompact: true });

			expect(getPopupRoot(container)).toHaveAttribute("data-compact", "true");
		});

		it("keeps the content available in compact mode", () => {
			renderPopup(makeProject({ name: "Console", description: "Native desktop assistant." }), { isCompact: true });

			expect(screen.getByRole("heading", { name: "Console" })).toBeInTheDocument();
			expect(screen.getByText("Native desktop assistant.")).toBeInTheDocument();
		});
	});

	describe("details panel", () => {
		it("opens when More details is clicked", async () => {
			renderPopup(makeProject(), { metrics: CLAMPED_TEXT });

			await userEvent.click(screen.getByRole("button", { name: PROJECT_MORE_DETAILS_LABEL }));

			expect(screen.getByRole("button", { name: PROJECT_HIDE_DETAILS_LABEL })).toBeInTheDocument();
		});

		it("shows the full description and every chip in the panel", async () => {
			renderPopup(makeProject({ description: "Full description text.", stack: SIX_ITEM_STACK }), { metrics: CLAMPED_TEXT });

			await userEvent.click(screen.getByRole("button", { name: PROJECT_MORE_DETAILS_LABEL }));

			const panel = screen.getByRole("button", { name: PROJECT_HIDE_DETAILS_LABEL }).closest("[id]");

			if (!(panel instanceof HTMLElement)) {
				throw new Error("Details panel not rendered");
			}

			expect(within(panel).getByText("Full description text.")).toBeInTheDocument();
			expect(
				within(panel)
					.getAllByRole("listitem")
					.map((chip) => chip.textContent),
			).toEqual(SIX_ITEM_STACK);
		});

		it("links the toggle buttons to the panel they control", async () => {
			renderPopup(makeProject(), { metrics: CLAMPED_TEXT });
			const moreDetails = screen.getByRole("button", { name: PROJECT_MORE_DETAILS_LABEL });

			await userEvent.click(moreDetails);

			const hideDetails = screen.getByRole("button", { name: PROJECT_HIDE_DETAILS_LABEL });
			const panelId = hideDetails.getAttribute("aria-controls");

			expect(panelId).toBeTruthy();
			expect(moreDetails).toHaveAttribute("aria-controls", panelId);
			expect(document.getElementById(panelId ?? "")).toContainElement(hideDetails);
		});

		it("marks the underlying content inert and expanded while the panel is open", async () => {
			renderPopup(makeProject({ screenshots: GALLERY }), { metrics: CLAMPED_TEXT });
			const moreDetails = screen.getByRole("button", { name: PROJECT_MORE_DETAILS_LABEL });
			const thumbnail = screen.getByRole("button", { name: "Show Main screenshot" });

			await userEvent.click(moreDetails);

			expect(moreDetails).toHaveAttribute("aria-expanded", "true");
			expect(moreDetails.closest("[inert]")).not.toBeNull();
			expect(thumbnail.closest("[inert]")).not.toBeNull();
		});

		it("moves focus to Hide details when the panel opens", async () => {
			renderPopup(makeProject(), { metrics: CLAMPED_TEXT });

			await userEvent.click(screen.getByRole("button", { name: PROJECT_MORE_DETAILS_LABEL }));

			expect(screen.getByRole("button", { name: PROJECT_HIDE_DETAILS_LABEL })).toHaveFocus();
		});

		it("returns focus to More details when the panel is closed", async () => {
			renderPopup(makeProject(), { metrics: CLAMPED_TEXT });
			await userEvent.click(screen.getByRole("button", { name: PROJECT_MORE_DETAILS_LABEL }));

			await userEvent.click(screen.getByRole("button", { name: PROJECT_HIDE_DETAILS_LABEL }));

			expect(screen.getByRole("button", { name: PROJECT_MORE_DETAILS_LABEL })).toHaveFocus();
		});

		it("removes the panel and the inert state after it is closed", async () => {
			renderPopup(makeProject(), { metrics: CLAMPED_TEXT });
			await userEvent.click(screen.getByRole("button", { name: PROJECT_MORE_DETAILS_LABEL }));

			await userEvent.click(screen.getByRole("button", { name: PROJECT_HIDE_DETAILS_LABEL }));

			await waitFor(() => expect(screen.queryByRole("button", { name: PROJECT_HIDE_DETAILS_LABEL })).not.toBeInTheDocument());
			expect(screen.getByRole("button", { name: PROJECT_MORE_DETAILS_LABEL })).toHaveAttribute("aria-expanded", "false");
			expect(screen.getByRole("button", { name: PROJECT_MORE_DETAILS_LABEL }).closest("[inert]")).toBeNull();
		});

		it("does not move focus to More details on first render", () => {
			renderPopup(makeProject(), { metrics: CLAMPED_TEXT });

			expect(screen.getByRole("button", { name: PROJECT_MORE_DETAILS_LABEL })).not.toHaveFocus();
		});
	});

	describe("scrolling content", () => {
		function getScrollingContent(closeButton: HTMLElement) {
			const content = closeButton.parentElement?.firstElementChild;

			if (!(content instanceof HTMLElement)) {
				throw new Error("Scrolling content not rendered");
			}

			return content;
		}

		it("keeps the close button outside the content that scrolls", () => {
			renderPopup(makeProject());
			const closeButton = screen.getByRole("button", { name: PROJECT_CLOSE_LABEL });

			expect(getScrollingContent(closeButton)).not.toContainElement(closeButton);
		});

		it("holds the screenshots, the details and the More details button in the scrolling content", () => {
			renderPopup(makeProject({ name: "Console", screenshots: GALLERY }), { metrics: CLAMPED_TEXT });
			const content = getScrollingContent(screen.getByRole("button", { name: PROJECT_CLOSE_LABEL }));

			expect(content).toContainElement(screen.getByRole("heading", { name: "Console" }));
			expect(content).toContainElement(screen.getByRole("button", { name: "Show Terminal screenshot" }));
			expect(content).toContainElement(screen.getByRole("button", { name: PROJECT_MORE_DETAILS_LABEL }));
		});

		it("keeps the More details panel inside the scrolling content once opened", async () => {
			renderPopup(makeProject(), { metrics: CLAMPED_TEXT });
			const content = getScrollingContent(screen.getByRole("button", { name: PROJECT_CLOSE_LABEL }));

			await userEvent.click(screen.getByRole("button", { name: PROJECT_MORE_DETAILS_LABEL }));

			expect(content).toContainElement(screen.getByRole("button", { name: PROJECT_HIDE_DETAILS_LABEL }));
		});
	});
});
