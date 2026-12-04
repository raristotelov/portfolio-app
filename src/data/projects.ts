import type { Project } from "@/types/project";

const EXAMPLE_DIR = "/projects/examples";
const PLACEHOLDER_LINKS = { live: "#", code: "#", figma: "#" };

export const projects: Project[] = [
	{
		name: "Console",
		year: "2026",
		tag: "Personal",
		description:
			"Native desktop assistant with an embedded terminal and voice loop. Built as a cross-platform Electron app. Designed to feel like a first-party macOS tool while staying cross-platform, with keyboard-driven navigation, a context-aware terminal pane, and voice commands wired through a local LLM.",
		stack: ["Electron", "TypeScript", "React", "Voice"],
		screenshots: [
			{ src: `${EXAMPLE_DIR}/example-1.jpg`, label: "Main" },
			{ src: `${EXAMPLE_DIR}/example-2.jpg`, label: "Terminal" },
			{ src: `${EXAMPLE_DIR}/example-3.avif`, label: "Voice" },
			{ src: `${EXAMPLE_DIR}/example-4.webp`, label: "Settings" },
		],
		links: PLACEHOLDER_LINKS,
	},
	{
		name: "ShareSnap",
		year: "2026",
		tag: "Personal",
		description:
			"Full-stack photo-sharing app with authentication, feeds, likes, and image uploads. Explore page driven by trending signals, direct messaging, and a profile view with grid/list toggles.",
		stack: ["React", "Node.js", "MongoDB"],
		screenshots: [
			{ src: `${EXAMPLE_DIR}/example-2.jpg`, label: "Feed" },
			{ src: `${EXAMPLE_DIR}/example-3.avif`, label: "Profile" },
			{ src: `${EXAMPLE_DIR}/example-4.webp`, label: "Upload" },
			{ src: `${EXAMPLE_DIR}/example-5.jpg`, label: "Explore" },
		],
		links: PLACEHOLDER_LINKS,
	},
	{
		name: "Applied",
		year: "2026",
		tag: "Personal",
		description:
			"Personal tool to track job applications, pipeline stages, and follow-ups, with a dashboard and stats view. Built because every other option on the market either tries to do too much or feels like a 2014 spreadsheet.",
		stack: ["Next.js", "TypeScript", "Supabase"],
		screenshots: [
			{ src: `${EXAMPLE_DIR}/example-3.avif`, label: "Dashboard" },
			{ src: `${EXAMPLE_DIR}/example-4.webp`, label: "Kanban" },
			{ src: `${EXAMPLE_DIR}/example-5.jpg`, label: "Stats" },
			{ src: `${EXAMPLE_DIR}/example-6.jpg`, label: "Detail" },
		],
		links: PLACEHOLDER_LINKS,
	},
	{
		name: "The Arcade",
		year: "2026",
		tag: "Personal",
		description:
			"A collection of handcrafted browser games with canvas-based rendering and physics. Three games so far, all built from scratch without a game engine, just to see how far raw canvas and TypeScript can get.",
		stack: ["TypeScript", "Canvas", "HTML5"],
		screenshots: [
			{ src: `${EXAMPLE_DIR}/example-4.webp`, label: "Home" },
			{ src: `${EXAMPLE_DIR}/example-5.jpg`, label: "Game A" },
			{ src: `${EXAMPLE_DIR}/example-6.jpg`, label: "Game B" },
			{ src: `${EXAMPLE_DIR}/example-7.jpg`, label: "Game C" },
		],
		links: PLACEHOLDER_LINKS,
	},
	{
		name: "Remind",
		year: "2025",
		tag: "Personal",
		description:
			'Natural-language reminder app. You type "remind me to call mom next Tuesday at 6" and it parses the intent, sets the trigger, and nudges you through push, email, or Slack. Built as a weekend project that ended up replacing three other apps I was using.',
		stack: ["Next.js", "TypeScript", "PostgreSQL"],
		screenshots: [
			{ src: `${EXAMPLE_DIR}/example-5.jpg`, label: "Compose" },
			{ src: `${EXAMPLE_DIR}/example-6.jpg`, label: "List" },
			{ src: `${EXAMPLE_DIR}/example-7.jpg`, label: "Detail" },
		],
		links: PLACEHOLDER_LINKS,
	},
	{
		name: "Weatherly",
		year: "2025",
		tag: "Personal",
		description:
			"Weather dashboard with historical trends, side-by-side city comparisons, and clean data visualizations. An exercise in making weather data actually useful instead of just showing today's temperature on a gradient.",
		stack: ["React", "D3", "TypeScript"],
		screenshots: [
			{ src: `${EXAMPLE_DIR}/example-6.jpg`, label: "Today" },
			{ src: `${EXAMPLE_DIR}/example-7.jpg`, label: "Compare" },
			{ src: `${EXAMPLE_DIR}/example-8.jpg`, label: "Historical" },
			{ src: `${EXAMPLE_DIR}/example-1.jpg`, label: "Map" },
		],
		links: PLACEHOLDER_LINKS,
	},
	{
		name: "Shipwise",
		year: "2025",
		tag: "Personal",
		description:
			"Package tracking aggregator that pulls from multiple carriers (FedEx, UPS, DHL, USPS) into one timeline. Add a tracking number once, see every update in a unified view with delivery predictions.",
		stack: ["Node.js", "React", "Redis"],
		screenshots: [
			{ src: `${EXAMPLE_DIR}/example-7.jpg`, label: "Timeline" },
			{ src: `${EXAMPLE_DIR}/example-8.jpg`, label: "Add" },
			{ src: `${EXAMPLE_DIR}/example-1.jpg`, label: "Predict" },
		],
		links: PLACEHOLDER_LINKS,
	},
	{
		name: "Flashdeck",
		year: "2024",
		tag: "Personal",
		description:
			"Spaced repetition flashcard app with markdown support, image embedding, and a review algorithm based on SM-2. Built because Anki's UX makes my eyes hurt and the subscription-based alternatives felt predatory.",
		stack: ["Next.js", "Supabase", "TypeScript"],
		screenshots: [
			{ src: `${EXAMPLE_DIR}/example-8.jpg`, label: "Deck" },
			{ src: `${EXAMPLE_DIR}/example-1.jpg`, label: "Review" },
			{ src: `${EXAMPLE_DIR}/example-2.jpg`, label: "Stats" },
			{ src: `${EXAMPLE_DIR}/example-3.avif`, label: "Edit" },
		],
		links: PLACEHOLDER_LINKS,
	},
];
