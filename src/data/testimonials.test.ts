import { testimonials } from "./testimonials";

const LINKEDIN_PROFILE_PREFIX = "https://www.linkedin.com/in/";

describe("testimonials data", () => {
	it("has at least one entry", () => {
		expect(testimonials.length).toBeGreaterThan(0);
	});

	it("has a unique LinkedIn URL per entry, since it identifies the card", () => {
		const urls = testimonials.map((entry) => entry.linkedin);

		expect(new Set(urls).size).toBe(urls.length);
	});

	it.each(testimonials.map((entry) => [entry.name, entry] as const))("has no empty text field for %s", (_name, entry) => {
		const { quote, name, role, relationship, initials } = entry;

		[quote, name, role, relationship, initials].forEach((value) => expect(value.trim()).not.toBe(""));
	});

	it.each(testimonials.map((entry) => [entry.name, entry] as const))("links %s to a LinkedIn profile", (_name, entry) => {
		expect(entry.linkedin.startsWith(LINKEDIN_PROFILE_PREFIX)).toBe(true);
	});

	it.each(testimonials.map((entry) => [entry.name, entry] as const))("derives the initials of %s from their name", (_name, entry) => {
		const expected = entry.name
			.split(" ")
			.map((part) => part[0])
			.join("");

		expect(entry.initials).toBe(expected);
	});
});
