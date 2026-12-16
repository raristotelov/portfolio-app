import { act, render, screen } from "@testing-library/react";
import { useMediaQuery } from "./useMediaQuery";

const QUERY = "(min-width: 1280px)";

function Probe() {
	return <p>{useMediaQuery(QUERY) ? "matches" : "does not match"}</p>;
}

function installMatchMedia(initialMatches: boolean) {
	const listeners = new Set<() => void>();
	let matches = initialMatches;

	Object.defineProperty(window, "matchMedia", {
		configurable: true,
		writable: true,
		value: (query: string) => ({
			matches: query === QUERY && matches,
			addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
			removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
		}),
	});

	return {
		listeners,
		change(nextMatches: boolean) {
			matches = nextMatches;
			act(() => listeners.forEach((listener) => listener()));
		},
	};
}

describe("useMediaQuery", () => {
	afterEach(() => {
		Reflect.deleteProperty(window, "matchMedia");
	});

	it("reports whether the query matches", () => {
		installMatchMedia(true);

		render(<Probe />);

		expect(screen.getByText("matches")).toBeInTheDocument();
	});

	it("updates when the query starts or stops matching", () => {
		const media = installMatchMedia(false);
		render(<Probe />);

		expect(screen.getByText("does not match")).toBeInTheDocument();

		media.change(true);

		expect(screen.getByText("matches")).toBeInTheDocument();

		media.change(false);

		expect(screen.getByText("does not match")).toBeInTheDocument();
	});

	it("stops listening on unmount", () => {
		const media = installMatchMedia(true);
		const { unmount } = render(<Probe />);

		expect(media.listeners.size).toBe(1);

		unmount();

		expect(media.listeners.size).toBe(0);
	});

	it("does not match when matchMedia is unavailable", () => {
		render(<Probe />);

		expect(screen.getByText("does not match")).toBeInTheDocument();
	});
});
