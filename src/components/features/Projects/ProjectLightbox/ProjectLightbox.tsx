"use client";

import { useId, useLayoutEffect, useRef, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useDragControls, useIsPresent, type PanInfo, type Variants } from "motion/react";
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
	PROJECT_SCREEN_FADE,
	PROJECT_SCREEN_SLIDE,
	PROJECT_SWIPE_EDGE_ELASTIC,
	PROJECT_SWIPE_OFFSET_THRESHOLD_PX,
	PROJECT_SWIPE_VELOCITY_THRESHOLD,
	PROJECT_ZOOM_TRANSITION,
} from "@/constants/projects";
import { useIsPageZoomed } from "@/hooks/useIsPageZoomed";
import { useModalDialog } from "@/hooks/useModalDialog";
import { fitPopup, type PopupFit, type PopupWidthLimits } from "@/lib/popupFit";
import type { Project, ProjectSlotRect, ProjectSwitchDirection } from "@/types/project";
import ProjectCard from "../ProjectCard";
import ProjectPopup from "../ProjectPopup";
import styles from "./ProjectLightbox.module.scss";

export interface LightboxGeometry {
	slotRects: Record<string, ProjectSlotRect>;
	offscreenSlotNames: string[];
	popupWidth: number;
	isCompact: boolean;
	isFullScreen: boolean;
	popupOffsetY: number;
	viewportWidth: number;
	viewportHeight: number;
}

interface SlideCustom {
	geometry: LightboxGeometry;
	direction: ProjectSwitchDirection;
}

interface ProjectLightboxProps {
	project: Project | null;
	projectNumber: number;
	projectCount: number;
	geometry: LightboxGeometry | null;
	switchDirection: ProjectSwitchDirection;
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

const FULL_SCREEN_CONTROLS_VARIANTS: Variants = {
	hidden: { opacity: 0, transition: PROJECT_SCREEN_FADE },
	visible: { opacity: 1, transition: PROJECT_SCREEN_FADE },
};

const SCREEN_VARIANTS: Variants = {
	enter: ({ direction }: SlideCustom) => (direction === 0 ? { x: 0, opacity: 0 } : { x: `${direction * 100}%`, opacity: 1 }),
	visible: ({ direction }: SlideCustom) => ({
		x: 0,
		opacity: 1,
		transition: direction === 0 ? PROJECT_SCREEN_FADE : PROJECT_SCREEN_SLIDE,
	}),
	leave: ({ direction }: SlideCustom) =>
		direction === 0 ? { opacity: 0, transition: PROJECT_SCREEN_FADE } : { x: `${-direction * 100}%`, transition: PROJECT_SCREEN_SLIDE },
};

function startsInHorizontalScroller(target: EventTarget, boundary: Element) {
	let element = target instanceof Element ? target : null;

	while (element && element !== boundary) {
		const { overflowX } = getComputedStyle(element);

		if ((overflowX === "auto" || overflowX === "scroll") && element.scrollWidth > element.clientWidth) {
			return true;
		}

		element = element.parentElement;
	}

	return false;
}

function slotTransform(slot: ProjectSlotRect, geometry: LightboxGeometry) {
	return {
		x: slot.x + slot.width / 2 - geometry.viewportWidth / 2,
		y: slot.y + slot.height / 2 - (geometry.viewportHeight / 2 + geometry.popupOffsetY),
		scale: slot.width / geometry.popupWidth,
	};
}

function zoomVariants(projectName: string): Variants {
	return {
		enter: ({ geometry }: SlideCustom) => {
			const slot = geometry.slotRects[projectName];

			return slot ? { ...slotTransform(slot, geometry), opacity: 1 } : { opacity: 0 };
		},
		visible: { x: 0, y: 0, scale: 1, opacity: 1, transition: PROJECT_ZOOM_TRANSITION },
		leave: ({ geometry }: SlideCustom) => {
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
	custom: SlideCustom;
	hasPrevious: boolean;
	hasNext: boolean;
	isPageZoomed: boolean;
	onClose: () => void;
	onPrevious: () => void;
	onNext: () => void;
}

function LightboxSlide({ project, custom, hasPrevious, hasNext, isPageZoomed, onClose, onPrevious, onNext }: LightboxSlideProps) {
	const isPresent = useIsPresent();
	const dragControls = useDragControls();
	const { geometry } = custom;
	const slot = geometry.slotRects[project.name];
	const isShrinkingToCard = !geometry.isFullScreen && !isPresent && slot !== undefined;
	const cardScale = slot ? geometry.popupWidth / slot.width : 1;
	const canSwipe = geometry.isFullScreen && isPresent && !isPageZoomed && (hasPrevious || hasNext);

	function startSwipe(event: PointerEvent<HTMLDivElement>) {
		if (canSwipe && !startsInHorizontalScroller(event.target, event.currentTarget)) {
			dragControls.start(event);
		}
	}

	function finishSwipe(_event: globalThis.PointerEvent | MouseEvent | TouchEvent, { offset, velocity }: PanInfo) {
		const isSwipeToNext = offset.x < -PROJECT_SWIPE_OFFSET_THRESHOLD_PX || velocity.x < -PROJECT_SWIPE_VELOCITY_THRESHOLD;
		const isSwipeToPrevious = offset.x > PROJECT_SWIPE_OFFSET_THRESHOLD_PX || velocity.x > PROJECT_SWIPE_VELOCITY_THRESHOLD;

		if (isSwipeToNext && hasNext) {
			onNext();
		} else if (isSwipeToPrevious && hasPrevious) {
			onPrevious();
		}
	}

	return (
		<motion.div
			className={styles.slide}
			data-shrinking={isShrinkingToCard}
			data-swipeable={canSwipe}
			custom={custom}
			variants={geometry.isFullScreen ? SCREEN_VARIANTS : zoomVariants(project.name)}
			initial="enter"
			animate="visible"
			exit="leave"
			drag={canSwipe ? "x" : false}
			dragListener={false}
			dragControls={dragControls}
			dragDirectionLock
			dragConstraints={{ left: 0, right: 0 }}
			dragElastic={{ left: hasNext ? 1 : PROJECT_SWIPE_EDGE_ELASTIC, right: hasPrevious ? 1 : PROJECT_SWIPE_EDGE_ELASTIC }}
			onPointerDown={startSwipe}
			onDragEnd={finishSwipe}
		>
			{isShrinkingToCard ? (
				<div className={styles.cardStandIn} style={{ height: slot.height * cardScale }} inert>
					<div className={styles.cardStandInInner} style={{ width: slot.width, height: slot.height, scale: cardScale }}>
						<ProjectCard project={project} onSelect={onClose} />
					</div>
				</div>
			) : (
				<ProjectPopup project={project} titleId={PROJECT_DIALOG_TITLE_ID} isCompact={geometry.isCompact} onClose={onClose} />
			)}
		</motion.div>
	);
}

interface ProjectPopupSizerProps {
	project: Project;
	limits: PopupWidthLimits;
	onSized: (fit: PopupFit) => void;
}

const ignoreClose = () => {};

export function ProjectPopupSizer({ project, limits, onSized }: ProjectPopupSizerProps) {
	const normalStageRef = useRef<HTMLDivElement>(null);
	const normalFrameRef = useRef<HTMLDivElement>(null);
	const compactStageRef = useRef<HTMLDivElement>(null);
	const compactFrameRef = useRef<HTMLDivElement>(null);
	const normalTitleId = useId();
	const compactTitleId = useId();
	const onSizedRef = useRef(onSized);

	useLayoutEffect(() => {
		onSizedRef.current = onSized;
	}, [onSized]);

	useLayoutEffect(() => {
		const normalStage = normalStageRef.current;
		const normalFrame = normalFrameRef.current;
		const compactStage = compactStageRef.current;
		const compactFrame = compactFrameRef.current;

		if (normalStage && normalFrame && compactStage && compactFrame) {
			onSizedRef.current(fitPopup({ stage: normalStage, frame: normalFrame }, { stage: compactStage, frame: compactFrame }, limits));
		}
	}, [limits]);

	return createPortal(
		<>
			<div ref={normalStageRef} className={styles.sizerStage} aria-hidden="true" inert>
				<div ref={normalFrameRef}>
					<ProjectPopup project={project} titleId={normalTitleId} alwaysShowReadMore onClose={ignoreClose} />
				</div>
			</div>

			<div ref={compactStageRef} className={styles.sizerStage} data-compact="true" aria-hidden="true" inert>
				<div ref={compactFrameRef}>
					<ProjectPopup project={project} titleId={compactTitleId} isCompact alwaysShowReadMore onClose={ignoreClose} />
				</div>
			</div>
		</>,
		document.body,
	);
}

export default function ProjectLightbox({
	project,
	projectNumber,
	projectCount,
	geometry,
	switchDirection,
	onClose,
	onPrevious,
	onNext,
	onExitComplete,
	onSwitchComplete,
}: ProjectLightboxProps) {
	const dialogRef = useRef<HTMLDivElement>(null);
	const isPageZoomed = useIsPageZoomed();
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
					data-compact={geometry.isCompact}
					data-has-controls={hasNeighbours}
					data-page-zoomed={isPageZoomed}
					role="dialog"
					aria-modal="true"
					aria-labelledby={PROJECT_DIALOG_TITLE_ID}
					initial="hidden"
					animate="visible"
					exit="hidden"
				>
					<motion.div className={styles.backdrop} variants={FADE_VARIANTS} onClick={onClose} />

					<div className={styles.frame} style={{ width: geometry.isFullScreen ? "100%" : geometry.popupWidth }}>
						<AnimatePresence propagate custom={{ geometry, direction: switchDirection }} onExitComplete={onSwitchComplete}>
							<LightboxSlide
								key={project.name}
								project={project}
								custom={{ geometry, direction: switchDirection }}
								hasPrevious={hasPrevious}
								hasNext={hasNext}
								isPageZoomed={isPageZoomed}
								onClose={onClose}
								onPrevious={onPrevious}
								onNext={onNext}
							/>
						</AnimatePresence>

						{hasNeighbours ? (
							<motion.div
								className={styles.controls}
								variants={geometry.isFullScreen ? FULL_SCREEN_CONTROLS_VARIANTS : CONTROLS_VARIANTS}
							>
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
