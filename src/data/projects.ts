import project1Photo1 from "@/assets/projects/project1-1.png";
import project1Photo2 from "@/assets/projects/project1-2.png";
import project1Photo3 from "@/assets/projects/project1-3.png";
import project1Photo4 from "@/assets/projects/project1-4.png";
import project1Photo5 from "@/assets/projects/project1-5.png";
import type { Project } from "@/types/project";

export const projects: Project[] = [
	{
		name: "ShareSnap",
		description:
			"A photo-sharing social app where you post photos, follow people, share 24-hour stories, like and comment, and get notified when others do. A Popular page surfaces trending posts from people you don't follow yet, and follow suggestions help you find new accounts. Try it with a ready-made demo account, no sign-up needed.",
		stack: ["React", "Node.js", "Express", "MongoDB", "Cloudinary", "Cypress"],
		screenshots: [
			{ src: project1Photo1.src, label: "Overview" },
			{ src: project1Photo2.src, label: "Comments & notifications" },
			{ src: project1Photo3.src, label: "Light & dark" },
			{ src: project1Photo4.src, label: "Stories" },
			{ src: project1Photo5.src, label: "Sharing & profile" },
		],
		links: {
			live: "https://sharesnap.app",
			code: "https://github.com/raristotelov/social-media-app",
			figma: "https://www.figma.com/design/bDyuGKpRh2vP1DlElilDaw/Social-Media-App-Design",
		},
	},
];
