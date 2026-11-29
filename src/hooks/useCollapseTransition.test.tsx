import { act, render, screen } from "@testing-library/react";
import { fireTransitionEnd } from "@/components/features/Testimonials/testimonialsTestUtils";
import { REDUCED_MOTION_QUERY } from "@/constants/scrollReveal";
import { COLLAPSE_TRANSITION_FALLBACK_MS, COLLAPSE_TRANSITION_PROPERTY } from "@/constants/testimonials";
import { useCollapseTransition } from "./useCollapseTransition";

const CARD_ID = "card-id";

interface ProbeProps {
	isCollapsing: boolean;
	onCollapseEnd: (id: string) => void;
}

function Probe({ isCollapsing, onCollapseEnd }: ProbeProps) {
	const { handleTransitionEnd } = useCollapseTransition(CARD_ID, isCollapsing, onCollapseEnd);

	return (
		<div data-testid="probe" onTransitionEnd={handleTransitionEnd}>
			<span data-testid="child" />
		</div>
	);
}

function mockReducedMotion(matches: boolean) {
	window.matchMedia = jest.fn((query: string) => ({ matches: matches && query === REDUCED_MOTION_QUERY })) as unknown as typeof window.matchMedia;
}

describe("useCollapseTransition", () => {
	const originalMatchMedia = window.matchMedia;

	beforeEach(() => {
		jest.useFakeTimers();
		mockReducedMotion(false);
	});

	afterEach(() => {
		jest.useRealTimers();
		window.matchMedia = originalMatchMedia;
	});

	it("finishes the collapse when the height transition ends", () => {
		const onCollapseEnd = jest.fn();
		render(<Probe isCollapsing onCollapseEnd={onCollapseEnd} />);

		fireTransitionEnd(screen.getByTestId("probe"), COLLAPSE_TRANSITION_PROPERTY);

		expect(onCollapseEnd).toHaveBeenCalledWith(CARD_ID);
	});

	it("ignores the end of a transition on another property", () => {
		const onCollapseEnd = jest.fn();
		render(<Probe isCollapsing onCollapseEnd={onCollapseEnd} />);

		fireTransitionEnd(screen.getByTestId("probe"), "opacity");

		expect(onCollapseEnd).not.toHaveBeenCalled();
	});

	it("ignores a transition that ends on a descendant", () => {
		const onCollapseEnd = jest.fn();
		render(<Probe isCollapsing onCollapseEnd={onCollapseEnd} />);

		fireTransitionEnd(screen.getByTestId("child"), COLLAPSE_TRANSITION_PROPERTY);

		expect(onCollapseEnd).not.toHaveBeenCalled();
	});

	it("finishes the collapse after the fallback delay when no transition event arrives", () => {
		const onCollapseEnd = jest.fn();
		render(<Probe isCollapsing onCollapseEnd={onCollapseEnd} />);

		act(() => {
			jest.advanceTimersByTime(COLLAPSE_TRANSITION_FALLBACK_MS - 1);
		});

		expect(onCollapseEnd).not.toHaveBeenCalled();

		act(() => {
			jest.advanceTimersByTime(1);
		});

		expect(onCollapseEnd).toHaveBeenCalledWith(CARD_ID);
	});

	it("finishes the collapse immediately when reduced motion is preferred", () => {
		mockReducedMotion(true);
		const onCollapseEnd = jest.fn();
		render(<Probe isCollapsing onCollapseEnd={onCollapseEnd} />);

		act(() => {
			jest.advanceTimersByTime(0);
		});

		expect(onCollapseEnd).toHaveBeenCalledWith(CARD_ID);
	});

	it("does not start the fallback timer while not collapsing", () => {
		const onCollapseEnd = jest.fn();
		render(<Probe isCollapsing={false} onCollapseEnd={onCollapseEnd} />);

		act(() => {
			jest.advanceTimersByTime(COLLAPSE_TRANSITION_FALLBACK_MS * 2);
		});

		expect(onCollapseEnd).not.toHaveBeenCalled();
	});

	it("cancels the fallback timer when the collapse is interrupted", () => {
		const onCollapseEnd = jest.fn();
		const { rerender } = render(<Probe isCollapsing onCollapseEnd={onCollapseEnd} />);

		rerender(<Probe isCollapsing={false} onCollapseEnd={onCollapseEnd} />);
		act(() => {
			jest.advanceTimersByTime(COLLAPSE_TRANSITION_FALLBACK_MS * 2);
		});

		expect(onCollapseEnd).not.toHaveBeenCalled();
	});

	it("cancels the fallback timer on unmount", () => {
		const onCollapseEnd = jest.fn();
		const { unmount } = render(<Probe isCollapsing onCollapseEnd={onCollapseEnd} />);

		unmount();
		act(() => {
			jest.advanceTimersByTime(COLLAPSE_TRANSITION_FALLBACK_MS * 2);
		});

		expect(onCollapseEnd).not.toHaveBeenCalled();
	});
});
