import type { Project } from "@/types/project";

export const FIRST_PROJECT_NAME = "Alpha";
export const SECOND_PROJECT_NAME = "Beta";
export const THIRD_PROJECT_NAME = "Gamma";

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
