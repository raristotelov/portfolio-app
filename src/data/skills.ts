import dockerIcon from "@/assets/skills/docker.svg";
import gitIcon from "@/assets/skills/git.svg";
import javascriptIcon from "@/assets/skills/javascript.svg";
import mongodbIcon from "@/assets/skills/mongodb.svg";
import nodejsIcon from "@/assets/skills/nodejs.svg";
import postgresqlIcon from "@/assets/skills/postgresql.svg";
import reactIcon from "@/assets/skills/react.svg";
import supabaseIcon from "@/assets/skills/supabase.svg";
import tailwindcssIcon from "@/assets/skills/tailwindcss.svg";
import typescriptIcon from "@/assets/skills/typescript.svg";
import NextjsIcon from "@/components/ui/NextjsIcon";
import VercelIcon from "@/components/ui/VercelIcon";
import type { Skill } from "@/types/skill";

export const skills: Skill[] = [
	{ name: "JavaScript", icon: { kind: "image", src: javascriptIcon } },
	{ name: "TypeScript", icon: { kind: "image", src: typescriptIcon } },
	{ name: "React", icon: { kind: "image", src: reactIcon } },
	{ name: "Next.js", icon: { kind: "inline", Component: NextjsIcon } },
	{ name: "Tailwind CSS", icon: { kind: "image", src: tailwindcssIcon } },
	{ name: "Node.js", icon: { kind: "image", src: nodejsIcon } },
	{ name: "PostgreSQL", icon: { kind: "image", src: postgresqlIcon } },
	{ name: "Supabase", icon: { kind: "image", src: supabaseIcon } },
	{ name: "MongoDB", icon: { kind: "image", src: mongodbIcon } },
	{ name: "Docker", icon: { kind: "image", src: dockerIcon } },
	{ name: "Vercel", icon: { kind: "inline", Component: VercelIcon } },
	{ name: "Git", icon: { kind: "image", src: gitIcon } },
];
