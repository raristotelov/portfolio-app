import { getTallestHeight, parsePixels } from "./cardHeight";

describe("getTallestHeight", () => {
	it("returns the tallest of the heights", () => {
		expect(getTallestHeight([300, 412, 380])).toBe(412);
	});

	it("rounds a fractional height up so nothing is clipped", () => {
		expect(getTallestHeight([300, 300.2])).toBe(301);
	});

	it("returns zero for no cards", () => {
		expect(getTallestHeight([])).toBe(0);
	});
});

describe("parsePixels", () => {
	it("parses a pixel value", () => {
		expect(parsePixels("16px")).toBe(16);
	});

	it("parses a fractional pixel value", () => {
		expect(parsePixels("12.5px")).toBe(12.5);
	});

	it("falls back to zero for an empty value", () => {
		expect(parsePixels("")).toBe(0);
	});

	it("falls back to zero for a keyword", () => {
		expect(parsePixels("normal")).toBe(0);
	});
});
