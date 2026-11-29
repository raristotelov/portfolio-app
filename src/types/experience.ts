import type { StaticImageData } from "next/image";

export interface ExperienceProject {
	title: string;
	description: string;
}

export interface ExperienceLogo {
	light: StaticImageData;
	dark?: StaticImageData;
	tall?: boolean;
}

interface ExperienceBase {
	company: string;
	url: string;
	logo: ExperienceLogo;
	dates: string;
	duration: string;
	role: string;
}

export interface ExperienceWithProjects extends ExperienceBase {
	projects: ExperienceProject[];
}

export interface ExperienceWithBullets extends ExperienceBase {
	bullets: string[];
}

export type Experience = ExperienceWithProjects | ExperienceWithBullets;
