import { useCallback, useSyncExternalStore } from "react";

function matchQuery(query: string) {
	return typeof window.matchMedia === "function" ? window.matchMedia(query) : null;
}

export function useMediaQuery(query: string) {
	const subscribe = useCallback(
		(onChange: () => void) => {
			const mediaQuery = matchQuery(query);

			mediaQuery?.addEventListener("change", onChange);

			return () => mediaQuery?.removeEventListener("change", onChange);
		},
		[query],
	);

	return useSyncExternalStore(
		subscribe,
		() => matchQuery(query)?.matches ?? false,
		() => false,
	);
}
