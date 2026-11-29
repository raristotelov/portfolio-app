"use client";

import type { ReactNode } from "react";
import { useRevealOnScroll } from "@/hooks/useRevealOnScroll";
import styles from "./Reveal.module.scss";

interface RevealProps {
	children: ReactNode;
}

export default function Reveal({ children }: RevealProps) {
	const { ref, status, revealDelayMs } = useRevealOnScroll<HTMLDivElement>();

	return (
		<div
			ref={ref}
			className={styles.reveal}
			data-reveal={status}
			style={revealDelayMs > 0 ? { animationDelay: `${revealDelayMs}ms` } : undefined}
		>
			{children}
		</div>
	);
}
