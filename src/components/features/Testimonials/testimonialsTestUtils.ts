import { act } from "@testing-library/react";

export interface TextMetrics {
	scrollHeight: number;
	clientHeight: number;
}

export const CLAMPED_TEXT: TextMetrics = { scrollHeight: 200, clientHeight: 100 };
export const UNCLAMPED_TEXT: TextMetrics = { scrollHeight: 100, clientHeight: 100 };

export class FakeResizeObserver implements ResizeObserver {
	static instances: FakeResizeObserver[] = [];

	private readonly callback: ResizeObserverCallback;

	disconnected = false;

	constructor(callback: ResizeObserverCallback) {
		this.callback = callback;
		FakeResizeObserver.instances.push(this);
	}

	observe() {
		this.trigger();
	}

	unobserve() {
		this.disconnected = true;
	}

	disconnect() {
		this.disconnected = true;
	}

	trigger() {
		this.callback([], this);
	}
}

export function fireTransitionEnd(element: Element, propertyName: string) {
	const event = new Event("transitionend", { bubbles: true });

	Object.defineProperty(event, "propertyName", { value: propertyName });

	act(() => {
		element.dispatchEvent(event);
	});
}

export function firePointerLeave(element: Element, pointerType: string) {
	const event = new Event("pointerout", { bubbles: true });

	Object.defineProperty(event, "pointerType", { value: pointerType });

	act(() => {
		element.dispatchEvent(event);
	});
}

export interface PointerInit {
	pointerId: number;
	pointerType: string;
	clientX: number;
	isPrimary?: boolean;
	button?: number;
	buttons?: number;
}

const PRIMARY_BUTTON_MASK = 1;
const RELEASED_TYPES = ["pointerup", "pointercancel"];

export function firePointer(element: Element, type: "pointerdown" | "pointermove" | "pointerup" | "pointercancel", init: PointerInit) {
	const { pointerId, pointerType, isPrimary = true, clientX, button = 0, buttons = RELEASED_TYPES.includes(type) ? 0 : PRIMARY_BUTTON_MASK } = init;
	const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX, button, buttons });

	Object.defineProperties(event, {
		pointerId: { value: pointerId },
		pointerType: { value: pointerType },
		isPrimary: { value: isPrimary },
	});

	act(() => {
		element.dispatchEvent(event);
	});
}

export function stubTextMeasurement(metrics: TextMetrics) {
	const originalResizeObserver = globalThis.ResizeObserver;

	FakeResizeObserver.instances = [];
	globalThis.ResizeObserver = FakeResizeObserver;
	jest.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(metrics.scrollHeight);
	jest.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(metrics.clientHeight);

	return function restoreTextMeasurement() {
		globalThis.ResizeObserver = originalResizeObserver;
		FakeResizeObserver.instances = [];
		jest.restoreAllMocks();
	};
}
