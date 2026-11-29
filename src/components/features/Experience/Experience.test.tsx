import { render, screen, within } from "@testing-library/react";
import { EXPERIENCE_NEW_TAB_HINT } from "@/constants/experience";
import { experience } from "@/data/experience";
import type { Experience as ExperienceEntry } from "@/types/experience";
import Experience from "./Experience";

function getCard(entry: ExperienceEntry) {
	const heading = screen.getByRole("heading", { level: 3, name: entry.company });
	const card = heading.closest("article");

	if (!card) {
		throw new Error(`Card for ${entry.company} not rendered`);
	}

	return card;
}

describe("Experience", () => {
	it("has the experience section id", () => {
		const { container } = render(<Experience />);

		expect(container.querySelector("section")).toHaveAttribute("id", "experience");
	});

	it("has an accessible section heading", () => {
		render(<Experience />);

		expect(screen.getByRole("heading", { level: 2, name: "Experience" })).toBeInTheDocument();
	});

	it("renders one card per entry in the data file", () => {
		render(<Experience />);

		expect(screen.getAllByRole("article")).toHaveLength(experience.length);
	});

	it.each(experience.map((entry) => [entry.company, entry] as const))("renders the company, dates and role for %s", (_company, entry) => {
		render(<Experience />);

		const card = within(getCard(entry));

		expect(card.getByRole("heading", { level: 3, name: entry.company })).toBeInTheDocument();
		expect(card.getByText(entry.dates)).toBeInTheDocument();
		expect(card.getByText(entry.role)).toBeInTheDocument();
	});

	it.each(experience.map((entry) => [entry.company, entry] as const))("renders the projects or bullets for %s", (_company, entry) => {
		render(<Experience />);

		const card = within(getCard(entry));

		if ("projects" in entry) {
			expect(card.getAllByRole("listitem")).toHaveLength(entry.projects.length);

			entry.projects.forEach((project) => {
				expect(card.getByText(project.title)).toBeInTheDocument();
				expect(card.getByText(project.description)).toBeInTheDocument();
			});
		} else {
			expect(card.getAllByRole("listitem")).toHaveLength(entry.bullets.length);

			entry.bullets.forEach((bullet) => {
				expect(card.getByText(bullet)).toBeInTheDocument();
			});
		}
	});

	it.each(experience.map((entry) => [entry.company, entry] as const))(
		"describes the %s logo link as opening in a new tab while the heading keeps the company name",
		(_company, entry) => {
			render(<Experience />);

			const card = within(getCard(entry));
			const link = card.getByRole("link", { name: entry.company });

			expect(link).toHaveAccessibleDescription(EXPERIENCE_NEW_TAB_HINT);
			expect(card.getByRole("heading", { level: 3 })).toHaveAccessibleName(entry.company);
		},
	);
});
