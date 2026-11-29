import { render, screen, within } from "@testing-library/react";
import { experience } from "@/data/experience";
import ExperienceCard from "./ExperienceCard";

const entries = experience.map((entry) => [entry.company, entry] as const);

function getImagePaths(container: HTMLElement) {
	return Array.from(container.querySelectorAll("img")).map((image) => {
		const url = new URL(image.getAttribute("src") ?? "", "http://localhost");

		return url.searchParams.get("url") ?? url.pathname;
	});
}

describe("ExperienceCard", () => {
	describe.each(entries)("%s", (_company, entry) => {
		it("renders a logo link to the company url", () => {
			render(<ExperienceCard entry={entry} />);

			expect(screen.getByRole("link", { name: entry.company })).toHaveAttribute("href", entry.url);
		});

		it("opens the logo link in a new tab", () => {
			render(<ExperienceCard entry={entry} />);

			expect(screen.getByRole("link", { name: entry.company })).toHaveAttribute("target", "_blank");
		});

		it("protects the new tab with noopener and noreferrer", () => {
			render(<ExperienceCard entry={entry} />);

			const rel = screen.getByRole("link", { name: entry.company }).getAttribute("rel") ?? "";

			expect(rel.split(/\s+/)).toEqual(expect.arrayContaining(["noopener", "noreferrer"]));
		});

		it("keeps the company name as the heading name", () => {
			render(<ExperienceCard entry={entry} />);

			expect(screen.getByRole("heading", { level: 3, name: entry.company })).toBeInTheDocument();
		});

		it("places the logo link inside the heading", () => {
			render(<ExperienceCard entry={entry} />);

			const heading = screen.getByRole("heading", { level: 3, name: entry.company });

			expect(within(heading).getByRole("link", { name: entry.company })).toBeInTheDocument();
		});

		it("renders the logo files from the data", () => {
			const { container } = render(<ExperienceCard entry={entry} />);

			const expectedPaths = [entry.logo.lightSrc, entry.logo.darkSrc].filter((src): src is string => Boolean(src));

			expect(getImagePaths(container)).toEqual(expectedPaths);
		});

		it("renders decorative logo images with empty alt text", () => {
			const { container } = render(<ExperienceCard entry={entry} />);

			container.querySelectorAll("img").forEach((image) => {
				expect(image).toHaveAttribute("alt", "");
			});
		});

		it("renders the duration after the dates", () => {
			render(<ExperienceCard entry={entry} />);

			const dates = screen.getByText(entry.dates).closest("p");

			expect(dates).toHaveTextContent(`${entry.dates} · ${entry.duration}`);
		});
	});

	it("renders both a light and a dark logo for entries that have a dark logo", () => {
		const entryWithDarkLogo = experience.find((entry) => entry.logo.darkSrc);

		if (!entryWithDarkLogo) {
			throw new Error("No entry with a dark logo in the data");
		}

		const { container } = render(<ExperienceCard entry={entryWithDarkLogo} />);

		expect(container.querySelectorAll("img")).toHaveLength(2);
	});

	it("renders a single logo for entries without a dark logo", () => {
		const entryWithoutDarkLogo = experience.find((entry) => !entry.logo.darkSrc);

		if (!entryWithoutDarkLogo) {
			throw new Error("No entry without a dark logo in the data");
		}

		const { container } = render(<ExperienceCard entry={entryWithoutDarkLogo} />);

		expect(container.querySelectorAll("img")).toHaveLength(1);
	});

	it("leaves the card idle when scroll reveal is unavailable", () => {
		const { container } = render(<ExperienceCard entry={experience[0]} />);

		expect(container.querySelector("article")).toHaveAttribute("data-reveal", "idle");
	});
});
