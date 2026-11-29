import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
	COLLAPSE_TRANSITION_FALLBACK_MS,
	COLLAPSE_TRANSITION_PROPERTY,
	NON_FOCUSABLE_TAB_INDEX,
	TEXT_CLAMP_TOLERANCE_PX,
	TESTIMONIAL_READ_MORE_LABEL,
	TESTIMONIAL_SHOW_LESS_LABEL,
} from "@/constants/testimonials";
import { testimonials } from "@/data/testimonials";
import type { Testimonial } from "@/types/testimonial";
import { CLAMPED_TEXT, fireTransitionEnd, stubTextMeasurement, UNCLAMPED_TEXT, type TextMetrics } from "../testimonialsTestUtils";
import TestimonialCard from "./TestimonialCard";

const LINKEDIN_ICON_COUNT = 1;
const PHOTO_AND_LINKEDIN_ICON_COUNT = 2;
const [withPhoto] = testimonials;
const withoutPhoto: Testimonial = { ...withPhoto, photo: undefined };
const multiParagraph = testimonials.find((entry) => entry.quote.includes("\n\n"));

interface RenderOptions {
	testimonial?: Testimonial;
	isExpanded?: boolean;
	isCollapsing?: boolean;
	isDecorative?: boolean;
	metrics?: TextMetrics;
}

describe("TestimonialCard", () => {
	let restoreTextMeasurement: () => void;
	const onToggleExpanded = jest.fn();
	const onCollapseEnd = jest.fn();

	function setup({
		testimonial = withPhoto,
		isExpanded = false,
		isCollapsing = false,
		isDecorative,
		metrics = UNCLAMPED_TEXT,
	}: RenderOptions = {}) {
		restoreTextMeasurement = stubTextMeasurement(metrics);

		return render(
			<TestimonialCard
				testimonial={testimonial}
				isExpanded={isExpanded}
				isCollapsing={isCollapsing}
				onToggleExpanded={onToggleExpanded}
				onCollapseEnd={onCollapseEnd}
				isDecorative={isDecorative}
			/>,
		);
	}

	beforeEach(() => {
		onToggleExpanded.mockClear();
		onCollapseEnd.mockClear();
	});

	afterEach(() => {
		restoreTextMeasurement?.();
		jest.useRealTimers();
	});

	describe("content", () => {
		it("renders the quote, name, role and relationship", () => {
			const { container } = setup();

			expect(container.querySelector("p")).toHaveTextContent(withPhoto.quote);
			expect(screen.getByText(withPhoto.name)).toBeInTheDocument();
			expect(screen.getByText(withPhoto.role)).toBeInTheDocument();
			expect(screen.getByText(withPhoto.relationship)).toBeInTheDocument();
		});

		it("keeps the paragraph breaks of a multi-paragraph quote in the text", () => {
			if (!multiParagraph) {
				throw new Error("No testimonial with paragraph breaks in the data file");
			}

			const { container } = setup({ testimonial: multiParagraph });

			expect(container.querySelector("p")?.textContent).toBe(multiParagraph.quote);
		});

		it("renders the card as an article", () => {
			setup();

			expect(screen.getByRole("article")).toBeInTheDocument();
		});
	});

	describe("author link", () => {
		it("points at the author's LinkedIn profile", () => {
			setup();

			expect(screen.getByRole("link")).toHaveAttribute("href", withPhoto.linkedin);
		});

		it("opens in a new tab with a safe rel", () => {
			setup();

			const link = screen.getByRole("link");

			expect(link).toHaveAttribute("target", "_blank");
			expect(link).toHaveAttribute("rel", "noopener noreferrer");
		});

		it("is named after the author and the destination", () => {
			setup();

			expect(screen.getByRole("link", { name: `${withPhoto.name} on LinkedIn` })).toBeInTheDocument();
		});

		it("is described by the role and the relationship", () => {
			setup();

			expect(screen.getByRole("link")).toHaveAccessibleDescription(`${withPhoto.role} ${withPhoto.relationship}`);
		});

		it("is focusable by default", () => {
			setup();

			expect(screen.getByRole("link")).not.toHaveAttribute("tabindex");
		});
	});

	describe("avatar", () => {
		it("shows the photo next to the LinkedIn icon when the testimonial has a photo", () => {
			const { container } = setup();

			expect(container.querySelectorAll("img")).toHaveLength(PHOTO_AND_LINKEDIN_ICON_COUNT);
		});

		it("does not show the initials when the testimonial has a photo", () => {
			setup();

			expect(screen.queryByText(withPhoto.initials)).not.toBeInTheDocument();
		});

		it("falls back to the initials when the testimonial has no photo", () => {
			setup({ testimonial: withoutPhoto });

			expect(screen.getByText(withoutPhoto.initials)).toBeInTheDocument();
		});

		it("renders only the LinkedIn icon as an image when the testimonial has no photo", () => {
			const { container } = setup({ testimonial: withoutPhoto });

			expect(container.querySelectorAll("img")).toHaveLength(LINKEDIN_ICON_COUNT);
		});

		it("hides the avatar from assistive technology", () => {
			const { container } = setup();

			expect(container.querySelector("img")?.closest("[aria-hidden='true']")).not.toBeNull();
		});
	});

	describe("read more", () => {
		it("is hidden when the quote fits", () => {
			setup({ metrics: UNCLAMPED_TEXT });

			expect(screen.queryByRole("button")).not.toBeInTheDocument();
		});

		it("is hidden when the quote overflows only within the rounding tolerance", () => {
			setup({ metrics: { scrollHeight: UNCLAMPED_TEXT.clientHeight + TEXT_CLAMP_TOLERANCE_PX, clientHeight: UNCLAMPED_TEXT.clientHeight } });

			expect(screen.queryByRole("button")).not.toBeInTheDocument();
		});

		it("is shown when the quote is clamped", () => {
			setup({ metrics: CLAMPED_TEXT });

			expect(screen.getByRole("button", { name: TESTIMONIAL_READ_MORE_LABEL })).toBeInTheDocument();
		});

		it("is collapsed by default", () => {
			setup({ metrics: CLAMPED_TEXT });

			expect(screen.getByRole("button", { name: TESTIMONIAL_READ_MORE_LABEL })).toHaveAttribute("aria-expanded", "false");
		});

		it("controls the quote paragraph", () => {
			const { container } = setup({ metrics: CLAMPED_TEXT });

			const quoteId = container.querySelector("p")?.getAttribute("id");

			expect(screen.getByRole("button")).toHaveAttribute("aria-controls", quoteId);
		});

		it("asks to toggle this card's id when clicked", async () => {
			setup({ metrics: CLAMPED_TEXT });

			await userEvent.click(screen.getByRole("button", { name: TESTIMONIAL_READ_MORE_LABEL }));

			expect(onToggleExpanded).toHaveBeenCalledWith(withPhoto.linkedin);
		});

		it("reads Show less with aria-expanded true when expanded", () => {
			setup({ isExpanded: true, metrics: CLAMPED_TEXT });

			expect(screen.getByRole("button", { name: TESTIMONIAL_SHOW_LESS_LABEL })).toHaveAttribute("aria-expanded", "true");
		});

		it("stays available when expanded even if the full text no longer reads as clamped", () => {
			setup({ isExpanded: true, metrics: UNCLAMPED_TEXT });

			expect(screen.getByRole("button", { name: TESTIMONIAL_SHOW_LESS_LABEL })).toBeInTheDocument();
		});

		it("sets the expanded quote height to the full content height measured while collapsed, plus the tolerance", () => {
			const { container, rerender } = setup({ metrics: CLAMPED_TEXT });

			rerender(
				<TestimonialCard
					testimonial={withPhoto}
					isExpanded
					isCollapsing={false}
					onToggleExpanded={onToggleExpanded}
					onCollapseEnd={onCollapseEnd}
				/>,
			);

			expect(container.querySelector("p")).toHaveStyle({ height: `${CLAMPED_TEXT.scrollHeight + TEXT_CLAMP_TOLERANCE_PX}px` });
		});

		it("does not set an inline quote height while collapsed", () => {
			const { container } = setup({ metrics: CLAMPED_TEXT });

			expect(container.querySelector("p")?.style.height).toBe("");
		});
	});

	describe("collapsing", () => {
		it("keeps Show less visible but not expanded while the collapse runs", () => {
			setup({ isCollapsing: true, metrics: CLAMPED_TEXT });

			const button = screen.getByRole("button", { name: TESTIMONIAL_SHOW_LESS_LABEL });

			expect(button).toHaveAttribute("aria-expanded", "false");
		});

		it("reports the collapse as finished when the height transition ends", () => {
			const { container } = setup({ isCollapsing: true, metrics: CLAMPED_TEXT });
			const quote = container.querySelector("p");

			if (!quote) {
				throw new Error("Quote not rendered");
			}

			fireTransitionEnd(quote, COLLAPSE_TRANSITION_PROPERTY);

			expect(onCollapseEnd).toHaveBeenCalledWith(withPhoto.linkedin);
		});

		it("reports the collapse as finished after the fallback delay without a transition event", () => {
			jest.useFakeTimers();
			setup({ isCollapsing: true, metrics: CLAMPED_TEXT });

			act(() => {
				jest.advanceTimersByTime(COLLAPSE_TRANSITION_FALLBACK_MS);
			});

			expect(onCollapseEnd).toHaveBeenCalledWith(withPhoto.linkedin);
		});
	});

	describe("decorative copy", () => {
		it("takes the author link out of the tab order", () => {
			const { container } = setup({ isDecorative: true });

			expect(container.querySelector("a")).toHaveAttribute("tabindex", String(NON_FOCUSABLE_TAB_INDEX));
		});

		it("takes the read more button out of the tab order", () => {
			const { container } = setup({ isDecorative: true, metrics: CLAMPED_TEXT });

			expect(container.querySelector("button")).toHaveAttribute("tabindex", String(NON_FOCUSABLE_TAB_INDEX));
		});
	});
});
