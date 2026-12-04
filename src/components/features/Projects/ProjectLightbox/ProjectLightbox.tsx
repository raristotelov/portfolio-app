"use client";

import { useRef } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useIsPresent, type Variants } from "motion/react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import {
	KEY_ARROW_LEFT,
	KEY_ARROW_RIGHT,
	PROJECT_BACKDROP_FADE,
	PROJECT_CARD_HANDOVER_DELAY,
	PROJECT_CARD_HANDOVER_DURATION,
	PROJECT_CONTROLS_FADE_IN,
	PROJECT_DIALOG_TITLE_ID,
	PROJECT_NEXT_LABEL,
	PROJECT_PREVIOUS_LABEL,
	PROJECT_ZOOM_TRANSITION,
} from "@/constants/projects";
import { useModalDialog } from "@/hooks/useModalDialog";
import type { Project, ProjectSlotRect } from "@/types/project";
import ProjectCard from "../ProjectCard";
import ProjectPopup from "../ProjectPopup";
import styles from "./ProjectLightbox.module.scss";

export interface LightboxGeometry {
	slotRects: Record<string, ProjectSlotRect>;
	offscreenSlotNames: string[];
	popupWidth: number;
	viewportWidth: number;
	viewportHeight: number;
}

interface ProjectLightboxProps {
	project: Project | null;
	projectNumber: number;
	projectCount: number;
	geometry: LightboxGeometry | null;
	onClose: () => void;
	onPrevious: () => void;
	onNext: () => void;
	onExitComplete: () => void;
	onSwitchComplete: () => void;
}

const FADE_VARIANTS: Variants = {
	hidden: { opacity: 0, transition: PROJECT_BACKDROP_FADE },
	visible: { opacity: 1, transition: PROJECT_BACKDROP_FADE },
};

const CONTROLS_VARIANTS: Variants = {
	hidden: { opacity: 0, transition: PROJECT_BACKDROP_FADE },
	visible: { opacity: 1, transition: PROJECT_CONTROLS_FADE_IN },
};

function slotTransform(slot: ProjectSlotRect, geometry: LightboxGeometry) {
	return {
		x: slot.x + slot.width / 2 - geometry.viewportWidth / 2,
		y: slot.y + slot.height / 2 - geometry.viewportHeight / 2,
		scale: slot.width / geometry.popupWidth,
	};
}

function zoomVariants(projectName: string): Variants {
	return {
		enter: (geometry: LightboxGeometry) => {
			const slot = geometry.slotRects[projectName];

			return slot ? { ...slotTransform(slot, geometry), opacity: 1 } : { opacity: 0 };
		},
		visible: { x: 0, y: 0, scale: 1, opacity: 1, transition: PROJECT_ZOOM_TRANSITION },
		leave: (geometry: LightboxGeometry) => {
			const slot = geometry.slotRects[projectName];

			if (!slot || geometry.offscreenSlotNames.includes(projectName)) {
				return { ...(slot ? slotTransform(slot, geometry) : {}), opacity: 0, transition: PROJECT_ZOOM_TRANSITION };
			}

			return {
				...slotTransform(slot, geometry),
				opacity: 0,
				transition: {
					...PROJECT_ZOOM_TRANSITION,
					opacity: { delay: PROJECT_CARD_HANDOVER_DELAY, duration: PROJECT_CARD_HANDOVER_DURATION },
				},
			};
		},
	};
}

interface LightboxSlideProps {
	project: Project;
	geometry: LightboxGeometry;
	onClose: () => void;
}

function LightboxSlide({ project, geometry, onClose }: LightboxSlideProps) {
	const isPresent = useIsPresent();
	const slot = geometry.slotRects[project.name];
	const isShrinkingToCard = !isPresent && slot !== undefined;
	const cardScale = slot ? geometry.popupWidth / slot.width : 1;

	return (
		<motion.div
			className={styles.slide}
			data-shrinking={isShrinkingToCard}
			custom={geometry}
			variants={zoomVariants(project.name)}
			initial="enter"
			animate="visible"
			exit="leave"
		>
			{isShrinkingToCard ? (
				<div className={styles.cardStandIn} style={{ height: slot.height * cardScale }} inert>
					<div className={styles.cardStandInInner} style={{ width: slot.width, height: slot.height, scale: cardScale }}>
						<ProjectCard project={project} onSelect={onClose} />
					</div>
				</div>
			) : (
				<ProjectPopup project={project} titleId={PROJECT_DIALOG_TITLE_ID} onClose={onClose} />
			)}
		</motion.div>
	);
}

export default function ProjectLightbox({
	project,
	projectNumber,
	projectCount,
	geometry,
	onClose,
	onPrevious,
	onNext,
	onExitComplete,
	onSwitchComplete,
}: ProjectLightboxProps) {
	const dialogRef = useRef<HTMLDivElement>(null);
	const isOpen = project !== null && geometry !== null;
	const hasNeighbours = projectCount > 1;
	const hasPrevious = projectNumber > 1;
	const hasNext = projectNumber < projectCount;
	useModalDialog(dialogRef, isOpen, onClose, {
		...(hasPrevious ? { [KEY_ARROW_LEFT]: onPrevious } : {}),
		...(hasNext ? { [KEY_ARROW_RIGHT]: onNext } : {}),
	});

	return createPortal(
		<AnimatePresence onExitComplete={onExitComplete}>
			{isOpen ? (
				<motion.div
					key="overlay"
					ref={dialogRef}
					className={styles.overlay}
					role="dialog"
					aria-modal="true"
					aria-labelledby={PROJECT_DIALOG_TITLE_ID}
					initial="hidden"
					animate="visible"
					exit="hidden"
				>
					<motion.div className={styles.backdrop} variants={FADE_VARIANTS} onClick={onClose} />

					<div className={styles.frame} style={{ width: geometry.popupWidth }}>
						<AnimatePresence propagate custom={geometry} onExitComplete={onSwitchComplete}>
							<LightboxSlide key={project.name} project={project} geometry={geometry} onClose={onClose} />
						</AnimatePresence>

						{hasNeighbours ? (
							<motion.div className={styles.controls} variants={CONTROLS_VARIANTS}>
								<button
									type="button"
									className={`${styles.nav} ${styles.navPrevious}`}
									aria-label={PROJECT_PREVIOUS_LABEL}
									disabled={!hasPrevious}
									onClick={onPrevious}
								>
									<FiChevronLeft aria-hidden="true" />
								</button>

								<button
									type="button"
									className={`${styles.nav} ${styles.navNext}`}
									aria-label={PROJECT_NEXT_LABEL}
									disabled={!hasNext}
									onClick={onNext}
								>
									<FiChevronRight aria-hidden="true" />
								</button>

								<p className={styles.counter} aria-live="polite">
									{projectNumber} / {projectCount}
								</p>
							</motion.div>
						) : null}
					</div>
				</motion.div>
			) : null}
		</AnimatePresence>,
		document.body,
	);
}
