import { useEffect, useRef, useState } from "react";
import { TEXT_CLAMP_TOLERANCE_PX } from "@/constants/testimonials";

export function useIsTextClamped<T extends HTMLElement>(isClampActive: boolean) {
	const ref = useRef<T>(null);
	const [isClamped, setIsClamped] = useState(false);
	const [fullHeight, setFullHeight] = useState(0);

	useEffect(() => {
		const element = ref.current;

		if (!element || !isClampActive || typeof ResizeObserver === "undefined") {
			return;
		}

		const measure = () => {
			setIsClamped(element.scrollHeight > element.clientHeight + TEXT_CLAMP_TOLERANCE_PX);
			setFullHeight(element.scrollHeight);
		};
		const observer = new ResizeObserver(measure);

		observer.observe(element);
		document.fonts?.ready.then(measure);

		return () => observer.disconnect();
	}, [isClampActive]);

	return { ref, isClamped, fullHeight };
}
