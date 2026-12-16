import { useSyncExternalStore } from "react";
import { PAGE_ZOOM_SCALE_TOLERANCE } from "@/constants/projects";

function subscribe(onChange: () => void) {
	const { visualViewport } = window;

	visualViewport?.addEventListener("resize", onChange);

	return () => visualViewport?.removeEventListener("resize", onChange);
}

function readIsPageZoomed() {
	return (window.visualViewport?.scale ?? 1) > 1 + PAGE_ZOOM_SCALE_TOLERANCE;
}

export function useIsPageZoomed() {
	return useSyncExternalStore(subscribe, readIsPageZoomed, () => false);
}
