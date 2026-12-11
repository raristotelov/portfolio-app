import { fireEvent } from "@testing-library/react";
import { PROJECT_POPUP_FULL_SCREEN_LAYOUT, PROJECT_POPUP_LAYOUT_PROPERTY } from "@/constants/projects";
import type { Project } from "@/types/project";

export const FIRST_PROJECT_NAME = "Alpha";
export const SECOND_PROJECT_NAME = "Beta";
export const THIRD_PROJECT_NAME = "Gamma";

const SWIPE_START_X_PX = 300;
const SWIPE_Y_PX = 100;
const SWIPE_START_TIME_MS = 1000;

class TestPointerEvent extends MouseEvent {
	readonly pointerType: string;
	readonly isPrimary: boolean;
	readonly pointerId: number;

	constructor(type: string, init: PointerEventInit = {}) {
		super(type, init);
		this.pointerType = init.pointerType ?? "touch";
		this.isPrimary = init.isPrimary ?? true;
		this.pointerId = init.pointerId ?? 1;
	}
}

export function installPointerEventShim() {
	const original = Object.getOwnPropertyDescriptor(window, "PointerEvent");

	Object.defineProperty(window, "PointerEvent", { value: TestPointerEvent, configurable: true, writable: true });

	return () => {
		if (original) {
			Object.defineProperty(window, "PointerEvent", original);
		} else {
			Reflect.deleteProperty(window, "PointerEvent");
		}
	};
}

export async function swipe(target: Element, deltaX: number, durationMs: number) {
	await Promise.resolve();

	let nowMs = SWIPE_START_TIME_MS;
	const clock = jest.spyOn(performance, "now").mockImplementation(() => nowMs);

	fireEvent.pointerDown(target, { clientX: SWIPE_START_X_PX, clientY: SWIPE_Y_PX });
	await Promise.resolve();
	nowMs += durationMs;
	fireEvent.pointerMove(window, { clientX: SWIPE_START_X_PX + deltaX, clientY: SWIPE_Y_PX });
	fireEvent.pointerUp(window, { clientX: SWIPE_START_X_PX + deltaX, clientY: SWIPE_Y_PX });

	clock.mockRestore();
}

export function installFullScreenLayout() {
	let isFullScreen = true;
	const readLayout = jest.fn(() => (isFullScreen ? PROJECT_POPUP_FULL_SCREEN_LAYOUT : ""));
	const originalGetComputedStyle = window.getComputedStyle.bind(window);
	const spy = jest.spyOn(window, "getComputedStyle").mockImplementation((element, pseudoElement) => {
		const style = originalGetComputedStyle(element, pseudoElement);
		const readProperty = style.getPropertyValue.bind(style);

		return Object.assign(style, {
			getPropertyValue: (property: string) => (property === PROJECT_POPUP_LAYOUT_PROPERTY ? readLayout() : readProperty(property)),
		});
	});

	return {
		readLayout,
		setFullScreen: (value: boolean) => {
			isFullScreen = value;
		},
		restore: () => spy.mockRestore(),
	};
}

export function makeProject(overrides: Partial<Project> = {}): Project {
	return {
		name: FIRST_PROJECT_NAME,
		year: "2026",
		tag: "Personal",
		description: "A short description of the project.",
		stack: ["React", "TypeScript"],
		screenshots: [{ src: "/projects/alpha-1.jpg", label: "Main" }],
		links: {},
		...overrides,
	};
}

export function makeProjects(): Project[] {
	return [
		makeProject({ name: FIRST_PROJECT_NAME, screenshots: [{ src: "/projects/alpha-1.jpg", label: "Main" }] }),
		makeProject({ name: SECOND_PROJECT_NAME, screenshots: [{ src: "/projects/beta-1.jpg", label: "Main" }] }),
		makeProject({ name: THIRD_PROJECT_NAME, screenshots: [{ src: "/projects/gamma-1.jpg", label: "Main" }] }),
	];
}
