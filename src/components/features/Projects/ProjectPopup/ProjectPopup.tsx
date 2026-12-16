import { useCallback, useId, useRef, useState } from "react";
import Image from "next/image";
import { FiArrowUpRight, FiMaximize, FiX } from "react-icons/fi";
import {
	PROJECT_CLOSE_LABEL,
	PROJECT_LINK_LABELS,
	PROJECT_PHOTO_EXPAND_LABEL,
	PROJECT_PHOTO_ZOOM_QUERY,
	PROJECT_POPUP_MAX_WIDTH_PX,
	PROJECT_READ_MORE_LABEL,
	PROJECT_SHOW_LESS_LABEL,
	PROJECTS_NEW_TAB_HINT_ID,
} from "@/constants/projects";
import { TEXT_CLAMP_TOLERANCE_PX } from "@/constants/testimonials";
import { useCollapseTransition } from "@/hooks/useCollapseTransition";
import { useIsTextClamped } from "@/hooks/useIsTextClamped";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import type { Project, ProjectLinks } from "@/types/project";
import ProjectPhotoZoom from "../ProjectPhotoZoom";
import styles from "./ProjectPopup.module.scss";

const LINK_KEYS: (keyof ProjectLinks)[] = ["live", "code", "figma"];

interface ProjectPopupProps {
	project: Project;
	titleId: string;
	isCompact?: boolean;
	alwaysShowReadMore?: boolean;
	onClose: () => void;
}

export default function ProjectPopup({ project, titleId, isCompact = false, alwaysShowReadMore = false, onClose }: ProjectPopupProps) {
	const [screenshotIndex, setScreenshotIndex] = useState(0);
	const [isZoomOpen, setIsZoomOpen] = useState(false);
	const [isExpanded, setIsExpanded] = useState(false);
	const [isCollapsing, setIsCollapsing] = useState(false);
	const descriptionId = useId();
	const finishCollapse = useCallback(() => setIsCollapsing(false), []);
	const { handleTransitionEnd } = useCollapseTransition(descriptionId, isCollapsing, finishCollapse);
	const isOpen = isExpanded || isCollapsing;
	const { ref: descriptionRef, isClamped, fullHeight } = useIsTextClamped<HTMLParagraphElement>(!isOpen);
	const expandRef = useRef<HTMLButtonElement>(null);
	const isZoomAvailable = useMediaQuery(PROJECT_PHOTO_ZOOM_QUERY);
	const canZoom = isZoomAvailable && project.screenshots.length > 0;
	const hasGallery = project.screenshots.length > 1;
	const descriptionClassName = [styles.description, isClamped ? styles.descriptionClamped : null, isOpen ? styles.descriptionExpanded : null]
		.filter(Boolean)
		.join(" ");
	const expandedDescriptionStyle = isExpanded ? { height: `${fullHeight + TEXT_CLAMP_TOLERANCE_PX}px` } : undefined;

	function closeZoom() {
		setIsZoomOpen(false);
		expandRef.current?.focus({ preventScroll: true });
	}

	function toggleDescription() {
		setIsCollapsing(isExpanded);
		setIsExpanded(!isExpanded);
	}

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

					{canZoom ? (
						<button
							ref={expandRef}
							type="button"
							className={styles.expand}
							aria-label={PROJECT_PHOTO_EXPAND_LABEL}
							aria-haspopup="dialog"
							onClick={() => setIsZoomOpen(true)}
						>
							<span className={styles.expandIcon}>
								<FiMaximize aria-hidden="true" />
							</span>
						</button>
					) : null}
				</div>

				{hasGallery ? (
					<div className={styles.thumbs}>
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

				<div className={styles.body}>
					<h3 id={titleId} className={styles.name}>
						{project.name}
					</h3>

					<div className={styles.descriptionWrap}>
						<p
							id={descriptionId}
							ref={descriptionRef}
							className={descriptionClassName}
							style={expandedDescriptionStyle}
							onTransitionEnd={handleTransitionEnd}
						>
							{project.description}
						</p>

						{alwaysShowReadMore || isClamped || isOpen ? (
							<button
								type="button"
								className={styles.readMore}
								aria-expanded={isExpanded}
								aria-controls={descriptionId}
								onClick={toggleDescription}
							>
								{isExpanded ? PROJECT_SHOW_LESS_LABEL : PROJECT_READ_MORE_LABEL}
							</button>
						) : null}
					</div>

					<ul className={styles.stack}>
						{project.stack.map((item) => (
							<li key={item} className={styles.chip}>
								{item}
							</li>
						))}
					</ul>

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
									className={styles.link}
								>
									{PROJECT_LINK_LABELS[key]}

									<FiArrowUpRight className={styles.icon} aria-hidden="true" />
								</a>
							) : null;
						})}
					</div>
				</div>
			</div>

			<button type="button" className={styles.close} aria-label={PROJECT_CLOSE_LABEL} onClick={onClose}>
				<FiX aria-hidden="true" />
			</button>

			<ProjectPhotoZoom
				projectName={project.name}
				screenshots={project.screenshots}
				activeIndex={screenshotIndex}
				isOpen={isZoomOpen && canZoom}
				onSelect={setScreenshotIndex}
				onClose={closeZoom}
			/>
		</div>
	);
}
