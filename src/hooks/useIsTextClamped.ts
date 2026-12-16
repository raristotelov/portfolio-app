import { useEffect, useRef, useState } from "react";
import { TEXT_CLAMP_TOLERANCE_PX } from "@/constants/testimonials";

export function useIsTextClamped<T extends HTMLElement>(isClampActive: boolean) {
	const ref = useRef<T>(null);
	const [isClamped, setIsClamped] = useState(false);
	const [fullHeight, setFullHeight] = useState(0);

	useEffect(() => {
		const element = ref.current;

		if (!element || typeof ResizeObserver === "undefined") {
			return;
		}

		const measureClamped = () => {
			setIsClamped(element.scrollHeight > element.clientHeight + TEXT_CLAMP_TOLERANCE_PX);
			setFullHeight(element.scrollHeight);
		};
		const growToContent = () => {
			if (element.scrollHeight > element.clientHeight) {
				setFullHeight(element.scrollHeight);
			}
		};
		const measure = isClampActive ? measureClamped : growToContent;
		const observer = new ResizeObserver(measure);

		observer.observe(element);
		document.fonts?.ready.then(measure);

		return () => observer.disconnect();
	}, [isClampActive]);

	return { ref, isClamped, fullHeight };
}
