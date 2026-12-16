import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
	KEY_ARROW_LEFT,
	KEY_ARROW_RIGHT,
	KEY_ESCAPE,
	PROJECT_PHOTO_CLOSE_LABEL,
	PROJECT_PHOTO_NEXT_LABEL,
	PROJECT_PHOTO_PREVIOUS_LABEL,
	PROJECT_PHOTO_PULL_CLOSE_PX,
	PROJECT_PHOTO_SETTLE_MS,
} from "@/constants/projects";
import { installElementScroll, installPointerEventShim, installVisualViewport, pullDown } from "../projectsTestUtils";
import ProjectPhotoZoom from "./ProjectPhotoZoom";

const GALLERY = [
	{ src: "/projects/main.jpg", label: "Main" },
	{ src: "/projects/terminal.jpg", label: "Terminal" },
	{ src: "/projects/voice.jpg", label: "Voice" },
];
const LAST_INDEX = GALLERY.length - 1;

const STRIP_WIDTH_PX = 400;
const SLOW_PULL_MS = 1000;
const PULL_SETTLE_MS = 100;

describe("ProjectPhotoZoom", () => {
	let photoScroll: ReturnType<typeof installElementScroll>;

	interface SetupOptions {
		activeIndex?: number;
		isOpen?: boolean;
		screenshots?: typeof GALLERY;
	}

	function setup({ activeIndex = 0, isOpen = true, screenshots = GALLERY }: SetupOptions = {}) {
		const onSelect = jest.fn();
		const onClose = jest.fn();

		render(
			<ProjectPhotoZoom
				projectName="Console"
				screenshots={screenshots}
				activeIndex={activeIndex}
				isOpen={isOpen}
				onSelect={onSelect}
				onClose={onClose}
			/>,
		);

		return { onSelect, onClose };
	}

	beforeEach(() => {
		photoScroll = installElementScroll();
		jest.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(STRIP_WIDTH_PX);
	});

	afterEach(() => {
		photoScroll.restore();
		jest.restoreAllMocks();
		jest.useRealTimers();
	});

	function getStrip() {
		const strip = screen.getByRole("dialog").querySelector("[data-locked]");

		if (!(strip instanceof HTMLElement)) {
			throw new Error("Photo strip not rendered");
		}

		return strip;
	}

	function scrollStripTo(scrollLeft: number) {
		const strip = getStrip();

		strip.scrollLeft = scrollLeft;
		fireEvent.scroll(strip);
	}

	it("opens straight on the active photo", () => {
		setup({ activeIndex: 2 });

		expect(photoScroll.scrollTo).toHaveBeenCalledWith({ left: 2 * STRIP_WIDTH_PX, behavior: "instant" });
	});

	it("selects the photo a swipe settles on, once it stops moving", () => {
		jest.useFakeTimers();
		const { onSelect } = setup();

		scrollStripTo(STRIP_WIDTH_PX * 0.6);
		act(() => jest.advanceTimersByTime(PROJECT_PHOTO_SETTLE_MS - 1));
		scrollStripTo(STRIP_WIDTH_PX);

		expect(onSelect).not.toHaveBeenCalled();

		act(() => jest.advanceTimersByTime(PROJECT_PHOTO_SETTLE_MS));

		expect(onSelect.mock.calls).toEqual([[1]]);
	});

	it("keeps the photo when a swipe springs back", () => {
		jest.useFakeTimers();
		const { onSelect } = setup();

		scrollStripTo(STRIP_WIDTH_PX * 0.2);
		scrollStripTo(0);
		act(() => jest.advanceTimersByTime(PROJECT_PHOTO_SETTLE_MS));

		expect(onSelect).not.toHaveBeenCalled();
	});

	it("stops swiping between photos while the page is pinch-zoomed", () => {
		const viewport = installVisualViewport();
		setup();

		expect(getStrip()).toHaveAttribute("data-locked", "false");

		viewport.setScale(2);

		expect(getStrip()).toHaveAttribute("data-locked", "true");

		viewport.restore();
	});

	describe("pulling the photo down", () => {
		let restorePointerEvent: () => void;

		beforeEach(() => {
			restorePointerEvent = installPointerEventShim();
		});

		afterEach(() => {
			restorePointerEvent();
		});

		it("closes after a pull beyond the threshold", async () => {
			const { onClose } = setup();

			await pullDown(getStrip(), PROJECT_PHOTO_PULL_CLOSE_PX + 1, SLOW_PULL_MS);

			await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
		});

		it("stays open after a short slow pull", async () => {
			const { onClose } = setup();

			await pullDown(getStrip(), PROJECT_PHOTO_PULL_CLOSE_PX / 2, SLOW_PULL_MS);
			await act(() => new Promise((resolve) => setTimeout(resolve, PULL_SETTLE_MS)));

			expect(onClose).not.toHaveBeenCalled();
		});

		it("does not close by pulling while the page is pinch-zoomed", async () => {
			const viewport = installVisualViewport();
			const { onClose } = setup();

			viewport.setScale(2);
			await pullDown(getStrip(), PROJECT_PHOTO_PULL_CLOSE_PX * 2, SLOW_PULL_MS);
			await act(() => new Promise((resolve) => setTimeout(resolve, PULL_SETTLE_MS)));

			expect(onClose).not.toHaveBeenCalled();

			viewport.restore();
		});
	});

	it("renders nothing while closed", () => {
		setup({ isOpen: false });

		expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
	});

	it("opens as a dialog named after the project", () => {
		setup();

		expect(screen.getByRole("dialog", { name: "Console photos" })).toHaveAttribute("aria-modal", "true");
	});

	it("describes only the active photo and shows its position", () => {
		setup({ activeIndex: 1 });

		expect(screen.getAllByRole("img").map((image) => image.getAttribute("alt"))).toEqual(["Console — Terminal"]);
		expect(screen.getByText("2 / 3")).toBeInTheDocument();
	});

	it("moves between photos with the buttons", async () => {
		const { onSelect } = setup({ activeIndex: 1 });

		await userEvent.click(screen.getByRole("button", { name: PROJECT_PHOTO_NEXT_LABEL }));
		await userEvent.click(screen.getByRole("button", { name: PROJECT_PHOTO_PREVIOUS_LABEL }));

		expect(onSelect.mock.calls).toEqual([[2], [0]]);
	});

	it("moves between photos with the arrow keys", () => {
		const { onSelect } = setup({ activeIndex: 1 });

		fireEvent.keyDown(document, { key: KEY_ARROW_RIGHT });
		fireEvent.keyDown(document, { key: KEY_ARROW_LEFT });

		expect(onSelect.mock.calls).toEqual([[2], [0]]);
	});

	it("stops at the first photo", () => {
		const { onSelect } = setup({ activeIndex: 0 });

		fireEvent.keyDown(document, { key: KEY_ARROW_LEFT });

		expect(screen.getByRole("button", { name: PROJECT_PHOTO_PREVIOUS_LABEL })).toBeDisabled();
		expect(onSelect).not.toHaveBeenCalled();
	});

	it("stops at the last photo", () => {
		const { onSelect } = setup({ activeIndex: LAST_INDEX });

		fireEvent.keyDown(document, { key: KEY_ARROW_RIGHT });

		expect(screen.getByRole("button", { name: PROJECT_PHOTO_NEXT_LABEL })).toBeDisabled();
		expect(onSelect).not.toHaveBeenCalled();
	});

	it("closes with the close button", async () => {
		const { onClose } = setup();

		await userEvent.click(screen.getByRole("button", { name: PROJECT_PHOTO_CLOSE_LABEL }));

		expect(onClose).toHaveBeenCalledTimes(1);
	});

	it("closes with Escape", () => {
		const { onClose } = setup();

		fireEvent.keyDown(document, { key: KEY_ESCAPE });

		expect(onClose).toHaveBeenCalledTimes(1);
	});

	it("closes when the area around the photo is clicked, but not the photo", async () => {
		const { onClose } = setup();
		const backdrop = screen.getByRole("dialog").firstElementChild;

		await userEvent.click(screen.getByRole("img"));

		expect(onClose).not.toHaveBeenCalled();

		if (!backdrop) {
			throw new Error("Backdrop not rendered");
		}

		await userEvent.click(backdrop);

		expect(onClose).toHaveBeenCalledTimes(1);
	});

	it("shows no arrows or position for a single photo", () => {
		setup({ screenshots: GALLERY.slice(0, 1) });

		expect(screen.queryByRole("button", { name: PROJECT_PHOTO_NEXT_LABEL })).not.toBeInTheDocument();
		expect(screen.queryByRole("button", { name: PROJECT_PHOTO_PREVIOUS_LABEL })).not.toBeInTheDocument();
		expect(screen.queryByText("1 / 1")).not.toBeInTheDocument();
	});
});
