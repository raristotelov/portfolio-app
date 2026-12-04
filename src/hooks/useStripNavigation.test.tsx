import { act, renderHook } from "@testing-library/react";
import { PROJECT_SCROLL_SETTLE_FRAMES } from "@/constants/projects";
import { FakeResizeObserver } from "@/components/features/Testimonials/testimonialsTestUtils";
import { useStripNavigation } from "./useStripNavigation";

interface TrackLayout {
	itemCount: number;
	itemWidth: number;
	viewportWidth: number;
	scrollLeft?: number;
}

interface FakeTrack {
	element: HTMLUListElement;
	scrollTo: jest.Mock<void, [ScrollToOptions]>;
	setScrollLeft: (value: number) => void;
	setItemCount: (count: number) => void;
}

function buildTrack({ itemCount, itemWidth, viewportWidth, scrollLeft = 0 }: TrackLayout, { movesOnScrollTo = true } = {}): FakeTrack {
	const element = document.createElement("ul");
	const state = { scrollLeft, itemCount };

	const scrollTo = jest.fn((options: ScrollToOptions) => {
		if (movesOnScrollTo && options.left !== undefined) {
			state.scrollLeft = options.left;
		}
	});

	Object.defineProperties(element, {
		clientWidth: { get: () => viewportWidth },
		scrollWidth: { get: () => state.itemCount * itemWidth },
		scrollLeft: { get: () => state.scrollLeft, set: (value: number) => (state.scrollLeft = value) },
		scrollTo: { value: scrollTo },
		getBoundingClientRect: { value: () => ({ left: 0, right: viewportWidth, width: viewportWidth }) },
	});

	function addItem(index: number) {
		const item = document.createElement("li");

		Object.defineProperty(item, "getBoundingClientRect", {
			value: () => {
				const left = index * itemWidth - state.scrollLeft;

				return { left, right: left + itemWidth, width: itemWidth };
			},
		});
		element.append(item);
	}

	for (let index = 0; index < itemCount; index += 1) {
		addItem(index);
	}

	return {
		element,
		scrollTo,
		setScrollLeft: (value) => {
			state.scrollLeft = value;
		},
		setItemCount: (count) => {
			while (element.children.length < count) {
				addItem(element.children.length);
			}

			while (element.children.length > count) {
				element.lastElementChild?.remove();
			}

			state.itemCount = count;
		},
	};
}

function renderStrip(track: FakeTrack | null) {
	return renderHook(() => useStripNavigation({ current: track?.element ?? null }));
}

describe("useStripNavigation", () => {
	const originalResizeObserver = globalThis.ResizeObserver;

	beforeEach(() => {
		FakeResizeObserver.instances = [];
		globalThis.ResizeObserver = FakeResizeObserver;
	});

	afterEach(() => {
		globalThis.ResizeObserver = originalResizeObserver;
		FakeResizeObserver.instances = [];
	});

	describe("edge detection", () => {
		it("reports it cannot scroll when the items fit the viewport", () => {
			const track = buildTrack({ itemCount: 3, itemWidth: 100, viewportWidth: 300 });

			const { result } = renderStrip(track);

			expect(result.current.canScroll).toBe(false);
		});

		it("ignores an overflow within the edge tolerance", () => {
			const track = buildTrack({ itemCount: 3, itemWidth: 100, viewportWidth: 298 });

			const { result } = renderStrip(track);

			expect(result.current.canScroll).toBe(false);
		});

		it("reports it can scroll when the items overflow the viewport", () => {
			const track = buildTrack({ itemCount: 6, itemWidth: 100, viewportWidth: 300 });

			const { result } = renderStrip(track);

			expect(result.current.canScroll).toBe(true);
		});

		it("starts at the start edge and not at the end edge when overflowing", () => {
			const track = buildTrack({ itemCount: 6, itemWidth: 100, viewportWidth: 300 });

			const { result } = renderStrip(track);

			expect(result.current.isAtStart).toBe(true);
			expect(result.current.isAtEnd).toBe(false);
		});

		it("reports the visible item range", () => {
			const track = buildTrack({ itemCount: 6, itemWidth: 100, viewportWidth: 300 });

			const { result } = renderStrip(track);

			expect(result.current.firstVisibleIndex).toBe(0);
			expect(result.current.lastVisibleIndex).toBe(2);
		});

		it("updates the edges and the visible range when the strip scrolls", () => {
			const track = buildTrack({ itemCount: 6, itemWidth: 100, viewportWidth: 300 });
			const { result } = renderStrip(track);

			act(() => {
				track.setScrollLeft(300);
				track.element.dispatchEvent(new Event("scroll"));
			});

			expect(result.current.isAtStart).toBe(false);
			expect(result.current.isAtEnd).toBe(true);
			expect(result.current.firstVisibleIndex).toBe(3);
			expect(result.current.lastVisibleIndex).toBe(5);
		});

		it("reports neither edge while scrolled to the middle", () => {
			const track = buildTrack({ itemCount: 6, itemWidth: 100, viewportWidth: 300 });
			const { result } = renderStrip(track);

			act(() => {
				track.setScrollLeft(100);
				track.element.dispatchEvent(new Event("scroll"));
			});

			expect(result.current.isAtStart).toBe(false);
			expect(result.current.isAtEnd).toBe(false);
		});

		it("re-measures when the strip is resized", () => {
			const track = buildTrack({ itemCount: 3, itemWidth: 100, viewportWidth: 300 });
			const { result } = renderStrip(track);

			act(() => {
				track.setItemCount(6);
				FakeResizeObserver.instances.forEach((observer) => observer.trigger());
			});

			expect(result.current.canScroll).toBe(true);
		});

		it("treats every item as visible when no item intersects the viewport", () => {
			const track = buildTrack({ itemCount: 6, itemWidth: 100, viewportWidth: 300, scrollLeft: 10000 });

			const { result } = renderStrip(track);

			expect(result.current.firstVisibleIndex).toBe(0);
			expect(result.current.lastVisibleIndex).toBe(Infinity);
		});

		it("falls back to the initial state when there is no track", () => {
			const { result } = renderStrip(null);

			expect(result.current).toMatchObject({
				canScroll: false,
				isAtStart: true,
				isAtEnd: true,
				firstVisibleIndex: 0,
				lastVisibleIndex: Infinity,
			});
		});

		it("stops observing and listening on unmount", () => {
			const track = buildTrack({ itemCount: 6, itemWidth: 100, viewportWidth: 300 });
			const removeListener = jest.spyOn(track.element, "removeEventListener");
			const { unmount } = renderStrip(track);

			unmount();

			expect(FakeResizeObserver.instances.every((observer) => observer.disconnected)).toBe(true);
			expect(removeListener).toHaveBeenCalledWith("scroll", expect.any(Function));
		});
	});

	describe("scrollByPage", () => {
		it("scrolls forward by one page of items", () => {
			const track = buildTrack({ itemCount: 8, itemWidth: 100, viewportWidth: 300 });
			const { result } = renderStrip(track);

			act(() => result.current.scrollByPage(1));

			expect(track.scrollTo).toHaveBeenCalledWith({ left: 300 });
		});

		it("lands on the last position instead of overshooting when fewer than a page remains", () => {
			const track = buildTrack({ itemCount: 8, itemWidth: 100, viewportWidth: 300, scrollLeft: 300 });
			const { result } = renderStrip(track);

			act(() => result.current.scrollByPage(1));

			expect(track.scrollTo).toHaveBeenCalledWith({ left: 500 });
		});

		it("scrolls backward by one page of items", () => {
			const track = buildTrack({ itemCount: 8, itemWidth: 100, viewportWidth: 300, scrollLeft: 500 });
			const { result } = renderStrip(track);

			act(() => result.current.scrollByPage(-1));

			expect(track.scrollTo).toHaveBeenCalledWith({ left: 300 });
		});

		it("does not scroll forward from the end", () => {
			const track = buildTrack({ itemCount: 8, itemWidth: 100, viewportWidth: 300, scrollLeft: 500 });
			const { result } = renderStrip(track);

			act(() => result.current.scrollByPage(1));

			expect(track.scrollTo).not.toHaveBeenCalled();
		});

		it("does not scroll backward from the start", () => {
			const track = buildTrack({ itemCount: 8, itemWidth: 100, viewportWidth: 300 });
			const { result } = renderStrip(track);

			act(() => result.current.scrollByPage(-1));

			expect(track.scrollTo).not.toHaveBeenCalled();
		});

		it("does nothing when the track has no items", () => {
			const track = buildTrack({ itemCount: 0, itemWidth: 100, viewportWidth: 300 });
			const { result } = renderStrip(track);

			act(() => result.current.scrollByPage(1));

			expect(track.scrollTo).not.toHaveBeenCalled();
		});

		it("does nothing when there is no track", () => {
			const { result } = renderStrip(null);

			expect(() => act(() => result.current.scrollByPage(1))).not.toThrow();
		});
	});

	describe("revealItem", () => {
		it("resolves without scrolling when the item is already visible", async () => {
			const track = buildTrack({ itemCount: 8, itemWidth: 100, viewportWidth: 300 });
			const { result } = renderStrip(track);

			await result.current.revealItem(1);

			expect(track.scrollTo).not.toHaveBeenCalled();
		});

		it("scrolls the page containing an off-screen item into view and resolves once settled", async () => {
			const track = buildTrack({ itemCount: 8, itemWidth: 100, viewportWidth: 300 });
			const { result } = renderStrip(track);

			await act(async () => {
				await result.current.revealItem(4);
			});

			expect(track.scrollTo).toHaveBeenCalledWith({ left: 300 });
		});

		it("clamps the scroll target to the end of the strip", async () => {
			const track = buildTrack({ itemCount: 8, itemWidth: 100, viewportWidth: 300 });
			const { result } = renderStrip(track);

			await act(async () => {
				await result.current.revealItem(7);
			});

			expect(track.scrollTo).toHaveBeenCalledWith({ left: 500 });
		});

		it("resolves even if the scroll never reaches its target", async () => {
			const track = buildTrack({ itemCount: 8, itemWidth: 100, viewportWidth: 300 }, { movesOnScrollTo: false });
			const requestFrame = jest.spyOn(window, "requestAnimationFrame");
			const { result } = renderStrip(track);

			await act(async () => {
				await result.current.revealItem(7);
			});

			expect(requestFrame.mock.calls.length).toBeGreaterThanOrEqual(PROJECT_SCROLL_SETTLE_FRAMES);
		});

		it("resolves immediately when there is no track", async () => {
			const { result } = renderStrip(null);

			await expect(result.current.revealItem(3)).resolves.toBeUndefined();
		});

		it("resolves without scrolling when the track has no items", async () => {
			const track = buildTrack({ itemCount: 0, itemWidth: 100, viewportWidth: 300 });
			const { result } = renderStrip(track);

			await result.current.revealItem(3);

			expect(track.scrollTo).not.toHaveBeenCalled();
		});
	});

	describe("readVisibleRange", () => {
		it("reads the range at the moment of the call", () => {
			const track = buildTrack({ itemCount: 6, itemWidth: 100, viewportWidth: 300 });
			const { result } = renderStrip(track);

			track.setScrollLeft(300);

			expect(result.current.readVisibleRange()).toEqual({ firstVisibleIndex: 3, lastVisibleIndex: 5 });
		});

		it("returns the unbounded range when there is no track", () => {
			const { result } = renderStrip(null);

			expect(result.current.readVisibleRange()).toEqual({ firstVisibleIndex: 0, lastVisibleIndex: Infinity });
		});
	});
});
