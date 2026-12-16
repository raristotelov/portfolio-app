import { useRef } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { FiChevronLeft, FiChevronRight, FiX } from "react-icons/fi";
import {
	KEY_ARROW_LEFT,
	KEY_ARROW_RIGHT,
	PROJECT_PHOTO_CLOSE_LABEL,
	PROJECT_PHOTO_NEXT_LABEL,
	PROJECT_PHOTO_PREVIOUS_LABEL,
	PROJECT_SCREEN_FADE,
} from "@/constants/projects";
import { useModalDialog } from "@/hooks/useModalDialog";
import type { ProjectScreenshot } from "@/types/project";
import styles from "./ProjectPhotoZoom.module.scss";

const HIDDEN = { opacity: 0 };
const SHOWN = { opacity: 1 };

interface ProjectPhotoZoomProps {
	projectName: string;
	screenshots: ProjectScreenshot[];
	activeIndex: number;
	isOpen: boolean;
	onSelect: (index: number) => void;
	onClose: () => void;
}

export default function ProjectPhotoZoom({ projectName, screenshots, activeIndex, isOpen, onSelect, onClose }: ProjectPhotoZoomProps) {
	const dialogRef = useRef<HTMLDivElement>(null);
	const hasGallery = screenshots.length > 1;
	const hasPrevious = activeIndex > 0;
	const hasNext = activeIndex < screenshots.length - 1;
	const showPrevious = () => onSelect(activeIndex - 1);
	const showNext = () => onSelect(activeIndex + 1);

	useModalDialog(dialogRef, isOpen, onClose, {
		...(hasPrevious ? { [KEY_ARROW_LEFT]: showPrevious } : {}),
		...(hasNext ? { [KEY_ARROW_RIGHT]: showNext } : {}),
	});

	return createPortal(
		<AnimatePresence>
			{isOpen ? (
				<motion.div
					key="zoom"
					ref={dialogRef}
					className={styles.zoom}
					role="dialog"
					aria-modal="true"
					aria-label={`${projectName} photos`}
					initial={HIDDEN}
					animate={SHOWN}
					exit={HIDDEN}
					transition={PROJECT_SCREEN_FADE}
				>
					<div className={styles.backdrop} onClick={onClose} />

					<button type="button" className={styles.close} aria-label={PROJECT_PHOTO_CLOSE_LABEL} onClick={onClose}>
						<FiX aria-hidden="true" />
					</button>

					{hasGallery ? (
						<button
							type="button"
							className={`${styles.nav} ${styles.navPrevious}`}
							aria-label={PROJECT_PHOTO_PREVIOUS_LABEL}
							disabled={!hasPrevious}
							onClick={showPrevious}
						>
							<FiChevronLeft aria-hidden="true" />
						</button>
					) : null}

					<div className={styles.stage}>
						<div className={styles.photo}>
							{screenshots.map((screenshot, index) => (
								<Image
									key={screenshot.src}
									src={screenshot.src}
									alt={index === activeIndex ? `${projectName} — ${screenshot.label}` : ""}
									fill
									sizes="100vw"
									className={styles.image}
									data-active={index === activeIndex}
								/>
							))}
						</div>

						{hasGallery ? (
							<p className={styles.counter} aria-live="polite">
								{activeIndex + 1} / {screenshots.length}
							</p>
						) : null}
					</div>

					{hasGallery ? (
						<button
							type="button"
							className={`${styles.nav} ${styles.navNext}`}
							aria-label={PROJECT_PHOTO_NEXT_LABEL}
							disabled={!hasNext}
							onClick={showNext}
						>
							<FiChevronRight aria-hidden="true" />
						</button>
					) : null}
				</motion.div>
			) : null}
		</AnimatePresence>,
		document.body,
	);
}
