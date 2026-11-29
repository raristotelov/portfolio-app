import { act, fireEvent, render, screen, within } from "@testing-library/react";
import {
	COLLAPSE_TRANSITION_FALLBACK_MS,
	COLLAPSE_TRANSITION_PROPERTY,
	DRAG_THRESHOLD_PX,
	EDGE_FADE_SHARE,
	FOCUS_VISIBLE_SELECTOR,
	MOUSE_POINTER_TYPE,
	MOVE_RESUME_DELAY_MS,
	MS_PER_SECOND,
	NON_FOCUSABLE_TAB_INDEX,
	TESTIMONIAL_READ_MORE_LABEL,
	TESTIMONIAL_SHOW_LESS_LABEL,
	TESTIMONIALS_SECONDS_PER_CARD,
} from "@/constants/testimonials";
import { testimonials } from "@/data/testimonials";
import { CLAMPED_TEXT, FakeResizeObserver, firePointer, firePointerLeave, fireTransitionEnd, stubTextMeasurement } from "../testimonialsTestUtils";
import TestimonialsMarquee from "./TestimonialsMarquee";

const TOUCH_POINTER_TYPE = "touch";
const [firstEntry, secondEntry] = testimonials;

function getStrip(container: HTMLElement) {
	const strip = container.querySelector("[data-paused]");

	if (!strip) {
		throw new Error("Marquee strip not rendered");
	}

	return strip;
}

function getCopy(container: HTMLElement) {
	const copy = container.querySelector<HTMLElement>("ul[aria-hidden='true']");

	if (!copy) {
		throw new Error("Duplicate set not rendered");
	}

	return copy;
}

function getCard(index: number) {
	return screen.getAllByRole("article")[index];
}

function getToggle(index: number) {
	return within(getCard(index)).getByRole("button");
}

function getQuote(index: number) {
	const quote = getCard(index).querySelector("p");

	if (!quote) {
		throw new Error(`Quote ${index} not rendered`);
	}

	return quote;
}

function getListItem(index: number) {
	const item = getCard(index).closest("li");

	if (!item) {
		throw new Error(`List item ${index} not rendered`);
	}

	return item;
}

function getExpandedToggles() {
	return screen.getAllByRole("button").filter((button) => button.getAttribute("aria-expanded") === "true");
}

describe("TestimonialsMarquee", () => {
	let restoreTextMeasurement: () => void;

	beforeEach(() => {
		restoreTextMeasurement = stubTextMeasurement(CLAMPED_TEXT);
	});

	afterEach(() => {
		restoreTextMeasurement();
		jest.useRealTimers();
	});

	describe("content", () => {
		it("renders one card per testimonial in the visible set", () => {
			render(<TestimonialsMarquee testimonials={testimonials} />);

			expect(screen.getAllByRole("article")).toHaveLength(testimonials.length);
		});

		it.each(testimonials.map((entry) => [entry.name, entry] as const))("renders %s exactly once in the visible set", (_name, entry) => {
			render(<TestimonialsMarquee testimonials={testimonials} />);

			expect(screen.getAllByRole("link", { name: `${entry.name} on LinkedIn` })).toHaveLength(1);
		});

		it("renders the cards in the order of the data", () => {
			render(<TestimonialsMarquee testimonials={testimonials} />);

			const names = screen.getAllByRole("link").map((link) => link.getAttribute("aria-label"));

			expect(names).toEqual(testimonials.map((entry) => `${entry.name} on LinkedIn`));
		});

		it("renders no cards for an empty list", () => {
			render(<TestimonialsMarquee testimonials={[]} />);

			expect(screen.queryByRole("article")).not.toBeInTheDocument();
		});
	});

	describe("duplicate set", () => {
		it("is hidden from assistive technology", () => {
			const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

			expect(getCopy(container)).toHaveAttribute("aria-hidden", "true");
		});

		it("contains a card for every testimonial", () => {
			const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

			expect(getCopy(container).querySelectorAll("article")).toHaveLength(testimonials.length);
		});

		it("takes every link out of the tab order", () => {
			const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);
			const links = getCopy(container).querySelectorAll("a");

			expect(links).toHaveLength(testimonials.length);
			links.forEach((link) => expect(link).toHaveAttribute("tabindex", String(NON_FOCUSABLE_TAB_INDEX)));
		});

		it("takes every read more button out of the tab order", () => {
			const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);
			const buttons = getCopy(container).querySelectorAll("button");

			expect(buttons).toHaveLength(testimonials.length);
			buttons.forEach((button) => expect(button).toHaveAttribute("tabindex", String(NON_FOCUSABLE_TAB_INDEX)));
		});

		it("leaves the visible set's links and buttons in the tab order", () => {
			render(<TestimonialsMarquee testimonials={testimonials} />);

			[...screen.getAllByRole("link"), ...screen.getAllByRole("button")].forEach((element) => expect(element).not.toHaveAttribute("tabindex"));
		});

		it("mirrors an expanded card", () => {
			const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

			fireEvent.click(getToggle(0));

			expect(within(getCopy(container)).getAllByRole("button", { hidden: true })[0]).toHaveAttribute("aria-expanded", "true");
		});
	});

	describe("pausing", () => {
		it("runs by default", () => {
			const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

			expect(getStrip(container)).toHaveAttribute("data-paused", "false");
		});

		it("pauses when the strip is tapped", () => {
			const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

			fireEvent.click(getStrip(container));

			expect(getStrip(container)).toHaveAttribute("data-paused", "true");
		});

		it("pauses when the text of a card is tapped", () => {
			const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

			fireEvent.click(getQuote(0));

			expect(getStrip(container)).toHaveAttribute("data-paused", "true");
		});

		it("resumes when the strip is tapped again", () => {
			const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

			fireEvent.click(getStrip(container));
			fireEvent.click(getStrip(container));

			expect(getStrip(container)).toHaveAttribute("data-paused", "false");
		});

		it("does not toggle when an author link is clicked", () => {
			const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);
			const link = screen.getAllByRole("link")[0];

			link.addEventListener("click", (event) => event.preventDefault());
			fireEvent.click(link);

			expect(getStrip(container)).toHaveAttribute("data-paused", "false");
		});

		it("does not toggle when a read more button is clicked and collapsed again", () => {
			const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

			fireEvent.click(getToggle(0));
			fireEvent.click(getToggle(0));

			expect(getStrip(container)).toHaveAttribute("data-paused", "false");
		});

		it("pauses while a card is expanded", () => {
			const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

			fireEvent.click(getToggle(0));

			expect(getStrip(container)).toHaveAttribute("data-paused", "true");
		});

		it("resumes once the expanded card is collapsed with its own button", () => {
			const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

			fireEvent.click(getToggle(0));
			fireEvent.click(getToggle(0));

			expect(getStrip(container)).toHaveAttribute("data-paused", "false");
		});
	});

	describe("expanding", () => {
		it("expands a card when its read more button is clicked", () => {
			render(<TestimonialsMarquee testimonials={testimonials} />);

			fireEvent.click(getToggle(0));

			expect(getToggle(0)).toHaveAttribute("aria-expanded", "true");
			expect(getToggle(0)).toHaveTextContent(TESTIMONIAL_SHOW_LESS_LABEL);
		});

		it("leaves the other cards collapsed", () => {
			render(<TestimonialsMarquee testimonials={testimonials} />);

			fireEvent.click(getToggle(0));

			expect(getToggle(1)).toHaveAttribute("aria-expanded", "false");
			expect(getToggle(1)).toHaveTextContent(TESTIMONIAL_READ_MORE_LABEL);
		});

		it("collapses the first card when a second one is expanded", () => {
			render(<TestimonialsMarquee testimonials={testimonials} />);

			fireEvent.click(getToggle(0));
			fireEvent.click(getToggle(1));

			expect(getToggle(0)).toHaveAttribute("aria-expanded", "false");
			expect(getToggle(1)).toHaveAttribute("aria-expanded", "true");
		});

		it("never has more than one card expanded", () => {
			render(<TestimonialsMarquee testimonials={testimonials} />);

			fireEvent.click(getToggle(0));
			fireEvent.click(getToggle(1));
			fireEvent.click(getToggle(2));

			expect(getExpandedToggles()).toHaveLength(1);
		});

		it("collapses an expanded card when its own button is clicked", () => {
			render(<TestimonialsMarquee testimonials={testimonials} />);

			fireEvent.click(getToggle(0));
			fireEvent.click(getToggle(0));

			expect(getToggle(0)).toHaveAttribute("aria-expanded", "false");
		});
	});

	describe("collapsing on pointer leave", () => {
		it("collapses an expanded card when the mouse leaves it", () => {
			render(<TestimonialsMarquee testimonials={testimonials} />);

			fireEvent.click(getToggle(0));
			firePointerLeave(getListItem(0), MOUSE_POINTER_TYPE);

			expect(getToggle(0)).toHaveAttribute("aria-expanded", "false");
		});

		it("resumes the strip after the mouse leaves the expanded card", () => {
			const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

			fireEvent.click(getToggle(0));
			firePointerLeave(getListItem(0), MOUSE_POINTER_TYPE);

			expect(getStrip(container)).toHaveAttribute("data-paused", "false");
		});

		it("keeps the card expanded when a touch pointer leaves it", () => {
			render(<TestimonialsMarquee testimonials={testimonials} />);

			fireEvent.click(getToggle(0));
			firePointerLeave(getListItem(0), TOUCH_POINTER_TYPE);

			expect(getToggle(0)).toHaveAttribute("aria-expanded", "true");
		});

		it("keeps the card expanded when the mouse leaves a different card", () => {
			render(<TestimonialsMarquee testimonials={testimonials} />);

			fireEvent.click(getToggle(0));
			firePointerLeave(getListItem(1), MOUSE_POINTER_TYPE);

			expect(getToggle(0)).toHaveAttribute("aria-expanded", "true");
		});

		it("does not pause the strip when the mouse leaves a collapsed card", () => {
			const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

			firePointerLeave(getListItem(0), MOUSE_POINTER_TYPE);

			expect(getStrip(container)).toHaveAttribute("data-paused", "false");
		});
	});

	describe("collapsing on resume by tap", () => {
		it("collapses the expanded card when the strip is tapped", () => {
			const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

			fireEvent.click(getToggle(0));
			fireEvent.click(getStrip(container));

			expect(getToggle(0)).toHaveAttribute("aria-expanded", "false");
		});

		it("resumes the strip when it is tapped with a card expanded", () => {
			const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

			fireEvent.click(getToggle(0));
			fireEvent.click(getStrip(container));

			expect(getStrip(container)).toHaveAttribute("data-paused", "false");
		});

		it("collapses a card expanded during a tap pause and resumes when tapped again", () => {
			const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

			fireEvent.click(getStrip(container));
			fireEvent.click(getToggle(0));
			fireEvent.click(getStrip(container));

			expect(getToggle(0)).toHaveAttribute("aria-expanded", "false");
			expect(getStrip(container)).toHaveAttribute("data-paused", "false");
		});
	});

	describe("collapsing on focus leave", () => {
		it("collapses the expanded card when focus moves outside the strip", () => {
			render(
				<>
					<TestimonialsMarquee testimonials={testimonials} />

					<button type="button">Outside</button>
				</>,
			);

			fireEvent.click(getToggle(0));
			fireEvent.blur(getToggle(0), { relatedTarget: screen.getByRole("button", { name: "Outside" }) });

			expect(getToggle(0)).toHaveAttribute("aria-expanded", "false");
		});

		it("collapses the expanded card when focus leaves the page", () => {
			render(<TestimonialsMarquee testimonials={testimonials} />);

			fireEvent.click(getToggle(0));
			fireEvent.blur(getToggle(0), { relatedTarget: null });

			expect(getToggle(0)).toHaveAttribute("aria-expanded", "false");
		});

		it("keeps the card expanded when focus moves to another element inside the strip", () => {
			render(<TestimonialsMarquee testimonials={testimonials} />);

			fireEvent.click(getToggle(0));
			fireEvent.blur(getToggle(0), { relatedTarget: screen.getAllByRole("link")[0] });

			expect(getToggle(0)).toHaveAttribute("aria-expanded", "true");
		});

		it("keeps the card expanded when focus leaves while the strip is tap-paused", () => {
			const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

			fireEvent.click(getStrip(container));
			fireEvent.click(getToggle(0));
			fireEvent.blur(getToggle(0), { relatedTarget: null });

			expect(getToggle(0)).toHaveAttribute("aria-expanded", "true");
		});
	});

	describe("collapse phase", () => {
		it("keeps the Show less label while the card collapses", () => {
			render(<TestimonialsMarquee testimonials={testimonials} />);

			fireEvent.click(getToggle(0));
			fireEvent.click(getToggle(0));

			expect(getToggle(0)).toHaveTextContent(TESTIMONIAL_SHOW_LESS_LABEL);
		});

		it("returns to Read more when the height transition ends", () => {
			render(<TestimonialsMarquee testimonials={testimonials} />);

			fireEvent.click(getToggle(0));
			fireEvent.click(getToggle(0));
			fireTransitionEnd(getQuote(0), COLLAPSE_TRANSITION_PROPERTY);

			expect(getToggle(0)).toHaveTextContent(TESTIMONIAL_READ_MORE_LABEL);
		});

		it("stays in the collapse phase when another property finishes transitioning", () => {
			render(<TestimonialsMarquee testimonials={testimonials} />);

			fireEvent.click(getToggle(0));
			fireEvent.click(getToggle(0));
			fireTransitionEnd(getQuote(0), "opacity");

			expect(getToggle(0)).toHaveTextContent(TESTIMONIAL_SHOW_LESS_LABEL);
		});

		it("returns to Read more after the fallback delay when no transition event arrives", () => {
			jest.useFakeTimers();
			render(<TestimonialsMarquee testimonials={testimonials} />);

			fireEvent.click(getToggle(0));
			fireEvent.click(getToggle(0));
			act(() => {
				jest.advanceTimersByTime(COLLAPSE_TRANSITION_FALLBACK_MS);
			});

			expect(getToggle(0)).toHaveTextContent(TESTIMONIAL_READ_MORE_LABEL);
		});

		it("stays in the collapse phase until the fallback delay has elapsed", () => {
			jest.useFakeTimers();
			render(<TestimonialsMarquee testimonials={testimonials} />);

			fireEvent.click(getToggle(0));
			fireEvent.click(getToggle(0));
			act(() => {
				jest.advanceTimersByTime(COLLAPSE_TRANSITION_FALLBACK_MS - 1);
			});

			expect(getToggle(0)).toHaveTextContent(TESTIMONIAL_SHOW_LESS_LABEL);
		});

		it("returns the card replaced by a newly expanded one to Read more once its collapse ends", () => {
			jest.useFakeTimers();
			render(<TestimonialsMarquee testimonials={testimonials} />);

			fireEvent.click(getToggle(0));
			fireEvent.click(getToggle(1));
			act(() => {
				jest.advanceTimersByTime(COLLAPSE_TRANSITION_FALLBACK_MS);
			});

			expect(getToggle(0)).toHaveTextContent(TESTIMONIAL_READ_MORE_LABEL);
			expect(getToggle(1)).toHaveTextContent(TESTIMONIAL_SHOW_LESS_LABEL);
		});
	});

	describe("uniform card height", () => {
		const BASE_HEIGHT_PX = 100;
		const TALL_AUTHOR_HEIGHT_PX = 300;

		function stubHeights(tallAuthorName?: string) {
			return jest.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
				const isTallAuthor = this.tagName === "A" && this.getAttribute("aria-label") === `${tallAuthorName} on LinkedIn`;
				const height = isTallAuthor ? TALL_AUTHOR_HEIGHT_PX : BASE_HEIGHT_PX;

				return { height } as DOMRect;
			});
		}

		function getHeightProperty(container: HTMLElement) {
			return getStrip(container)
				.getAttribute("style")
				?.match(/--testimonial-card-height:\s*([^;]+)/)?.[1];
		}

		function naturalHeightOf(card: HTMLElement, tallAuthor = false) {
			const flowCount = card.children.length;

			return (flowCount - 1) * BASE_HEIGHT_PX + (tallAuthor ? TALL_AUTHOR_HEIGHT_PX : BASE_HEIGHT_PX);
		}

		it("sets the shared height from the natural height of the cards", () => {
			stubHeights();
			const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

			expect(getHeightProperty(container)).toBe(`${naturalHeightOf(getCard(0))}px`);
		});

		it("uses the tallest card for every card", () => {
			stubHeights(secondEntry.name);
			const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

			expect(getHeightProperty(container)).toBe(`${naturalHeightOf(getCard(1), true)}px`);
		});

		it("re-measures when a card is resized", () => {
			const spy = stubHeights();
			const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

			spy.mockRestore();
			stubHeights(secondEntry.name);
			act(() => {
				FakeResizeObserver.instances.forEach((observer) => observer.trigger());
			});

			expect(getHeightProperty(container)).toBe(`${naturalHeightOf(getCard(1), true)}px`);
		});

		it("keeps the shared height while a card is open", () => {
			const spy = stubHeights();
			const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);
			const before = getHeightProperty(container);

			fireEvent.click(getToggle(0));
			spy.mockRestore();
			stubHeights(secondEntry.name);
			act(() => {
				FakeResizeObserver.instances.forEach((observer) => observer.trigger());
			});

			expect(getHeightProperty(container)).toBe(before);
		});

		it("re-measures once the open card has closed", async () => {
			const spy = stubHeights();
			const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

			fireEvent.click(getToggle(0));
			spy.mockRestore();
			stubHeights(secondEntry.name);
			act(() => {
				FakeResizeObserver.instances.forEach((observer) => observer.trigger());
			});
			fireEvent.click(getToggle(0));
			fireTransitionEnd(getQuote(0), COLLAPSE_TRANSITION_PROPERTY);
			await act(async () => {});

			expect(getHeightProperty(container)).toBe(`${naturalHeightOf(getCard(1), true)}px`);
		});
	});

	describe("moving by hand", () => {
		const SET_WIDTH_PX = 1000;
		const DURATION_MS = testimonials.length * TESTIMONIALS_SECONDS_PER_CARD * MS_PER_SECOND;
		const START_TIME_MS = DURATION_MS / 2;
		const START_X = 200;
		const MS_PER_PX = DURATION_MS / SET_WIDTH_PX;
		const POINTER_ID = 1;

		let animation: { currentTime: number };
		let setPointerCapture: jest.Mock;

		const EVENT_NAMES = {
			pointerDown: "pointerdown",
			pointerMove: "pointermove",
			pointerUp: "pointerup",
			pointerCancel: "pointercancel",
		} as const;

		function pointer(type: keyof typeof EVENT_NAMES, target: Element, clientX: number, pointerType = TOUCH_POINTER_TYPE) {
			firePointer(target, EVENT_NAMES[type], { pointerId: POINTER_ID, pointerType, clientX });
		}

		function drag(target: Element, distance: number, pointerType = TOUCH_POINTER_TYPE) {
			pointer("pointerDown", target, START_X, pointerType);
			pointer("pointerMove", target, START_X + distance, pointerType);
		}

		beforeEach(() => {
			animation = { currentTime: START_TIME_MS };
			setPointerCapture = jest.fn();
			Object.defineProperty(Element.prototype, "getAnimations", { configurable: true, value: () => [animation] });
			Object.defineProperty(HTMLElement.prototype, "setPointerCapture", { configurable: true, value: setPointerCapture });
			jest.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(SET_WIDTH_PX);
		});

		afterEach(() => {
			Reflect.deleteProperty(Element.prototype, "getAnimations");
			Reflect.deleteProperty(HTMLElement.prototype, "setPointerCapture");
		});

		describe("dragging", () => {
			it("does not move the strip for a movement below the threshold", () => {
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				drag(getStrip(container), DRAG_THRESHOLD_PX - 1);

				expect(animation.currentTime).toBe(START_TIME_MS);
				expect(getStrip(container)).toHaveAttribute("data-paused", "false");
			});

			it("moves the strip back when it is dragged to the right", () => {
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				drag(getStrip(container), 100);

				expect(animation.currentTime).toBe(START_TIME_MS - 100 * MS_PER_PX);
			});

			it("moves the strip forward when it is dragged to the left", () => {
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				drag(getStrip(container), -100);

				expect(animation.currentTime).toBe(START_TIME_MS + 100 * MS_PER_PX);
			});

			it("follows further movements from the previous position", () => {
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				drag(getStrip(container), 100);
				pointer("pointerMove", getStrip(container), START_X + 150);

				expect(animation.currentTime).toBe(START_TIME_MS - 150 * MS_PER_PX);
			});

			it("wraps past the start of the loop so it stays seamless", () => {
				animation.currentTime = MS_PER_PX * 10;
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				drag(getStrip(container), 100);

				expect(animation.currentTime).toBe(DURATION_MS - MS_PER_PX * 90);
			});

			it("captures the pointer once the drag starts but not before", () => {
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				pointer("pointerDown", getStrip(container), START_X);
				pointer("pointerMove", getStrip(container), START_X + 1);

				expect(setPointerCapture).not.toHaveBeenCalled();

				pointer("pointerMove", getStrip(container), START_X + DRAG_THRESHOLD_PX);

				expect(setPointerCapture).toHaveBeenCalledWith(POINTER_ID);
			});

			it("pauses the strip while it is dragged", () => {
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				drag(getStrip(container), 100);

				expect(getStrip(container)).toHaveAttribute("data-paused", "true");
				expect(getStrip(container)).toHaveAttribute("data-dragging", "true");
			});

			it("works with a mouse", () => {
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				drag(getStrip(container), 100, MOUSE_POINTER_TYPE);

				expect(animation.currentTime).toBe(START_TIME_MS - 100 * MS_PER_PX);
			});

			it("ignores a secondary mouse button", () => {
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				firePointer(getStrip(container), "pointerdown", {
					pointerId: POINTER_ID,
					pointerType: MOUSE_POINTER_TYPE,
					clientX: START_X,
					button: 2,
				});
				pointer("pointerMove", getStrip(container), START_X + 100, MOUSE_POINTER_TYPE);

				expect(animation.currentTime).toBe(START_TIME_MS);
			});

			it("ignores a non-primary pointer", () => {
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				firePointer(getStrip(container), "pointerdown", {
					pointerId: POINTER_ID,
					pointerType: TOUCH_POINTER_TYPE,
					clientX: START_X,
					isPrimary: false,
				});
				pointer("pointerMove", getStrip(container), START_X + 100);

				expect(animation.currentTime).toBe(START_TIME_MS);
			});

			it("does nothing when there is no running animation", () => {
				Object.defineProperty(Element.prototype, "getAnimations", { configurable: true, value: () => [] });
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				drag(getStrip(container), 100);

				expect(animation.currentTime).toBe(START_TIME_MS);
				expect(getStrip(container)).toHaveAttribute("data-paused", "false");
			});

			it("stops following once the pointer is released", () => {
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				drag(getStrip(container), 100);
				pointer("pointerUp", getStrip(container), START_X + 100);
				pointer("pointerMove", getStrip(container), START_X + 300);

				expect(animation.currentTime).toBe(START_TIME_MS - 100 * MS_PER_PX);
			});

			it("drops a gesture whose mouse button was released outside the strip", () => {
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				pointer("pointerDown", getStrip(container), START_X, MOUSE_POINTER_TYPE);
				firePointer(getStrip(container), "pointermove", {
					pointerId: POINTER_ID,
					pointerType: MOUSE_POINTER_TYPE,
					clientX: START_X + 1,
					buttons: 0,
				});
				pointer("pointerMove", getStrip(container), START_X + 100, MOUSE_POINTER_TYPE);

				expect(animation.currentTime).toBe(START_TIME_MS);
				expect(getStrip(container)).toHaveAttribute("data-paused", "false");
			});

			it("ends an active mouse drag when a move arrives with no button held", () => {
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				drag(getStrip(container), 100, MOUSE_POINTER_TYPE);
				firePointer(getStrip(container), "pointermove", {
					pointerId: POINTER_ID,
					pointerType: MOUSE_POINTER_TYPE,
					clientX: START_X + 300,
					buttons: 0,
				});

				expect(animation.currentTime).toBe(START_TIME_MS - 100 * MS_PER_PX);
				expect(getStrip(container)).toHaveAttribute("data-dragging", "false");
			});

			it("keeps following a touch pointer whose buttons value is zero", () => {
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				pointer("pointerDown", getStrip(container), START_X);
				firePointer(getStrip(container), "pointermove", {
					pointerId: POINTER_ID,
					pointerType: TOUCH_POINTER_TYPE,
					clientX: START_X + 100,
					buttons: 0,
				});

				expect(animation.currentTime).toBe(START_TIME_MS - 100 * MS_PER_PX);
			});
		});

		describe("resuming", () => {
			it("keeps the strip paused until the resume delay has elapsed", () => {
				jest.useFakeTimers();
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				drag(getStrip(container), 100);
				pointer("pointerUp", getStrip(container), START_X + 100);
				act(() => {
					jest.advanceTimersByTime(MOVE_RESUME_DELAY_MS - 1);
				});

				expect(getStrip(container)).toHaveAttribute("data-paused", "true");
				expect(getStrip(container)).toHaveAttribute("data-dragging", "false");
			});

			it("resumes the strip once the resume delay has elapsed", () => {
				jest.useFakeTimers();
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				drag(getStrip(container), 100);
				pointer("pointerUp", getStrip(container), START_X + 100);
				act(() => {
					jest.advanceTimersByTime(MOVE_RESUME_DELAY_MS);
				});

				expect(getStrip(container)).toHaveAttribute("data-paused", "false");
			});

			it("restarts the delay when a new drag begins before it ends", () => {
				jest.useFakeTimers();
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				drag(getStrip(container), 100);
				pointer("pointerUp", getStrip(container), START_X + 100);
				act(() => {
					jest.advanceTimersByTime(MOVE_RESUME_DELAY_MS - 100);
				});
				drag(getStrip(container), 100);
				act(() => {
					jest.advanceTimersByTime(MOVE_RESUME_DELAY_MS);
				});

				expect(getStrip(container)).toHaveAttribute("data-paused", "true");
			});

			it("stays paused after the delay while a card is expanded", () => {
				jest.useFakeTimers();
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				fireEvent.click(getToggle(0));
				drag(getStrip(container), 100);
				pointer("pointerUp", getStrip(container), START_X + 100);
				act(() => {
					jest.advanceTimersByTime(MOVE_RESUME_DELAY_MS);
				});

				expect(getStrip(container)).toHaveAttribute("data-paused", "true");
			});

			it("stays paused after the delay while the strip is tap-paused", () => {
				jest.useFakeTimers();
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				fireEvent.click(getStrip(container));
				drag(getStrip(container), 100);
				pointer("pointerUp", getStrip(container), START_X + 100);
				act(() => {
					jest.advanceTimersByTime(MOVE_RESUME_DELAY_MS);
				});

				expect(getStrip(container)).toHaveAttribute("data-paused", "true");
			});

			it("resumes at once when the strip is tapped during the resume delay", () => {
				jest.useFakeTimers();
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				drag(getStrip(container), 100);
				pointer("pointerUp", getStrip(container), START_X + 100);
				fireEvent.click(getStrip(container));
				fireEvent.click(getStrip(container));

				expect(getStrip(container)).toHaveAttribute("data-paused", "false");
			});
		});

		describe("taps and clicks", () => {
			it("still pauses the strip when a tap moves less than the threshold", () => {
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				drag(getStrip(container), DRAG_THRESHOLD_PX - 1);
				pointer("pointerUp", getStrip(container), START_X + DRAG_THRESHOLD_PX - 1);
				fireEvent.click(getStrip(container));

				expect(getStrip(container)).toHaveAttribute("data-paused", "true");
			});

			it("lets a link be clicked after a tap that stayed below the threshold", () => {
				render(<TestimonialsMarquee testimonials={testimonials} />);
				const link = screen.getAllByRole("link")[0];
				const onClick = jest.fn((event: MouseEvent) => event.preventDefault());

				link.addEventListener("click", onClick);
				drag(link, DRAG_THRESHOLD_PX - 1);
				pointer("pointerUp", link, START_X);
				fireEvent.click(link);

				expect(onClick).toHaveBeenCalledTimes(1);
			});

			it("does not toggle the pause when the click follows a drag", () => {
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				drag(getStrip(container), 100);
				pointer("pointerUp", getStrip(container), START_X + 100);
				fireEvent.click(getStrip(container));

				expect(getStrip(container)).toHaveAttribute("data-paused", "true");
				fireEvent.click(getStrip(container));
				expect(getStrip(container)).toHaveAttribute("data-paused", "false");
			});

			it("does not open a link when the drag ends on it", () => {
				render(<TestimonialsMarquee testimonials={testimonials} />);
				const link = screen.getAllByRole("link")[0];
				const onClick = jest.fn();

				link.addEventListener("click", onClick);
				drag(link, 100);
				pointer("pointerUp", link, START_X + 100);
				fireEvent.click(link);

				expect(onClick).not.toHaveBeenCalled();
			});

			it("does not toggle a card when the drag ends on its read more button", () => {
				render(<TestimonialsMarquee testimonials={testimonials} />);

				drag(getToggle(0), 100);
				pointer("pointerUp", getToggle(0), START_X + 100);
				fireEvent.click(getToggle(0));

				expect(getToggle(0)).toHaveAttribute("aria-expanded", "false");
			});

			it("lets the next click through after a drag has been swallowed", () => {
				render(<TestimonialsMarquee testimonials={testimonials} />);

				drag(getToggle(0), 100);
				pointer("pointerUp", getToggle(0), START_X + 100);
				fireEvent.click(getToggle(0));
				pointer("pointerDown", getToggle(0), START_X);
				pointer("pointerUp", getToggle(0), START_X);
				fireEvent.click(getToggle(0));

				expect(getToggle(0)).toHaveAttribute("aria-expanded", "true");
			});

			it("lets a keyboard activation through after a drag", () => {
				render(<TestimonialsMarquee testimonials={testimonials} />);

				drag(getToggle(0), 100);
				pointer("pointerCancel", getToggle(0), START_X + 100);
				fireEvent.keyDown(getToggle(0), { key: "Enter" });
				fireEvent.click(getToggle(0));

				expect(getToggle(0)).toHaveAttribute("aria-expanded", "true");
			});

			it("prevents the native drag of links and images", () => {
				render(<TestimonialsMarquee testimonials={testimonials} />);

				const notCancelled = fireEvent.dragStart(screen.getAllByRole("link")[0]);

				expect(notCancelled).toBe(false);
			});
		});

		describe("keyboard focus", () => {
			const MARQUEE_WIDTH_PX = 1000;
			const CARD_WIDTH_PX = 400;
			const FADE_PX = MARQUEE_WIDTH_PX * EDGE_FADE_SHARE;
			const FOCUS_SHIFT_PER_PX_MS = MS_PER_PX;

			function stubGeometry(cardLeft: number) {
				jest.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
					if (this.hasAttribute("data-paused")) {
						return { left: 0, right: MARQUEE_WIDTH_PX, width: MARQUEE_WIDTH_PX } as DOMRect;
					}

					if (this.tagName === "LI") {
						return { left: cardLeft, right: cardLeft + CARD_WIDTH_PX, width: CARD_WIDTH_PX } as DOMRect;
					}

					return { left: 0, right: 0, width: 0, height: 0 } as DOMRect;
				});
			}

			function stubFocusVisible(isFocusVisible: boolean) {
				const originalMatches = Element.prototype.matches;

				jest.spyOn(Element.prototype, "matches").mockImplementation(function (this: Element, selector: string) {
					return selector === FOCUS_VISIBLE_SELECTOR ? isFocusVisible : originalMatches.call(this, selector);
				});
			}

			function focusFirstLink() {
				act(() => {
					screen.getAllByRole("link")[0].focus();
				});
			}

			it("moves a card under the right fade fully into view", () => {
				stubGeometry(MARQUEE_WIDTH_PX - FADE_PX - CARD_WIDTH_PX + 150);
				stubFocusVisible(true);
				render(<TestimonialsMarquee testimonials={testimonials} />);

				focusFirstLink();

				expect(animation.currentTime).toBe(START_TIME_MS + 150 * FOCUS_SHIFT_PER_PX_MS);
			});

			it("moves a card under the left fade fully into view", () => {
				stubGeometry(FADE_PX - 60);
				stubFocusVisible(true);
				render(<TestimonialsMarquee testimonials={testimonials} />);

				focusFirstLink();

				expect(animation.currentTime).toBe(START_TIME_MS - 60 * FOCUS_SHIFT_PER_PX_MS);
			});

			it("does not move a card that is already fully visible", () => {
				stubGeometry(FADE_PX + 50);
				stubFocusVisible(true);
				render(<TestimonialsMarquee testimonials={testimonials} />);

				focusFirstLink();

				expect(animation.currentTime).toBe(START_TIME_MS);
			});

			it("does not move the strip when the focus is not keyboard focus", () => {
				stubGeometry(MARQUEE_WIDTH_PX);
				stubFocusVisible(false);
				render(<TestimonialsMarquee testimonials={testimonials} />);

				focusFirstLink();

				expect(animation.currentTime).toBe(START_TIME_MS);
			});

			it("does nothing when there is no running animation", () => {
				Object.defineProperty(Element.prototype, "getAnimations", { configurable: true, value: () => [] });
				stubGeometry(MARQUEE_WIDTH_PX);
				stubFocusVisible(true);
				render(<TestimonialsMarquee testimonials={testimonials} />);

				focusFirstLink();

				expect(animation.currentTime).toBe(START_TIME_MS);
			});
		});

		describe("wheel", () => {
			function wheel(target: Element, init: WheelEventInit) {
				return fireEvent.wheel(target, init);
			}

			it("moves the strip with a horizontal wheel scroll", () => {
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				wheel(getStrip(container), { deltaX: 100, deltaY: 0 });

				expect(animation.currentTime).toBe(START_TIME_MS + 100 * MS_PER_PX);
			});

			it("moves the strip back for a negative horizontal delta", () => {
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				wheel(getStrip(container), { deltaX: -100, deltaY: 0 });

				expect(animation.currentTime).toBe(START_TIME_MS - 100 * MS_PER_PX);
			});

			it("cancels the browser's own handling of a horizontal wheel scroll", () => {
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				expect(wheel(getStrip(container), { deltaX: 100, deltaY: 0 })).toBe(false);
			});

			it("leaves a vertical wheel scroll to the page", () => {
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				const notCancelled = wheel(getStrip(container), { deltaX: 0, deltaY: 100 });

				expect(notCancelled).toBe(true);
				expect(animation.currentTime).toBe(START_TIME_MS);
			});

			it("leaves a mostly vertical diagonal scroll to the page", () => {
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				const notCancelled = wheel(getStrip(container), { deltaX: 10, deltaY: 100 });

				expect(notCancelled).toBe(true);
				expect(animation.currentTime).toBe(START_TIME_MS);
			});

			it("pauses the strip and resumes it after the delay", () => {
				jest.useFakeTimers();
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				wheel(getStrip(container), { deltaX: 100, deltaY: 0 });

				expect(getStrip(container)).toHaveAttribute("data-paused", "true");

				act(() => {
					jest.advanceTimersByTime(MOVE_RESUME_DELAY_MS);
				});

				expect(getStrip(container)).toHaveAttribute("data-paused", "false");
			});

			it("extends the pause while wheel events keep arriving", () => {
				jest.useFakeTimers();
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				wheel(getStrip(container), { deltaX: 100, deltaY: 0 });
				act(() => {
					jest.advanceTimersByTime(MOVE_RESUME_DELAY_MS - 100);
				});
				wheel(getStrip(container), { deltaX: 100, deltaY: 0 });
				act(() => {
					jest.advanceTimersByTime(MOVE_RESUME_DELAY_MS - 100);
				});

				expect(getStrip(container)).toHaveAttribute("data-paused", "true");
			});

			it("does not cancel the wheel when there is no running animation", () => {
				Object.defineProperty(Element.prototype, "getAnimations", { configurable: true, value: () => [] });
				const { container } = render(<TestimonialsMarquee testimonials={testimonials} />);

				expect(wheel(getStrip(container), { deltaX: 100, deltaY: 0 })).toBe(true);
			});
		});
	});

	describe("identity", () => {
		it("expands only the clicked card when cards are told apart by their LinkedIn URL", () => {
			render(<TestimonialsMarquee testimonials={testimonials} />);

			fireEvent.click(getToggle(0));

			expect(within(getCard(0)).getByRole("link")).toHaveAttribute("href", firstEntry.linkedin);
			expect(within(getCard(1)).getByRole("link")).toHaveAttribute("href", secondEntry.linkedin);
			expect(getToggle(1)).toHaveAttribute("aria-expanded", "false");
		});
	});
});
