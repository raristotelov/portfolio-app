import { useEffect, useRef, type RefObject } from "react";
import { hasExceededDragThreshold } from "@/lib/marqueeMovement";

interface TapStart {
	pointerId: number;
	x: number;
	y: number;
}

export function useOutsideTap(containerRef: RefObject<HTMLElement | null>, isActive: boolean, onOutsideTap: () => void) {
	const onOutsideTapRef = useRef(onOutsideTap);

	useEffect(() => {
		onOutsideTapRef.current = onOutsideTap;
	});

	useEffect(() => {
		if (!isActive) {
			return;
		}

		let tapStart: TapStart | null = null;

		function isOutside(target: EventTarget | null) {
			const container = containerRef.current;

			return target instanceof Node && container !== null && !container.contains(target);
		}

		function handlePointerDown(event: PointerEvent) {
			tapStart = event.isPrimary && isOutside(event.target) ? { pointerId: event.pointerId, x: event.clientX, y: event.clientY } : null;
		}

		function handlePointerUp(event: PointerEvent) {
			const start = tapStart;

			tapStart = null;

			if (
				!start ||
				start.pointerId !== event.pointerId ||
				hasExceededDragThreshold(Math.hypot(event.clientX - start.x, event.clientY - start.y))
			) {
				return;
			}

			onOutsideTapRef.current();
		}

		function handlePointerCancel() {
			tapStart = null;
		}

		document.addEventListener("pointerdown", handlePointerDown);
		document.addEventListener("pointerup", handlePointerUp);
		document.addEventListener("pointercancel", handlePointerCancel);

		return () => {
			document.removeEventListener("pointerdown", handlePointerDown);
			document.removeEventListener("pointerup", handlePointerUp);
			document.removeEventListener("pointercancel", handlePointerCancel);
		};
	}, [containerRef, isActive]);
}
