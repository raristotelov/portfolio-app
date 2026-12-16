import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
	KEY_ARROW_LEFT,
	KEY_ARROW_RIGHT,
	KEY_ESCAPE,
	PROJECT_PHOTO_CLOSE_LABEL,
	PROJECT_PHOTO_NEXT_LABEL,
	PROJECT_PHOTO_PREVIOUS_LABEL,
} from "@/constants/projects";
import ProjectPhotoZoom from "./ProjectPhotoZoom";

const GALLERY = [
	{ src: "/projects/main.jpg", label: "Main" },
	{ src: "/projects/terminal.jpg", label: "Terminal" },
	{ src: "/projects/voice.jpg", label: "Voice" },
];
const LAST_INDEX = GALLERY.length - 1;

describe("ProjectPhotoZoom", () => {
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
