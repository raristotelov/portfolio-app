import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { FiArrowUpRight, FiChevronDown, FiChevronUp, FiX } from "react-icons/fi";
import {
	PROJECT_CLOSE_LABEL,
	PROJECT_DESCRIPTION_PANEL_SLIDE,
	PROJECT_HIDE_DETAILS_LABEL,
	PROJECT_LINK_LABELS,
	PROJECT_MORE_DETAILS_LABEL,
	PROJECT_POPUP_MAX_WIDTH_PX,
	PROJECT_POPUP_STACK_LIMIT,
	PROJECTS_NEW_TAB_HINT_ID,
} from "@/constants/projects";
import { useIsTextClamped } from "@/hooks/useIsTextClamped";
import type { Project, ProjectLinks } from "@/types/project";
import styles from "./ProjectPopup.module.scss";

const LINK_KEYS: (keyof ProjectLinks)[] = ["live", "code", "figma"];

const PANEL_HIDDEN = { y: "100%" };
const PANEL_SHOWN = { y: 0 };

interface ProjectPopupProps {
	project: Project;
	titleId: string;
	isCompact?: boolean;
	alwaysShowMoreDetails?: boolean;
	onClose: () => void;
}

export default function ProjectPopup({ project, titleId, isCompact = false, alwaysShowMoreDetails = false, onClose }: ProjectPopupProps) {
	const [screenshotIndex, setScreenshotIndex] = useState(0);
	const [isPanelOpen, setIsPanelOpen] = useState(false);
	const { ref: descriptionRef, isClamped: isDescriptionClamped } = useIsTextClamped<HTMLParagraphElement>(true);
	const moreDetailsRef = useRef<HTMLButtonElement>(null);
	const hideDetailsRef = useRef<HTMLButtonElement>(null);
	const wasPanelOpenRef = useRef(false);
	const panelId = useId();
	const hasGallery = project.screenshots.length > 1;
	const visibleStack = project.stack.slice(0, PROJECT_POPUP_STACK_LIMIT);
	const hiddenStackCount = project.stack.length - visibleStack.length;
	const hasMoreDetails = alwaysShowMoreDetails || isDescriptionClamped || hiddenStackCount > 0;

	useEffect(() => {
		if (isPanelOpen) {
			hideDetailsRef.current?.focus();
		} else if (wasPanelOpenRef.current) {
			moreDetailsRef.current?.focus();
		}

		wasPanelOpenRef.current = isPanelOpen;
	}, [isPanelOpen]);

	return (
		<div className={styles.popup} data-has-gallery={hasGallery} data-compact={isCompact}>
			<div className={styles.scroller}>
				<div className={styles.media}>
					{project.screenshots.map((screenshot, index) => (
						<Image
							key={screenshot.src}
							src={screenshot.src}
							alt={index === screenshotIndex ? `${project.name} — ${screenshot.label}` : ""}
							fill
							sizes={`${PROJECT_POPUP_MAX_WIDTH_PX}px`}
							className={styles.image}
							data-active={index === screenshotIndex}
						/>
					))}

					{hasGallery ? (
						<span className={styles.imageCounter} aria-hidden="true">
							{screenshotIndex + 1}/{project.screenshots.length}
						</span>
					) : null}
				</div>

				{hasGallery ? (
					<div className={styles.thumbs} inert={isPanelOpen}>
						{project.screenshots.map((screenshot, index) => (
							<button
								key={screenshot.src}
								type="button"
								className={styles.thumb}
								data-active={index === screenshotIndex}
								aria-pressed={index === screenshotIndex}
								aria-label={`Show ${screenshot.label} screenshot`}
								onClick={() => setScreenshotIndex(index)}
							>
								<Image src={screenshot.src} alt="" fill sizes="120px" className={styles.thumbImage} />
							</button>
						))}
					</div>
				) : null}

				<div className={styles.details}>
					<div className={styles.body} inert={isPanelOpen}>
						<h3 id={titleId} className={styles.name}>
							{project.name}
						</h3>

						<p ref={descriptionRef} className={styles.description}>
							{project.description}
						</p>

						<ul className={styles.stack}>
							{visibleStack.map((item) => (
								<li key={item} className={styles.chip}>
									{item}
								</li>
							))}

							{hiddenStackCount > 0 ? <li className={styles.chip}>+{hiddenStackCount}</li> : null}
						</ul>

						<div className={styles.footer}>
							<div className={styles.links}>
								{LINK_KEYS.map((key) => {
									const href = project.links[key];

									return href ? (
										<a
											key={key}
											href={href}
											target="_blank"
											rel="noopener noreferrer"
											aria-describedby={PROJECTS_NEW_TAB_HINT_ID}
											className={styles.textAction}
										>
											{PROJECT_LINK_LABELS[key]}

											<FiArrowUpRight className={styles.icon} aria-hidden="true" />
										</a>
									) : null;
								})}
							</div>

							{hasMoreDetails ? (
								<button
									ref={moreDetailsRef}
									type="button"
									className={`${styles.textAction} ${styles.moreDetails}`}
									aria-expanded={isPanelOpen}
									aria-controls={panelId}
									onClick={() => setIsPanelOpen(true)}
								>
									{PROJECT_MORE_DETAILS_LABEL}

									<FiChevronDown className={styles.icon} aria-hidden="true" />
								</button>
							) : null}
						</div>
					</div>

					<AnimatePresence>
						{isPanelOpen ? (
							<motion.div
								id={panelId}
								className={styles.panel}
								initial={PANEL_HIDDEN}
								animate={PANEL_SHOWN}
								exit={PANEL_HIDDEN}
								transition={PROJECT_DESCRIPTION_PANEL_SLIDE}
							>
								<div className={styles.panelContent}>
									<p className={styles.name}>{project.name}</p>

									<p className={styles.panelText}>{project.description}</p>

									<ul className={styles.stack}>
										{project.stack.map((item) => (
											<li key={item} className={styles.chip}>
												{item}
											</li>
										))}
									</ul>
								</div>

								<div className={styles.footer} data-align="end">
									<button
										ref={hideDetailsRef}
										type="button"
										className={styles.textAction}
										aria-expanded={isPanelOpen}
										aria-controls={panelId}
										onClick={() => setIsPanelOpen(false)}
									>
										{PROJECT_HIDE_DETAILS_LABEL}

										<FiChevronUp className={styles.icon} aria-hidden="true" />
									</button>
								</div>
							</motion.div>
						) : null}
					</AnimatePresence>
				</div>
			</div>

			<button type="button" className={styles.close} aria-label={PROJECT_CLOSE_LABEL} onClick={onClose}>
				<FiX aria-hidden="true" />
			</button>
		</div>
	);
}
