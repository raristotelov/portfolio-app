import { act, render, screen } from "@testing-library/react";
import Reveal from "./Reveal";

const CARD_HEIGHT = 400;
const BELOW_FOLD_GAP = 100;

class MockIntersectionObserver {
	static instances: MockIntersectionObserver[] = [];

	callback: IntersectionObserverCallback;

	observe = jest.fn();

	unobserve = jest.fn();

	disconnect = jest.fn();

	constructor(callback: IntersectionObserverCallback) {
		this.callback = callback;
		MockIntersectionObserver.instances.push(this);
	}

	trigger(isIntersecting: boolean) {
		const [target] = this.observe.mock.calls[0];

		const top = window.innerHeight + BELOW_FOLD_GAP;
		const entry = { target, isIntersecting, boundingClientRect: { top, bottom: top + CARD_HEIGHT } };

		this.callback([entry as unknown as IntersectionObserverEntry], this as unknown as IntersectionObserver);
	}
}

function getWrapper() {
	return screen.getByText("Content").parentElement;
}

describe("Reveal", () => {
	afterEach(() => {
		Reflect.deleteProperty(window, "IntersectionObserver");
		MockIntersectionObserver.instances = [];
	});

	it("renders its children", () => {
		render(<Reveal>Content</Reveal>);

		expect(screen.getByText("Content")).toBeInTheDocument();
	});

	it("stays idle when IntersectionObserver is unavailable", () => {
		render(
			<Reveal>
				<span>Content</span>
			</Reveal>,
		);

		expect(getWrapper()).toHaveAttribute("data-reveal", "idle");
	});

	describe("with IntersectionObserver support", () => {
		beforeEach(() => {
			MockIntersectionObserver.instances = [];

			Object.defineProperty(window, "IntersectionObserver", { configurable: true, writable: true, value: MockIntersectionObserver });
		});

		it("observes the wrapper element", () => {
			render(
				<Reveal>
					<span>Content</span>
				</Reveal>,
			);

			expect(MockIntersectionObserver.instances[0].observe).toHaveBeenCalledWith(getWrapper());
		});

		it("hides the wrapper while it is not intersecting", () => {
			render(
				<Reveal>
					<span>Content</span>
				</Reveal>,
			);

			act(() => MockIntersectionObserver.instances[0].trigger(false));

			expect(getWrapper()).toHaveAttribute("data-reveal", "hidden");
		});

		it("reveals the wrapper when it becomes intersecting", () => {
			render(
				<Reveal>
					<span>Content</span>
				</Reveal>,
			);

			act(() => MockIntersectionObserver.instances[0].trigger(true));

			expect(getWrapper()).toHaveAttribute("data-reveal", "revealed");
		});
	});
});
