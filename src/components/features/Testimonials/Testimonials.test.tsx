import { render, screen, within } from "@testing-library/react";
import {
	TESTIMONIALS_LINKEDIN_URL,
	TESTIMONIALS_NEW_TAB_HINT,
	TESTIMONIALS_NEW_TAB_HINT_ID,
	TESTIMONIALS_VIEW_ALL_LABEL,
} from "@/constants/testimonials";
import { testimonials } from "@/data/testimonials";
import type { Testimonial } from "@/types/testimonial";
import Testimonials from "./Testimonials";
import { CLAMPED_TEXT, stubTextMeasurement } from "./testimonialsTestUtils";

function getCardOf(entry: Testimonial) {
	const card = screen.getByRole("link", { name: `${entry.name} on LinkedIn` }).closest("article");

	if (!card) {
		throw new Error(`Card for ${entry.name} not rendered`);
	}

	return card;
}

describe("Testimonials", () => {
	let restoreTextMeasurement: () => void;

	beforeEach(() => {
		restoreTextMeasurement = stubTextMeasurement(CLAMPED_TEXT);
	});

	afterEach(() => {
		restoreTextMeasurement();
	});

	it("has the testimonials section id", () => {
		const { container } = render(<Testimonials />);

		expect(container.querySelector("section")).toHaveAttribute("id", "testimonials");
	});

	it("has an accessible section heading", () => {
		render(<Testimonials />);

		expect(screen.getByRole("heading", { level: 2, name: "Testimonials" })).toBeInTheDocument();
	});

	it("renders one visible card per entry in the data file", () => {
		render(<Testimonials />);

		expect(screen.getAllByRole("article")).toHaveLength(testimonials.length);
	});

	it.each(testimonials.map((entry) => [entry.name, entry] as const))("renders the quote, author and details for %s", (_name, entry) => {
		render(<Testimonials />);

		const card = within(getCardOf(entry));

		expect(card.getByText(entry.name)).toBeInTheDocument();
		expect(card.getByText(entry.role)).toBeInTheDocument();
		expect(card.getByText(entry.relationship)).toBeInTheDocument();
		expect(card.getByText((_content, element) => element?.tagName === "P" && element.textContent === entry.quote)).toBeInTheDocument();
	});

	it.each(testimonials.map((entry) => [entry.name, entry] as const))("links %s to their LinkedIn profile in a new tab", (_name, entry) => {
		render(<Testimonials />);

		const link = screen.getByRole("link", { name: `${entry.name} on LinkedIn` });

		expect(link).toHaveAttribute("href", entry.linkedin);
		expect(link).toHaveAttribute("target", "_blank");
		expect(link).toHaveAttribute("rel", "noopener noreferrer");
	});

	it.each(testimonials.map((entry) => [entry.name, entry] as const))(
		"describes the %s link with the role, details and new tab hint",
		(_name, entry) => {
			render(<Testimonials />);

			expect(screen.getByRole("link", { name: `${entry.name} on LinkedIn` })).toHaveAccessibleDescription(
				`${entry.role} ${entry.relationship} ${TESTIMONIALS_NEW_TAB_HINT}`,
			);
		},
	);

	describe("view all link", () => {
		it("points at the LinkedIn recommendations", () => {
			render(<Testimonials />);

			expect(screen.getByRole("link", { name: TESTIMONIALS_VIEW_ALL_LABEL })).toHaveAttribute("href", TESTIMONIALS_LINKEDIN_URL);
		});

		it("opens in a new tab with a safe rel", () => {
			render(<Testimonials />);

			const link = screen.getByRole("link", { name: TESTIMONIALS_VIEW_ALL_LABEL });

			expect(link).toHaveAttribute("target", "_blank");
			expect(link).toHaveAttribute("rel", "noopener noreferrer");
		});

		it("is described by the new tab hint", () => {
			render(<Testimonials />);

			expect(screen.getByRole("link", { name: TESTIMONIALS_VIEW_ALL_LABEL })).toHaveAccessibleDescription(TESTIMONIALS_NEW_TAB_HINT);
		});
	});

	it("renders the new tab hint element the links refer to", () => {
		const { container } = render(<Testimonials />);

		expect(container.querySelector(`#${TESTIMONIALS_NEW_TAB_HINT_ID}`)).toHaveTextContent(TESTIMONIALS_NEW_TAB_HINT);
	});
});
