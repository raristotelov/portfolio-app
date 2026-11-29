import type { Experience } from "@/types/experience";

export const experience: Experience[] = [
	{
		company: "TeaCode",
		dates: "Nov 2025 — Present",
		role: "Freelance Full-Stack Developer",
		projects: [
			{
				title: "Internal operations platform",
				description:
					"Sole developer, working directly with the client on requirements, prioritization, and daily iteration. Included user management, operation tracking, history, and summary dashboards.",
			},
			{
				title: "Fintech marketing site",
				description:
					"Sole developer on a full redesign and CMS implementation, working directly with client and designer. Implemented designer mockups as flexible Payload CMS blocks, giving the client control over page creation.",
			},
			{
				title: "Professional sports league platform",
				description:
					"Contributed to a CMS migration from Directus to Payload, recreating pages as CMS-managed blocks. Continued expanding CMS coverage by converting legacy pages and creating new section types. Shipped features such as an event listing page with list and map views, URL-synced filtering, and Snowflake data sync.",
			},
		],
	},
	{
		company: "DevTeamBG",
		dates: "Apr 2025 — Oct 2025",
		role: "Full-Stack Developer",
		bullets: [
			"Contributed to a full-stack migration for a digital advertising platform, from Vue.js and Django to React, Next.js, and Express.",
			"Reimplemented core data tables and multi-step forms as modern frontend components.",
			"Built RESTful APIs to replace legacy backend services while preserving existing features.",
		],
	},
	{
		company: "DC Byte",
		dates: "Apr 2021 — Apr 2025",
		role: "Full-Stack Web Developer",
		bullets: [
			"Built interactive UIs and GraphQL resolvers powering the platform's core functionality, plus REST APIs for broader integration.",
			"Developed the platform's flagship analytics section with Semiotic for interactive data visualization.",
			"Conducted regular security audits using Burp Suite and other tools to identify and resolve vulnerabilities.",
		],
	},
];
