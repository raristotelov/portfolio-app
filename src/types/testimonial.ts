import type { StaticImageData } from "next/image";

export interface Testimonial {
	quote: string;
	name: string;
	role: string;
	date: string;
	relationship: string;
	initials: string;
	photo?: StaticImageData;
	linkedin: string;
}
