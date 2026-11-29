import { SCROLL_REVEAL_ATTRIBUTE, SCROLL_REVEAL_FAILSAFE_MS, SCROLL_REVEAL_READY_ATTRIBUTE } from "@/constants/scrollReveal";
import { scrollRevealInitScript } from "./scrollRevealInitScript";

const originalIntersectionObserver = Object.getOwnPropertyDescriptor(window, "IntersectionObserver");

function runInitScript() {
	window.eval(scrollRevealInitScript);
}

function hasRevealAttribute() {
	return document.documentElement.hasAttribute(SCROLL_REVEAL_ATTRIBUTE);
}

describe("scrollRevealInitScript", () => {
	beforeEach(() => {
		document.documentElement.removeAttribute(SCROLL_REVEAL_ATTRIBUTE);
	});

	afterEach(() => {
		document.documentElement.removeAttribute(SCROLL_REVEAL_ATTRIBUTE);
		document.documentElement.removeAttribute(SCROLL_REVEAL_READY_ATTRIBUTE);

		if (originalIntersectionObserver) {
			Object.defineProperty(window, "IntersectionObserver", originalIntersectionObserver);
		} else {
			Reflect.deleteProperty(window, "IntersectionObserver");
		}
	});

	it("sets the attribute when IntersectionObserver exists", () => {
		Object.defineProperty(window, "IntersectionObserver", { configurable: true, writable: true, value: jest.fn() });

		runInitScript();

		expect(hasRevealAttribute()).toBe(true);
	});

	it("does not set the attribute when IntersectionObserver is missing", () => {
		Reflect.deleteProperty(window, "IntersectionObserver");

		runInitScript();

		expect(hasRevealAttribute()).toBe(false);
	});

	it("does not throw when IntersectionObserver is missing", () => {
		Reflect.deleteProperty(window, "IntersectionObserver");

		expect(() => runInitScript()).not.toThrow();
	});

	describe("failsafe", () => {
		beforeEach(() => {
			jest.useFakeTimers();
			Object.defineProperty(window, "IntersectionObserver", { configurable: true, writable: true, value: jest.fn() });
		});

		afterEach(() => {
			jest.useRealTimers();
		});

		it("removes the attribute when the app has not become ready in time", () => {
			runInitScript();

			jest.advanceTimersByTime(SCROLL_REVEAL_FAILSAFE_MS);

			expect(hasRevealAttribute()).toBe(false);
		});

		it("keeps the attribute until the failsafe time has passed", () => {
			runInitScript();

			jest.advanceTimersByTime(SCROLL_REVEAL_FAILSAFE_MS - 1);

			expect(hasRevealAttribute()).toBe(true);
		});

		it("keeps the attribute when the app became ready in time", () => {
			runInitScript();

			document.documentElement.setAttribute(SCROLL_REVEAL_READY_ATTRIBUTE, "");

			jest.advanceTimersByTime(SCROLL_REVEAL_FAILSAFE_MS);

			expect(hasRevealAttribute()).toBe(true);
		});
	});
});
