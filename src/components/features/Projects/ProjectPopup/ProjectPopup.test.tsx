import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
	PROJECT_CLOSE_LABEL,
	PROJECT_LINK_LABELS,
	PROJECT_PHOTO_EXPAND_LABEL,
	PROJECT_PHOTO_NEXT_LABEL,
	PROJECT_PHOTO_ZOOM_QUERY,
	PROJECT_READ_MORE_LABEL,
	PROJECT_SHOW_LESS_LABEL,
	PROJECTS_NEW_TAB_HINT_ID,
} from "@/constants/projects";
import { TEXT_CLAMP_TOLERANCE_PX } from "@/constants/testimonials";
import { CLAMPED_TEXT, fireTransitionEnd, stubTextMeasurement, UNCLAMPED_TEXT, type TextMetrics } from "../../Testimonials/testimonialsTestUtils";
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
		alwaysShowReadMore?: boolean;
	}

	function renderPopup(project: Project, { metrics = UNCLAMPED_TEXT, onClose = jest.fn(), isCompact, alwaysShowReadMore }: RenderOptions = {}) {
		restoreTextMeasurement = stubTextMeasurement(metrics);

		return render(
			<ProjectPopup project={project} titleId={TITLE_ID} isCompact={isCompact} alwaysShowReadMore={alwaysShowReadMore} onClose={onClose} />,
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
		it("shows every technology in order, with no overflow chip", () => {
			renderPopup(makeProject({ stack: SIX_ITEM_STACK }));

			expect(getStackChips().map((chip) => chip.textContent)).toEqual(SIX_ITEM_STACK);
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

	describe("photo zoom", () => {
		function installZoomMedia(matches: boolean) {
			Object.defineProperty(window, "matchMedia", {
				configurable: true,
				writable: true,
				value: (query: string) => ({
					matches: matches && query === PROJECT_PHOTO_ZOOM_QUERY,
					addEventListener: jest.fn(),
					removeEventListener: jest.fn(),
				}),
			});
		}

		function getZoom() {
			return screen.getByRole("dialog", { name: "Console photos" });
		}

		afterEach(() => {
			Reflect.deleteProperty(window, "matchMedia");
		});

		it("offers no zoom on screens where the photo would not get larger", () => {
			installZoomMedia(false);
			renderPopup(makeProject({ screenshots: GALLERY }));

			expect(screen.queryByRole("button", { name: PROJECT_PHOTO_EXPAND_LABEL })).not.toBeInTheDocument();
		});

		it("offers no zoom when the project has no screenshots", () => {
			installZoomMedia(true);
			renderPopup(makeProject({ screenshots: [] }));

			expect(screen.queryByRole("button", { name: PROJECT_PHOTO_EXPAND_LABEL })).not.toBeInTheDocument();
		});

		it("opens on the photo selected in the popup", async () => {
			installZoomMedia(true);
			renderPopup(makeProject({ name: "Console", screenshots: GALLERY }));
			await userEvent.click(screen.getByRole("button", { name: "Show Terminal screenshot" }));

			await userEvent.click(screen.getByRole("button", { name: PROJECT_PHOTO_EXPAND_LABEL }));

			expect(within(getZoom()).getByText("2 / 3")).toBeInTheDocument();
		});

		it("returns to the popup on the photo last viewed, with focus on the zoom button", async () => {
			installZoomMedia(true);
			renderPopup(makeProject({ name: "Console", screenshots: GALLERY }));
			await userEvent.click(screen.getByRole("button", { name: PROJECT_PHOTO_EXPAND_LABEL }));

			await userEvent.click(within(getZoom()).getByRole("button", { name: PROJECT_PHOTO_NEXT_LABEL }));
			await userEvent.keyboard("{Escape}");

			await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
			expect(screen.getByText("2/3")).toBeInTheDocument();
			expect(screen.getByRole("button", { name: PROJECT_PHOTO_EXPAND_LABEL })).toHaveFocus();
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

	describe("read more button", () => {
		it("is hidden when the description fits, however many technologies there are", () => {
			renderPopup(makeProject({ stack: SIX_ITEM_STACK }), { metrics: UNCLAMPED_TEXT });

			expect(screen.queryByRole("button", { name: PROJECT_READ_MORE_LABEL })).not.toBeInTheDocument();
		});

		it("is shown collapsed when the description is clamped", () => {
			renderPopup(makeProject(), { metrics: CLAMPED_TEXT });

			expect(screen.getByRole("button", { name: PROJECT_READ_MORE_LABEL })).toHaveAttribute("aria-expanded", "false");
			expect(screen.queryByRole("button", { name: PROJECT_SHOW_LESS_LABEL })).not.toBeInTheDocument();
		});

		it("is shown when always requested even though the description fits", () => {
			renderPopup(makeProject(), { metrics: UNCLAMPED_TEXT, alwaysShowReadMore: true });

			expect(screen.getByRole("button", { name: PROJECT_READ_MORE_LABEL })).toBeInTheDocument();
		});

		it("points to the description it controls", () => {
			renderPopup(makeProject({ description: "Full description text." }), { metrics: CLAMPED_TEXT });

			expect(screen.getByRole("button", { name: PROJECT_READ_MORE_LABEL })).toHaveAttribute(
				"aria-controls",
				screen.getByText("Full description text.").id,
			);
		});

		it("expands the description to its full height when clicked", async () => {
			renderPopup(makeProject({ description: "Full description text." }), { metrics: CLAMPED_TEXT });

			await userEvent.click(screen.getByRole("button", { name: PROJECT_READ_MORE_LABEL }));

			expect(screen.getByRole("button", { name: PROJECT_SHOW_LESS_LABEL })).toHaveAttribute("aria-expanded", "true");
			expect(screen.getByText("Full description text.")).toHaveStyle({ height: `${CLAMPED_TEXT.scrollHeight + TEXT_CLAMP_TOLERANCE_PX}px` });
		});

		it("keeps focus on the button after expanding", async () => {
			renderPopup(makeProject(), { metrics: CLAMPED_TEXT });

			await userEvent.click(screen.getByRole("button", { name: PROJECT_READ_MORE_LABEL }));

			expect(screen.getByRole("button", { name: PROJECT_SHOW_LESS_LABEL })).toHaveFocus();
		});

		it("collapses the description when Show less is clicked", async () => {
			renderPopup(makeProject({ description: "Full description text." }), { metrics: CLAMPED_TEXT });
			await userEvent.click(screen.getByRole("button", { name: PROJECT_READ_MORE_LABEL }));

			await userEvent.click(screen.getByRole("button", { name: PROJECT_SHOW_LESS_LABEL }));

			expect(screen.getByRole("button", { name: PROJECT_READ_MORE_LABEL })).toHaveAttribute("aria-expanded", "false");
			expect(screen.getByText("Full description text.").style.height).toBe("");
		});

		it("clamps the text again only once the collapse has finished", async () => {
			renderPopup(makeProject({ description: "Full description text." }), { metrics: CLAMPED_TEXT });
			await userEvent.click(screen.getByRole("button", { name: PROJECT_READ_MORE_LABEL }));
			await userEvent.click(screen.getByRole("button", { name: PROJECT_SHOW_LESS_LABEL }));
			const description = screen.getByText("Full description text.");

			expect(description).toHaveClass("descriptionExpanded");

			fireTransitionEnd(description, "height");

			expect(description).not.toHaveClass("descriptionExpanded");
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

		it("holds the screenshots, the details and the Read more button in the scrolling content", () => {
			renderPopup(makeProject({ name: "Console", screenshots: GALLERY }), { metrics: CLAMPED_TEXT });
			const content = getScrollingContent(screen.getByRole("button", { name: PROJECT_CLOSE_LABEL }));

			expect(content).toContainElement(screen.getByRole("heading", { name: "Console" }));
			expect(content).toContainElement(screen.getByRole("button", { name: "Show Terminal screenshot" }));
			expect(content).toContainElement(screen.getByRole("button", { name: PROJECT_READ_MORE_LABEL }));
		});
	});
});
