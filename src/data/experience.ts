import dcbyteLogo from "@/assets/experience/dcbyte.svg";
import devteambgDarkLogo from "@/assets/experience/devteambg-dark.svg";
import devteambgLightLogo from "@/assets/experience/devteambg-light.svg";
import teacodeDarkLogo from "@/assets/experience/teacode-dark.svg";
import teacodeLightLogo from "@/assets/experience/teacode-light.svg";
import type { Experience } from "@/types/experience";

export const experience: Experience[] = [
	{
		company: "TeaCode",
		url: "https://www.teacode.io/",
		logo: { light: teacodeLightLogo, dark: teacodeDarkLogo },
		dates: "Nov 2025 — Present",
		duration: "1 yr",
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
		url: "https://www.devteam.bg",
		logo: { light: devteambgLightLogo, dark: devteambgDarkLogo, tall: true },
		dates: "Apr 2025 — Oct 2025",
		duration: "6 mos",
		role: "Full-Stack Developer",
		bullets: [
			"Contributed to a full-stack migration for a digital advertising platform, from Vue.js and Django to React, Next.js, and Express.",
			"Reimplemented core data tables and multi-step forms as modern frontend components.",
			"Built RESTful APIs to replace legacy backend services while preserving existing features.",
		],
	},
	{
		company: "DC Byte",
		url: "https://www.dcbyte.com/",
		logo: { light: dcbyteLogo },
		dates: "Apr 2021 — Apr 2025",
		duration: "4 yrs",
		role: "Full-Stack Web Developer",
		bullets: [
			"Built interactive UIs and GraphQL resolvers powering the platform's core functionality, plus REST APIs for broader integration.",
			"Developed the platform's flagship analytics section with Semiotic for interactive data visualization.",
			"Conducted regular security audits using Burp Suite and other tools to identify and resolve vulnerabilities.",
		],
	},
];
