"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { MotionConfig, motion } from "motion/react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import Reveal from "@/components/ui/Reveal";
import {
	PROJECT_CARD_HANDOVER_DELAY,
	PROJECT_POPUP_FULL_SCREEN_LAYOUT,
	PROJECT_POPUP_LAYOUT_PROPERTY,
	PROJECT_POPUP_MAX_WIDTH_PX,
	PROJECT_POPUP_VIEWPORT_GUTTER_PX,
	PROJECT_SLOT_ATTRIBUTE,
	PROJECTS_STRIP_NEXT_LABEL,
	PROJECTS_STRIP_PREVIOUS_LABEL,
} from "@/constants/projects";
import { useStripNavigation } from "@/hooks/useStripNavigation";
import type { PopupFit, PopupWidthLimits } from "@/lib/popupFit";
import type { Project, ProjectSlotRect, ProjectSwitchDirection } from "@/types/project";
import ProjectCard from "../ProjectCard";
import ProjectLightbox, { ProjectPopupSizer, type LightboxGeometry } from "../ProjectLightbox";
import styles from "./ProjectsShowcase.module.scss";

interface ProjectsShowcaseProps {
	title: string;
	projects: Project[];
}

interface PopupSizingRequest {
	index: number;
	exitingName: string | null;
	limits: PopupWidthLimits;
}

const subscribeToNothing = () => () => {};

function isFullScreenPopup(stage: HTMLElement | null) {
	return stage !== null && getComputedStyle(stage).getPropertyValue(PROJECT_POPUP_LAYOUT_PROPERTY).trim() === PROJECT_POPUP_FULL_SCREEN_LAYOUT;
}

export default function ProjectsShowcase({ title, projects }: ProjectsShowcaseProps) {
	const [activeIndex, setActiveIndex] = useState<number | null>(null);
	const [exitingName, setExitingName] = useState<string | null>(null);
	const [geometry, setGeometry] = useState<LightboxGeometry | null>(null);
	const [sizingRequest, setSizingRequest] = useState<PopupSizingRequest | null>(null);
	const [switchDirection, setSwitchDirection] = useState<ProjectSwitchDirection>(0);
	const trackRef = useRef<HTMLUListElement>(null);
	const stageRef = useRef<HTMLDivElement>(null);
	const closedNameRef = useRef<string | null>(null);
	const isRevealingRef = useRef(false);
	const revealRequestRef = useRef(0);
	const isClient = useSyncExternalStore(
		subscribeToNothing,
		() => true,
		() => false,
	);
	const activeProject = activeIndex === null ? null : (projects[activeIndex] ?? null);
	const sizingProject = sizingRequest === null ? null : (projects[sizingRequest.index] ?? null);
	const { canScroll, isAtStart, isAtEnd, firstVisibleIndex, lastVisibleIndex, scrollByPage, revealItem, readVisibleRange } =
		useStripNavigation(trackRef);

	function measureSlotRects() {
		const slotRects: Record<string, ProjectSlotRect> = {};

		trackRef.current?.querySelectorAll<HTMLElement>(`[${PROJECT_SLOT_ATTRIBUTE}]`).forEach((slot) => {
			const name = slot.getAttribute(PROJECT_SLOT_ATTRIBUTE);
			const { x, y, width, height } = slot.getBoundingClientRect();

			if (name) {
				slotRects[name] = { x, y, width, height };
			}
		});

		return slotRects;
	}

	function measureGeometry(fit: PopupFit, isFullScreen: boolean): LightboxGeometry {
		const visibleRange = readVisibleRange();
		const offscreenSlotNames = projects
			.filter((_project, index) => index < visibleRange.firstVisibleIndex || index > visibleRange.lastVisibleIndex)
			.map((project) => project.name);

		return {
			slotRects: measureSlotRects(),
			offscreenSlotNames,
			popupWidth: fit.width,
			isCompact: fit.isCompact,
			isFullScreen,
			popupOffsetY: fit.offsetY,
			viewportWidth: document.documentElement.getBoundingClientRect().width,
			viewportHeight: window.innerHeight,
		};
	}

	function showPopup(index: number, exitingProjectName: string | null, fit: PopupFit, isFullScreen: boolean) {
		setGeometry(measureGeometry(fit, isFullScreen));

		if (exitingProjectName !== null) {
			setExitingName(exitingProjectName);
		}

		setActiveIndex(index);
	}

	function requestPopup(index: number, exitingProjectName: string | null) {
		if (exitingProjectName === null) {
			setSwitchDirection(0);
		}

		if (isFullScreenPopup(stageRef.current)) {
			showPopup(index, exitingProjectName, { width: window.innerWidth, isCompact: false, offsetY: 0 }, true);

			return;
		}

		const maxWidth = Math.min(PROJECT_POPUP_MAX_WIDTH_PX, window.innerWidth - 2 * PROJECT_POPUP_VIEWPORT_GUTTER_PX);
		const slotWidth = measureSlotRects()[projects[index]?.name ?? ""]?.width ?? 0;

		setSizingRequest({
			index,
			exitingName: exitingProjectName,
			limits: { maxWidth, minWidth: Math.min(maxWidth, slotWidth) },
		});
	}

	function showSizedPopup(fit: PopupFit) {
		if (!sizingRequest) {
			return;
		}

		showPopup(sizingRequest.index, sizingRequest.exitingName, fit, false);
		setSizingRequest(null);
	}

	const closeProject = useCallback(() => {
		revealRequestRef.current += 1;
		isRevealingRef.current = false;
		closedNameRef.current = activeProject?.name ?? null;
		setSizingRequest(null);
		flushSync(() => setSwitchDirection(0));
		setExitingName(closedNameRef.current);
		setActiveIndex(null);
	}, [activeProject]);

	async function showNeighbour(offset: -1 | 1) {
		if (activeIndex === null || !activeProject || isRevealingRef.current) {
			return;
		}

		const nextIndex = activeIndex + offset;

		if (nextIndex < 0 || nextIndex >= projects.length) {
			return;
		}

		setSwitchDirection(offset);

		if (geometry?.isFullScreen) {
			void revealItem(nextIndex);
			requestPopup(nextIndex, activeProject.name);

			return;
		}

		const revealRequest = revealRequestRef.current + 1;

		revealRequestRef.current = revealRequest;
		isRevealingRef.current = true;
		await revealItem(nextIndex);

		if (revealRequest !== revealRequestRef.current) {
			return;
		}

		isRevealingRef.current = false;
		requestPopup(nextIndex, activeProject.name);
	}

	useEffect(() => {
		const closedName = closedNameRef.current;

		if (exitingName !== null || activeIndex !== null || !closedName) {
			return;
		}

		closedNameRef.current = null;
		trackRef.current?.querySelector<HTMLButtonElement>(`[${PROJECT_SLOT_ATTRIBUTE}="${closedName}"] button`)?.focus({ preventScroll: true });
	}, [exitingName, activeIndex]);

	function cardPresence(project: Project) {
		if (geometry?.isFullScreen) {
			return { opacity: 1, transition: { duration: 0 } };
		}

		if (project.name === activeProject?.name) {
			return { opacity: 0, transition: { duration: 0 } };
		}

		if (project.name === exitingName) {
			return { opacity: 1, transition: { duration: 0, delay: PROJECT_CARD_HANDOVER_DELAY } };
		}

		return { opacity: 1, transition: { duration: 0 } };
	}

	function renderStripArrow(direction: -1 | 1) {
		const isPrevious = direction === -1;

		return (
			<button
				type="button"
				className={styles.control}
				data-behind-popup={activeIndex !== null}
				aria-label={isPrevious ? PROJECTS_STRIP_PREVIOUS_LABEL : PROJECTS_STRIP_NEXT_LABEL}
				disabled={isPrevious ? isAtStart : isAtEnd}
				onClick={() => scrollByPage(direction)}
			>
				{isPrevious ? <FiChevronLeft aria-hidden="true" /> : <FiChevronRight aria-hidden="true" />}
			</button>
		);
	}

	return (
		<MotionConfig reducedMotion="user">
			<div className={styles.header}>
				<h2 className={styles.title}>{title}</h2>
			</div>

			<div ref={stageRef} className={styles.stage}>
				<div className={styles.sideControl}>{canScroll ? renderStripArrow(-1) : null}</div>

				<div className={styles.viewport}>
					<ul ref={trackRef} className={styles.track} data-count={projects.length}>
						{projects.map((project, index) => (
							<li
								key={project.name}
								className={styles.item}
								data-project-slot={project.name}
								data-offscreen={index < firstVisibleIndex || index > lastVisibleIndex}
							>
								<Reveal>
									<motion.div className={styles.cardHolder} initial={false} animate={cardPresence(project)}>
										<ProjectCard project={project} onSelect={() => requestPopup(index, null)} />
									</motion.div>
								</Reveal>
							</li>
						))}
					</ul>
				</div>

				<div className={styles.sideControl}>{canScroll ? renderStripArrow(1) : null}</div>
			</div>

			{canScroll ? (
				<div className={styles.bottomControls}>
					{renderStripArrow(-1)}

					{renderStripArrow(1)}
				</div>
			) : null}

			{isClient ? (
				<ProjectLightbox
					project={activeProject}
					projectNumber={(activeIndex ?? 0) + 1}
					projectCount={projects.length}
					geometry={geometry}
					switchDirection={switchDirection}
					onClose={closeProject}
					onPrevious={() => showNeighbour(-1)}
					onNext={() => showNeighbour(1)}
					onExitComplete={() => setExitingName(null)}
					onSwitchComplete={() => setExitingName(null)}
				/>
			) : null}

			{isClient && sizingRequest && sizingProject ? (
				<ProjectPopupSizer key={sizingProject.name} project={sizingProject} limits={sizingRequest.limits} onSized={showSizedPopup} />
			) : null}
		</MotionConfig>
	);
}
