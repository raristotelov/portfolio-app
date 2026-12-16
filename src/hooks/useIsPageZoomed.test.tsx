import { render, screen } from "@testing-library/react";
import { installVisualViewport } from "@/components/features/Projects/projectsTestUtils";
import { useIsPageZoomed } from "./useIsPageZoomed";

function Probe() {
	return <p>{useIsPageZoomed() ? "zoomed" : "not zoomed"}</p>;
}

describe("useIsPageZoomed", () => {
	let viewport: ReturnType<typeof installVisualViewport> | null = null;

	afterEach(() => {
		viewport?.restore();
		viewport = null;
	});

	it("follows the pinch zoom of the page", () => {
		viewport = installVisualViewport();
		render(<Probe />);

		expect(screen.getByText("not zoomed")).toBeInTheDocument();

		viewport.setScale(2);

		expect(screen.getByText("zoomed")).toBeInTheDocument();

		viewport.setScale(1);

		expect(screen.getByText("not zoomed")).toBeInTheDocument();
	});

	it("ignores a rounding difference in the scale", () => {
		viewport = installVisualViewport();
		render(<Probe />);

		viewport.setScale(1.001);

		expect(screen.getByText("not zoomed")).toBeInTheDocument();
	});

	it("is not zoomed when the browser has no visual viewport", () => {
		render(<Probe />);

		expect(screen.getByText("not zoomed")).toBeInTheDocument();
	});
});
