import { existsSync } from "fs";
import path from "path";
import { experience } from "@/data/experience";

const PUBLIC_DIRECTORY = path.join(process.cwd(), "public");

const logoFiles = experience.flatMap((entry) =>
	[entry.logo.lightSrc, entry.logo.darkSrc].filter((src): src is string => Boolean(src)).map((src) => [entry.company, src] as const),
);

describe("experience data logos", () => {
	it("references at least one logo file", () => {
		expect(logoFiles.length).toBeGreaterThan(0);
	});

	it.each(logoFiles)("has an existing file under public/ for %s: %s", (_company, src) => {
		expect(src.startsWith("/")).toBe(true);
		expect(existsSync(path.join(PUBLIC_DIRECTORY, src))).toBe(true);
	});

	it.each(experience.map((entry) => [entry.company, entry] as const))("has a positive logo size for %s", (_company, entry) => {
		expect(entry.logo.width).toBeGreaterThan(0);
		expect(entry.logo.height).toBeGreaterThan(0);
	});

	it.each(experience.map((entry) => [entry.company, entry] as const))("has an https url for %s", (_company, entry) => {
		expect(new URL(entry.url).protocol).toBe("https:");
	});
});
