import { useEffect, useLayoutEffect, useRef } from "react";
import Image from "next/image";
import { PROJECT_PHOTO_SETTLE_MS } from "@/constants/projects";
import type { ProjectScreenshot } from "@/types/project";
import styles from "./ProjectPhotoZoom.module.scss";

interface PhotoStripProps {
	projectName: string;
	screenshots: ProjectScreenshot[];
	activeIndex: number;
	isLocked: boolean;
	onSelect: (index: number) => void;
}

export default function PhotoStrip({ projectName, screenshots, activeIndex, isLocked, onSelect }: PhotoStripProps) {
	const stripRef = useRef<HTMLDivElement>(null);
	const shownIndexRef = useRef(activeIndex);
	const settleTimerRef = useRef<number | undefined>(undefined);

	useLayoutEffect(() => {
		const strip = stripRef.current;

		if (!strip) {
			return;
		}

		const alignToShownPhoto = () => strip.scrollTo({ left: shownIndexRef.current * strip.clientWidth, behavior: "instant" });

		alignToShownPhoto();

		if (typeof ResizeObserver === "undefined") {
			return;
		}

		const observer = new ResizeObserver(alignToShownPhoto);

		observer.observe(strip);

		return () => observer.disconnect();
	}, []);

	useEffect(() => {
		const strip = stripRef.current;

		if (!strip || shownIndexRef.current === activeIndex) {
			return;
		}

		shownIndexRef.current = activeIndex;
		strip.scrollTo({ left: activeIndex * strip.clientWidth });
	}, [activeIndex]);

	useEffect(() => () => window.clearTimeout(settleTimerRef.current), []);

	function selectSettledPhoto() {
		const strip = stripRef.current;

		if (!strip || strip.clientWidth === 0) {
			return;
		}

		const settledIndex = Math.round(strip.scrollLeft / strip.clientWidth);

		if (settledIndex !== shownIndexRef.current) {
			shownIndexRef.current = settledIndex;
			onSelect(settledIndex);
		}
	}

	function waitForSettle() {
		window.clearTimeout(settleTimerRef.current);
		settleTimerRef.current = window.setTimeout(selectSettledPhoto, PROJECT_PHOTO_SETTLE_MS);
	}

	return (
		<div ref={stripRef} className={styles.strip} data-locked={isLocked} onScroll={waitForSettle}>
			{screenshots.map((screenshot, index) => (
				<div key={screenshot.src} className={styles.photo}>
					<Image
						src={screenshot.src}
						alt={index === activeIndex ? `${projectName} — ${screenshot.label}` : ""}
						fill
						sizes="(max-width: 1023px) 200vw, 100vw"
						loading={Math.abs(index - activeIndex) <= 1 ? "eager" : "lazy"}
						className={styles.image}
					/>
				</div>
			))}
		</div>
	);
}
