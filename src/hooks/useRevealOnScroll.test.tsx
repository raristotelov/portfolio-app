import { act, render, screen } from "@testing-library/react";
import { REDUCED_MOTION_QUERY, SCROLL_REVEAL_ROOT_MARGIN, SCROLL_REVEAL_STAGGER_MS, SCROLL_REVEAL_THRESHOLD } from "@/constants/scrollReveal";
import { useRevealOnScroll } from "./useRevealOnScroll";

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

	trigger(isIntersecting: boolean) {
		this.callback([{ isIntersecting } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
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

function nextFrame() {
	return act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
}

describe("useRevealOnScroll", () => {
	afterEach(() => {
		Reflect.deleteProperty(window, "IntersectionObserver");
		Reflect.deleteProperty(window, "matchMedia");
		MockIntersectionObserver.instances = [];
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
			expect(MockIntersectionObserver.instances[0].options).toEqual({
				threshold: SCROLL_REVEAL_THRESHOLD,
				rootMargin: SCROLL_REVEAL_ROOT_MARGIN,
			});
		});

		it("observes the card element once", () => {
			render(<Harness />);

			const [observer] = MockIntersectionObserver.instances;

			expect(observer.observe).toHaveBeenCalledTimes(1);
			expect(observer.observe).toHaveBeenCalledWith(screen.getByTestId("card"));
		});

		it("stays idle until the observer reports", () => {
			render(<Harness />);

			expect(screen.getByTestId("card")).toHaveAttribute("data-reveal", "idle");
		});

		it("hides the card when it is not intersecting", () => {
			render(<Harness />);

			act(() => MockIntersectionObserver.instances[0].trigger(false));

			expect(screen.getByTestId("card")).toHaveAttribute("data-reveal", "hidden");
		});

		it("reveals the card when it becomes intersecting", () => {
			render(<Harness />);

			act(() => MockIntersectionObserver.instances[0].trigger(false));
			act(() => MockIntersectionObserver.instances[0].trigger(true));

			expect(screen.getByTestId("card")).toHaveAttribute("data-reveal", "revealed");
		});

		it("leaves a card that is already visible on the first report idle so it does not replay the animation", () => {
			render(<Harness />);

			act(() => MockIntersectionObserver.instances[0].trigger(true));

			expect(screen.getByTestId("card")).toHaveAttribute("data-reveal", "idle");
		});

		it("disconnects the observer after the reveal", () => {
			render(<Harness />);

			act(() => MockIntersectionObserver.instances[0].trigger(true));

			expect(MockIntersectionObserver.instances[0].disconnect).toHaveBeenCalledTimes(1);
		});

		it("does not disconnect while the card is still hidden", () => {
			render(<Harness />);

			act(() => MockIntersectionObserver.instances[0].trigger(false));

			expect(MockIntersectionObserver.instances[0].disconnect).not.toHaveBeenCalled();
		});

		it("stays revealed when a later report says it is not intersecting", () => {
			render(<Harness />);

			act(() => MockIntersectionObserver.instances[0].trigger(false));
			act(() => MockIntersectionObserver.instances[0].trigger(true));
			act(() => MockIntersectionObserver.instances[0].trigger(false));

			expect(screen.getByTestId("card")).toHaveAttribute("data-reveal", "revealed");
		});

		it("disconnects the observer on unmount", () => {
			const { unmount } = render(<Harness />);

			unmount();

			expect(MockIntersectionObserver.instances[0].disconnect).toHaveBeenCalledTimes(1);
		});

		it("never creates a second observer", () => {
			const { rerender } = render(<Harness />);

			rerender(<Harness />);

			expect(MockIntersectionObserver.instances).toHaveLength(1);
		});

		it("staggers cards revealed in the same frame and does not delay a card revealed on its own", async () => {
			await nextFrame();

			render(
				<>
					<Harness testId="first" />

					<Harness testId="second" />

					<Harness testId="third" />
				</>,
			);

			const [first, second, third] = MockIntersectionObserver.instances;

			act(() => {
				first.trigger(false);
				second.trigger(false);
				third.trigger(false);
			});

			act(() => {
				first.trigger(true);
				second.trigger(true);
			});

			expect(screen.getByTestId("first")).toHaveAttribute("data-delay", "0");
			expect(screen.getByTestId("second")).toHaveAttribute("data-delay", String(SCROLL_REVEAL_STAGGER_MS));

			await nextFrame();

			act(() => third.trigger(true));

			expect(screen.getByTestId("third")).toHaveAttribute("data-reveal", "revealed");
			expect(screen.getByTestId("third")).toHaveAttribute("data-delay", "0");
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
