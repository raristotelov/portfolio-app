import type { StaticImageData } from "next/image";

export interface Testimonial {
	quote: string;
	name: string;
	role: string;
	relationship: string;
	initials: string;
	photo?: StaticImageData;
	linkedin: string;
}
