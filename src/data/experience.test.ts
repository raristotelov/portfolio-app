import { experience } from "@/data/experience";

const entries = experience.map((entry) => [entry.company, entry] as const);

describe("experience data", () => {
	it.each(entries)("has an https url for %s", (_company, entry) => {
		expect(new URL(entry.url).protocol).toBe("https:");
	});
});
