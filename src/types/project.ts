export interface ProjectScreenshot {
	src: string;
	label: string;
}

export interface ProjectLinks {
	live?: string;
	code?: string;
	figma?: string;
}

export type ProjectSwitchDirection = -1 | 0 | 1;

export interface ProjectSlotRect {
	x: number;
	y: number;
	width: number;
	height: number;
}

export interface Project {
	name: string;
	description: string;
	stack: string[];
	screenshots: ProjectScreenshot[];
	links: ProjectLinks;
}
