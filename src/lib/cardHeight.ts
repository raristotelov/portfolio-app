export function getTallestHeight(heights: number[]) {
	if (heights.length === 0) {
		return 0;
	}

	return Math.ceil(Math.max(...heights));
}

export function parsePixels(value: string) {
	const pixels = Number.parseFloat(value);

	return Number.isFinite(pixels) ? pixels : 0;
}
