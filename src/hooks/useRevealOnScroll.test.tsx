import { act, render, screen } from "@testing-library/react";
import {
	REDUCED_MOTION_QUERY,
	SCROLL_REVEAL_MAX_STAGGER_STEPS,
	SCROLL_REVEAL_READY_ATTRIBUTE,
	SCROLL_REVEAL_ROOT_MARGIN,
	SCROLL_REVEAL_STAGGER_MS,
	SCROLL_REVEAL_THRESHOLD,
} from "@/constants/scrollReveal";
import { useRevealOnScroll } from "./useRevealOnScroll";

interface Report {
	testId: string;
	isIntersecting: boolean;
	peeking?: boolean;
}

const CARD_HEIGHT = 400;
const BELOW_FOLD_GAP = 100;
const PEEK_HEIGHT = 50;

function belowFoldRect() {
	const top = window.innerHeight + BELOW_FOLD_GAP;

	return { top, bottom: top + CARD_HEIGHT };
}

function peekingRect() {
	const top = window.innerHeight - PEEK_HEIGHT;

	return { top, bottom: top + CARD_HEIGHT };
}

class MockIntersectionObserver {
	static instances: MockIntersectionObserver[] = [];

	callback: IntersectionObserverCallback;

	options: IntersectionObserverInit | undefined;

	observe = jest.fn();

	unobserve = jest.fn();

	disconnect = jest.fn();

	constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
		this.callback = callback;
		this.options = options;
		MockIntersectionObserver.instances.push(this);
	}

	deliver(entries: IntersectionObserverEntry[]) {
		this.callback(entries, this as unknown as IntersectionObserver);
	}
}

function installIntersectionObserver() {
	MockIntersectionObserver.instances = [];

	Object.defineProperty(window, "IntersectionObserver", { configurable: true, writable: true, value: MockIntersectionObserver });
}

function installMatchMedia(matchingQueries: string[]) {
	const matchMedia = jest.fn((query: string) => ({ matches: matchingQueries.includes(query), media: query }));

	Object.defineProperty(window, "matchMedia", { configurable: true, writable: true, value: matchMedia });

	return matchMedia;
}

function Harness({ testId = "card" }: { testId?: string }) {
	const { ref, status, revealDelayMs } = useRevealOnScroll<HTMLDivElement>();

	return <div ref={ref} data-testid={testId} data-reveal={status} data-delay={revealDelayMs} />;
}

function getObserver() {
	return MockIntersectionObserver.instances[0];
}

function report(...reports: Report[]) {
	const entries = reports.map(
		({ testId, isIntersecting, peeking = false }) =>
			({
				target: screen.getByTestId(testId),
				isIntersecting,
				boundingClientRect: peeking ? peekingRect() : belowFoldRect(),
			}) as unknown as IntersectionObserverEntry,
	);

	act(() => getObserver().deliver(entries));
}

function getDelays(testIds: string[]) {
	return testIds.map((testId) => Number(screen.getByTestId(testId).getAttribute("data-delay")));
}

describe("useRevealOnScroll", () => {
	afterEach(() => {
		Reflect.deleteProperty(window, "IntersectionObserver");
		Reflect.deleteProperty(window, "matchMedia");
		MockIntersectionObserver.instances = [];
		document.documentElement.removeAttribute(SCROLL_REVEAL_READY_ATTRIBUTE);
	});

	it("marks the page as ready on mount so the failsafe keeps the reveal", () => {
		render(<Harness />);

		expect(document.documentElement).toHaveAttribute(SCROLL_REVEAL_READY_ATTRIBUTE);
	});

	describe("without IntersectionObserver support", () => {
		it("keeps the card idle so it stays visible", () => {
			render(<Harness />);

			expect(screen.getByTestId("card")).toHaveAttribute("data-reveal", "idle");
		});
	});

	describe("with IntersectionObserver support", () => {
		beforeEach(() => {
			installIntersectionObserver();
		});

		it("creates one observer configured with the scroll reveal constants", () => {
			render(<Harness />);

			expect(MockIntersectionObserver.instances).toHaveLength(1);
			expect(getObserver().options).toEqual({
				threshold: SCROLL_REVEAL_THRESHOLD,
				rootMargin: SCROLL_REVEAL_ROOT_MARGIN,
			});
		});

		it("observes the card element once", () => {
			render(<Harness />);

			expect(getObserver().observe).toHaveBeenCalledTimes(1);
			expect(getObserver().observe).toHaveBeenCalledWith(screen.getByTestId("card"));
		});

		it("shares one observer between all cards", () => {
			render(
				<>
					<Harness testId="first" />

					<Harness testId="second" />

					<Harness testId="third" />
				</>,
			);

			expect(MockIntersectionObserver.instances).toHaveLength(1);
			expect(getObserver().observe).toHaveBeenCalledTimes(3);
		});

		it("stays idle until the observer reports", () => {
			render(<Harness />);

			expect(screen.getByTestId("card")).toHaveAttribute("data-reveal", "idle");
		});

		it("hides the card when it is not intersecting", () => {
			render(<Harness />);

			report({ testId: "card", isIntersecting: false });

			expect(screen.getByTestId("card")).toHaveAttribute("data-reveal", "hidden");
		});

		it("hides a card on its first report when it is fully below the fold", () => {
			render(<Harness />);

			report({ testId: "card", isIntersecting: false, peeking: false });

			expect(screen.getByTestId("card")).toHaveAttribute("data-reveal", "hidden");
		});

		it("reveals a card on its first report when only a strip of it is in the viewport", () => {
			render(<Harness />);

			report({ testId: "card", isIntersecting: false, peeking: true });

			expect(screen.getByTestId("card")).toHaveAttribute("data-reveal", "revealed");
		});

		it("keeps a card hidden when a later report is not intersecting even if a strip of it is in the viewport", () => {
			render(<Harness />);

			report({ testId: "card", isIntersecting: false, peeking: false });
			report({ testId: "card", isIntersecting: false, peeking: true });

			expect(screen.getByTestId("card")).toHaveAttribute("data-reveal", "hidden");
		});

		it("orders initially visible cards by document position together with intersecting ones", () => {
			render(
				<>
					<Harness testId="first" />

					<Harness testId="second" />

					<Harness testId="third" />
				</>,
			);

			report(
				{ testId: "third", isIntersecting: false, peeking: true },
				{ testId: "first", isIntersecting: true },
				{ testId: "second", isIntersecting: true },
			);

			expect(getDelays(["first", "second", "third"])).toEqual([0, SCROLL_REVEAL_STAGGER_MS, SCROLL_REVEAL_STAGGER_MS * 2]);
		});

		it("reveals the card when it becomes intersecting", () => {
			render(<Harness />);

			report({ testId: "card", isIntersecting: false });
			report({ testId: "card", isIntersecting: true });

			expect(screen.getByTestId("card")).toHaveAttribute("data-reveal", "revealed");
		});

		it("reveals a card that is already intersecting on the first report", () => {
			render(<Harness />);

			report({ testId: "card", isIntersecting: true });

			expect(screen.getByTestId("card")).toHaveAttribute("data-reveal", "revealed");
		});

		it("stops observing a card once it is revealed", () => {
			render(<Harness />);

			report({ testId: "card", isIntersecting: true });

			expect(getObserver().unobserve).toHaveBeenCalledWith(screen.getByTestId("card"));
		});

		it("disconnects the shared observer once every card is revealed", () => {
			render(<Harness />);

			report({ testId: "card", isIntersecting: true });

			expect(getObserver().disconnect).toHaveBeenCalledTimes(1);
		});

		it("keeps the shared observer while another card is still waiting", () => {
			render(
				<>
					<Harness testId="first" />

					<Harness testId="second" />
				</>,
			);

			report({ testId: "first", isIntersecting: true });

			expect(getObserver().disconnect).not.toHaveBeenCalled();
		});

		it("does not unobserve while the card is still hidden", () => {
			render(<Harness />);

			report({ testId: "card", isIntersecting: false });

			expect(getObserver().unobserve).not.toHaveBeenCalled();
			expect(getObserver().disconnect).not.toHaveBeenCalled();
		});

		it("stays revealed when a later report says it is not intersecting", () => {
			render(
				<>
					<Harness testId="card" />

					<Harness testId="other" />
				</>,
			);

			report({ testId: "card", isIntersecting: true });
			report({ testId: "card", isIntersecting: false });

			expect(screen.getByTestId("card")).toHaveAttribute("data-reveal", "revealed");
		});

		it("unobserves and disconnects on unmount", () => {
			const { unmount } = render(<Harness />);
			const element = screen.getByTestId("card");

			unmount();

			expect(getObserver().unobserve).toHaveBeenCalledWith(element);
			expect(getObserver().disconnect).toHaveBeenCalledTimes(1);
		});

		it("never creates a second observer on rerender", () => {
			const { rerender } = render(<Harness />);

			rerender(<Harness />);

			expect(MockIntersectionObserver.instances).toHaveLength(1);
		});

		it("staggers a batch by document position even when it is delivered out of order", () => {
			render(
				<>
					<Harness testId="first" />

					<Harness testId="second" />

					<Harness testId="third" />

					<Harness testId="fourth" />
				</>,
			);

			report(
				{ testId: "second", isIntersecting: true },
				{ testId: "fourth", isIntersecting: true },
				{ testId: "first", isIntersecting: true },
				{ testId: "third", isIntersecting: true },
			);

			expect(getDelays(["first", "second", "third", "fourth"])).toEqual([
				0,
				SCROLL_REVEAL_STAGGER_MS,
				SCROLL_REVEAL_STAGGER_MS * 2,
				SCROLL_REVEAL_STAGGER_MS * 3,
			]);
		});

		it("orders only the intersecting cards of a mixed batch", () => {
			render(
				<>
					<Harness testId="first" />

					<Harness testId="second" />

					<Harness testId="third" />
				</>,
			);

			report({ testId: "third", isIntersecting: true }, { testId: "second", isIntersecting: false }, { testId: "first", isIntersecting: true });

			expect(screen.getByTestId("second")).toHaveAttribute("data-reveal", "hidden");
			expect(getDelays(["first", "third"])).toEqual([0, SCROLL_REVEAL_STAGGER_MS]);
		});

		it("does not delay a card revealed in a later batch", () => {
			render(
				<>
					<Harness testId="first" />

					<Harness testId="second" />
				</>,
			);

			report({ testId: "first", isIntersecting: true });
			report({ testId: "second", isIntersecting: true });

			expect(getDelays(["first", "second"])).toEqual([0, 0]);
		});

		it("caps the stagger of a large batch at the maximum number of steps", () => {
			const testIds = Array.from({ length: SCROLL_REVEAL_MAX_STAGGER_STEPS + 3 }, (_, index) => `card-${index}`);

			render(
				<>
					{testIds.map((testId) => (
						<Harness key={testId} testId={testId} />
					))}
				</>,
			);

			report(...testIds.map((testId) => ({ testId, isIntersecting: true })));

			const delays = getDelays(testIds);

			expect(delays[SCROLL_REVEAL_MAX_STAGGER_STEPS]).toBe(SCROLL_REVEAL_MAX_STAGGER_STEPS * SCROLL_REVEAL_STAGGER_MS);
			expect(Math.max(...delays)).toBe(SCROLL_REVEAL_MAX_STAGGER_STEPS * SCROLL_REVEAL_STAGGER_MS);
		});
	});

	describe("with prefers-reduced-motion: reduce", () => {
		beforeEach(() => {
			installIntersectionObserver();
		});

		it("queries the reduced motion media query", () => {
			const matchMedia = installMatchMedia([REDUCED_MOTION_QUERY]);

			render(<Harness />);

			expect(matchMedia).toHaveBeenCalledWith(REDUCED_MOTION_QUERY);
		});

		it("does not create an observer", () => {
			installMatchMedia([REDUCED_MOTION_QUERY]);

			render(<Harness />);

			expect(MockIntersectionObserver.instances).toHaveLength(0);
		});

		it("keeps the card idle so it stays visible", () => {
			installMatchMedia([REDUCED_MOTION_QUERY]);

			render(<Harness />);

			expect(screen.getByTestId("card")).toHaveAttribute("data-reveal", "idle");
		});

		it("still observes when the user does not prefer reduced motion", () => {
			installMatchMedia([]);

			render(<Harness />);

			expect(MockIntersectionObserver.instances).toHaveLength(1);
		});
	});
});
