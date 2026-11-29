import type { StaticImageData } from "next/image";
import type { ComponentType, SVGProps } from "react";

export interface SkillImageIcon {
	kind: "image";
	src: StaticImageData;
}

export interface SkillInlineIcon {
	kind: "inline";
	Component: ComponentType<SVGProps<SVGSVGElement>>;
}

export type SkillIcon = SkillImageIcon | SkillInlineIcon;

export interface Skill {
	name: string;
	icon: SkillIcon;
}
