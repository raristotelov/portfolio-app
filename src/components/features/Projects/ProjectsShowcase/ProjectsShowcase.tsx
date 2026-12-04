"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { MotionConfig, motion } from "motion/react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import {
	PROJECT_CARD_HANDOVER_DELAY,
	PROJECT_POPUP_MAX_WIDTH_PX,
	PROJECT_POPUP_VIEWPORT_WIDTH_SHARE,
	PROJECT_SLOT_ATTRIBUTE,
	PROJECTS_STRIP_NEXT_LABEL,
	PROJECTS_STRIP_PREVIOUS_LABEL,
} from "@/constants/projects";
import { useStripNavigation } from "@/hooks/useStripNavigation";
import type { Project, ProjectSlotRect } from "@/types/project";
import ProjectCard from "../ProjectCard";
import ProjectLightbox, { type LightboxGeometry } from "../ProjectLightbox";
import styles from "./ProjectsShowcase.module.scss";

interface ProjectsShowcaseProps {
	title: string;
	projects: Project[];
}

const subscribeToNothing = () => () => {};

export default function ProjectsShowcase({ title, projects }: ProjectsShowcaseProps) {
	const [activeIndex, setActiveIndex] = useState<number | null>(null);
	const [exitingName, setExitingName] = useState<string | null>(null);
	const [geometry, setGeometry] = useState<LightboxGeometry | null>(null);
	const trackRef = useRef<HTMLUListElement>(null);
	const closedNameRef = useRef<string | null>(null);
	const isRevealingRef = useRef(false);
	const revealRequestRef = useRef(0);
	const isClient = useSyncExternalStore(
		subscribeToNothing,
		() => true,
		() => false,
	);
	const activeProject = activeIndex === null ? null : (projects[activeIndex] ?? null);
	const { canScroll, isAtStart, isAtEnd, firstVisibleIndex, lastVisibleIndex, scrollByPage, revealItem, readVisibleRange } =
		useStripNavigation(trackRef);

	function measureGeometry(): LightboxGeometry {
		const slotRects: Record<string, ProjectSlotRect> = {};

		trackRef.current?.querySelectorAll<HTMLElement>(`[${PROJECT_SLOT_ATTRIBUTE}]`).forEach((slot) => {
			const name = slot.getAttribute(PROJECT_SLOT_ATTRIBUTE);
			const { x, y, width, height } = slot.getBoundingClientRect();

			if (name) {
				slotRects[name] = { x, y, width, height };
			}
		});

		const viewportWidth = window.innerWidth;
		const viewportHeight = window.innerHeight;
		const popupWidth = Math.min(PROJECT_POPUP_MAX_WIDTH_PX, viewportWidth * PROJECT_POPUP_VIEWPORT_WIDTH_SHARE);
		const visibleRange = readVisibleRange();
		const offscreenSlotNames = projects
			.filter((_project, index) => index < visibleRange.firstVisibleIndex || index > visibleRange.lastVisibleIndex)
			.map((project) => project.name);

		return { slotRects, offscreenSlotNames, popupWidth, viewportWidth, viewportHeight };
	}

	function openProject(index: number) {
		setGeometry(measureGeometry());
		setActiveIndex(index);
	}

	const closeProject = useCallback(() => {
		revealRequestRef.current += 1;
		isRevealingRef.current = false;
		closedNameRef.current = activeProject?.name ?? null;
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

		const revealRequest = revealRequestRef.current + 1;

		revealRequestRef.current = revealRequest;
		isRevealingRef.current = true;
		await revealItem(nextIndex);

		if (revealRequest !== revealRequestRef.current) {
			return;
		}

		isRevealingRef.current = false;
		setGeometry(measureGeometry());
		setExitingName(activeProject.name);
		setActiveIndex(nextIndex);
	}

	useEffect(() => {
		const closedName = closedNameRef.current;

		if (exitingName !== null || activeIndex !== null || !closedName) {
			return;
		}

		closedNameRef.current = null;
		trackRef.current?.querySelector<HTMLButtonElement>(`[${PROJECT_SLOT_ATTRIBUTE}="${closedName}"] button`)?.focus();
	}, [exitingName, activeIndex]);

	function cardPresence(project: Project) {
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

				{canScroll ? (
					<div className={styles.headerControls}>
						{renderStripArrow(-1)}

						{renderStripArrow(1)}
					</div>
				) : null}
			</div>

			<div className={styles.stage}>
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
								<motion.div className={styles.cardHolder} initial={false} animate={cardPresence(project)}>
									<ProjectCard project={project} onSelect={() => openProject(index)} />
								</motion.div>
							</li>
						))}
					</ul>
				</div>

				<div className={styles.sideControl}>{canScroll ? renderStripArrow(1) : null}</div>
			</div>

			{isClient ? (
				<ProjectLightbox
					project={activeProject}
					projectNumber={(activeIndex ?? 0) + 1}
					projectCount={projects.length}
					geometry={geometry}
					onClose={closeProject}
					onPrevious={() => showNeighbour(-1)}
					onNext={() => showNeighbour(1)}
					onExitComplete={() => setExitingName(null)}
					onSwitchComplete={() => setExitingName(null)}
				/>
			) : null}
		</MotionConfig>
	);
}
