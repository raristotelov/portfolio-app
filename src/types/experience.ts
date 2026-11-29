export interface ExperienceProject {
	title: string;
	description: string;
}

interface ExperienceBase {
	company: string;
	dates: string;
	role: string;
}

export interface ExperienceWithProjects extends ExperienceBase {
	projects: ExperienceProject[];
}

export interface ExperienceWithBullets extends ExperienceBase {
	bullets: string[];
}

export type Experience = ExperienceWithProjects | ExperienceWithBullets;
