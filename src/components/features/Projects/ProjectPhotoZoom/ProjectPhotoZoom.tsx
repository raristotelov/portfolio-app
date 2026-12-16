import { useRef, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { animate, AnimatePresence, motion, useDragControls, useMotionValue, useTransform, type PanInfo } from "motion/react";
import { FiChevronLeft, FiChevronRight, FiX } from "react-icons/fi";
import {
	KEY_ARROW_LEFT,
	KEY_ARROW_RIGHT,
	PROJECT_PHOTO_CLOSE_LABEL,
	PROJECT_PHOTO_NEXT_LABEL,
	PROJECT_PHOTO_PREVIOUS_LABEL,
	PROJECT_PHOTO_PULL_CLOSE_PX,
	PROJECT_PHOTO_PULL_CLOSE_VELOCITY,
	PROJECT_PHOTO_PULL_FADE_PX,
	PROJECT_PHOTO_PULL_FADED_OPACITY,
	PROJECT_SCREEN_FADE,
	PROJECT_SCREEN_SLIDE,
} from "@/constants/projects";
import { useIsPageZoomed } from "@/hooks/useIsPageZoomed";
import { useModalDialog } from "@/hooks/useModalDialog";
import type { ProjectScreenshot } from "@/types/project";
import PhotoStrip from "./PhotoStrip";
import styles from "./ProjectPhotoZoom.module.scss";

const HIDDEN = { opacity: 0 };
const SHOWN = { opacity: 1 };

const PULL_CONSTRAINTS = { top: 0 };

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
	const isPageZoomed = useIsPageZoomed();
	const pullControls = useDragControls();
	const pullY = useMotionValue(0);
	const backdropOpacity = useTransform(pullY, [0, PROJECT_PHOTO_PULL_FADE_PX], [1, PROJECT_PHOTO_PULL_FADED_OPACITY]);
	const hasGallery = screenshots.length > 1;
	const hasPrevious = activeIndex > 0;
	const hasNext = activeIndex < screenshots.length - 1;
	const showPrevious = () => onSelect(activeIndex - 1);
	const showNext = () => onSelect(activeIndex + 1);

	useModalDialog(dialogRef, isOpen, onClose, {
		...(hasPrevious ? { [KEY_ARROW_LEFT]: showPrevious } : {}),
		...(hasNext ? { [KEY_ARROW_RIGHT]: showNext } : {}),
	});

	function startPull(event: PointerEvent<HTMLDivElement>) {
		event.stopPropagation();

		if (event.pointerType === "touch" && !isPageZoomed) {
			pullControls.start(event);
		}
	}

	function finishPull(_event: globalThis.PointerEvent | MouseEvent | TouchEvent, { offset, velocity }: PanInfo) {
		if (offset.y > PROJECT_PHOTO_PULL_CLOSE_PX || velocity.y > PROJECT_PHOTO_PULL_CLOSE_VELOCITY) {
			onClose();
		} else {
			animate(pullY, 0, PROJECT_SCREEN_SLIDE);
		}
	}

	return createPortal(
		<AnimatePresence onExitComplete={() => pullY.set(0)}>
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
					data-page-zoomed={isPageZoomed}
					onPointerDown={startPull}
				>
					<motion.div className={styles.backdrop} style={{ opacity: backdropOpacity }} onClick={onClose} />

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
						<motion.div
							style={{ y: pullY }}
							drag={isPageZoomed ? false : "y"}
							dragListener={false}
							dragControls={pullControls}
							dragDirectionLock
							dragMomentum={false}
							dragConstraints={PULL_CONSTRAINTS}
							dragElastic={0}
							onDragEnd={finishPull}
						>
							<PhotoStrip
								projectName={projectName}
								screenshots={screenshots}
								activeIndex={activeIndex}
								isLocked={isPageZoomed}
								onSelect={onSelect}
							/>
						</motion.div>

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
