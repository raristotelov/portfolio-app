import { act, render, screen } from "@testing-library/react";
import { TEXT_CLAMP_TOLERANCE_PX } from "@/constants/testimonials";
import {
	CLAMPED_TEXT,
	FakeResizeObserver,
	stubTextMeasurement,
	UNCLAMPED_TEXT,
	type TextMetrics,
} from "@/components/features/Testimonials/testimonialsTestUtils";
import { useIsTextClamped } from "./useIsTextClamped";

interface ProbeProps {
	isClampActive: boolean;
}

function Probe({ isClampActive }: ProbeProps) {
	const { ref, isClamped, fullHeight } = useIsTextClamped<HTMLParagraphElement>(isClampActive);

	return (
		<p ref={ref} data-testid="probe" data-clamped={isClamped} data-full-height={fullHeight}>
			text
		</p>
	);
}

describe("useIsTextClamped", () => {
	let restoreTextMeasurement: () => void;

	function setup(metrics: TextMetrics) {
		restoreTextMeasurement = stubTextMeasurement(metrics);
	}

	afterEach(() => {
		restoreTextMeasurement?.();
	});

	it("reports the text as clamped when its content is taller than the visible box", () => {
		setup(CLAMPED_TEXT);

		render(<Probe isClampActive />);

		expect(screen.getByTestId("probe")).toHaveAttribute("data-clamped", "true");
	});

	it("reports the text as not clamped when it fits", () => {
		setup(UNCLAMPED_TEXT);

		render(<Probe isClampActive />);

		expect(screen.getByTestId("probe")).toHaveAttribute("data-clamped", "false");
	});

	it("ignores an overflow within the rounding tolerance", () => {
		setup({ scrollHeight: UNCLAMPED_TEXT.clientHeight + TEXT_CLAMP_TOLERANCE_PX, clientHeight: UNCLAMPED_TEXT.clientHeight });

		render(<Probe isClampActive />);

		expect(screen.getByTestId("probe")).toHaveAttribute("data-clamped", "false");
	});

	it("reports an overflow just beyond the tolerance as clamped", () => {
		setup({ scrollHeight: UNCLAMPED_TEXT.clientHeight + TEXT_CLAMP_TOLERANCE_PX + 1, clientHeight: UNCLAMPED_TEXT.clientHeight });

		render(<Probe isClampActive />);

		expect(screen.getByTestId("probe")).toHaveAttribute("data-clamped", "true");
	});

	it("exposes the full content height", () => {
		setup(CLAMPED_TEXT);

		render(<Probe isClampActive />);

		expect(screen.getByTestId("probe")).toHaveAttribute("data-full-height", String(CLAMPED_TEXT.scrollHeight));
	});

	it("re-measures when the element is resized", () => {
		setup(UNCLAMPED_TEXT);
		render(<Probe isClampActive />);

		jest.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(CLAMPED_TEXT.scrollHeight);
		act(() => {
			FakeResizeObserver.instances.forEach((observer) => observer.trigger());
		});

		expect(screen.getByTestId("probe")).toHaveAttribute("data-clamped", "true");
	});

	it("does not report the text as clamped while the clamp is inactive", () => {
		setup(CLAMPED_TEXT);

		render(<Probe isClampActive={false} />);

		expect(screen.getByTestId("probe")).toHaveAttribute("data-clamped", "false");
	});

	it("raises the full height when the open text re-wraps and no longer fits", () => {
		setup(CLAMPED_TEXT);
		const { rerender } = render(<Probe isClampActive />);
		rerender(<Probe isClampActive={false} />);
		const rewrappedHeight = CLAMPED_TEXT.scrollHeight + 26;

		jest.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(rewrappedHeight);
		act(() => {
			FakeResizeObserver.instances.filter((observer) => !observer.disconnected).forEach((observer) => observer.trigger());
		});

		expect(screen.getByTestId("probe")).toHaveAttribute("data-full-height", String(rewrappedHeight));
	});

	it("keeps the full height while the open text still fits", () => {
		setup(CLAMPED_TEXT);
		const { rerender } = render(<Probe isClampActive />);
		const openHeight = CLAMPED_TEXT.scrollHeight + TEXT_CLAMP_TOLERANCE_PX;

		jest.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(openHeight);
		jest.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(openHeight);
		rerender(<Probe isClampActive={false} />);

		expect(screen.getByTestId("probe")).toHaveAttribute("data-full-height", String(CLAMPED_TEXT.scrollHeight));
	});

	it("disconnects the observer on unmount", () => {
		setup(CLAMPED_TEXT);
		const { unmount } = render(<Probe isClampActive />);

		unmount();

		expect(FakeResizeObserver.instances.every((observer) => observer.disconnected)).toBe(true);
	});

	it("leaves the text unclamped when ResizeObserver is unavailable", () => {
		setup(CLAMPED_TEXT);
		Reflect.deleteProperty(globalThis, "ResizeObserver");

		render(<Probe isClampActive />);

		expect(screen.getByTestId("probe")).toHaveAttribute("data-clamped", "false");
	});
});
