import { useId } from "react";
import Image from "next/image";
import linkedinIcon from "@/assets/testimonials/linkedin.svg";
import {
	AVATAR_SIZE_PX,
	NON_FOCUSABLE_TAB_INDEX,
	TESTIMONIAL_READ_MORE_LABEL,
	TESTIMONIAL_SHOW_LESS_LABEL,
	TESTIMONIALS_NEW_TAB_HINT_ID,
	TEXT_CLAMP_TOLERANCE_PX,
} from "@/constants/testimonials";
import { useCollapseTransition } from "@/hooks/useCollapseTransition";
import { useIsTextClamped } from "@/hooks/useIsTextClamped";
import type { Testimonial } from "@/types/testimonial";
import styles from "./TestimonialCard.module.scss";

interface TestimonialCardProps {
	testimonial: Testimonial;
	isExpanded: boolean;
	isCollapsing: boolean;
	onToggleExpanded: (id: string) => void;
	onCollapseEnd: (id: string) => void;
	isDecorative?: boolean;
}

export default function TestimonialCard({
	testimonial,
	isExpanded,
	isCollapsing,
	onToggleExpanded,
	onCollapseEnd,
	isDecorative = false,
}: TestimonialCardProps) {
	const { quote, name, role, date, relationship, initials, photo, linkedin } = testimonial;
	const quoteId = useId();
	const roleId = useId();
	const metaId = useId();
	const { handleTransitionEnd } = useCollapseTransition(linkedin, isCollapsing, onCollapseEnd);
	const isOpen = isExpanded || isCollapsing;
	const { ref: quoteRef, isClamped, fullHeight } = useIsTextClamped<HTMLParagraphElement>(!isOpen);
	const tabIndex = isDecorative ? NON_FOCUSABLE_TAB_INDEX : undefined;
	const cardClassName = [styles.card, isOpen ? styles.cardExpanded : null].filter(Boolean).join(" ");
	const quoteClassName = [styles.quote, isClamped ? styles.quoteClamped : null, isOpen ? styles.quoteExpanded : null].filter(Boolean).join(" ");
	const expandedQuoteStyle = isExpanded ? { height: `${fullHeight + TEXT_CLAMP_TOLERANCE_PX}px` } : undefined;

	return (
		<div className={styles.slot}>
			<article className={cardClassName}>
				<span className={styles.quoteMark} aria-hidden="true">
					&ldquo;
				</span>

				<div className={styles.quoteWrap}>
					<p id={quoteId} ref={quoteRef} className={quoteClassName} style={expandedQuoteStyle} onTransitionEnd={handleTransitionEnd}>
						{quote}
					</p>

					{isClamped || isOpen ? (
						<button
							type="button"
							className={styles.readMore}
							aria-expanded={isExpanded}
							aria-controls={quoteId}
							tabIndex={tabIndex}
							onClick={() => onToggleExpanded(linkedin)}
						>
							{isOpen ? TESTIMONIAL_SHOW_LESS_LABEL : TESTIMONIAL_READ_MORE_LABEL}
						</button>
					) : null}
				</div>

				<a
					href={linkedin}
					target="_blank"
					rel="noopener noreferrer"
					aria-label={`${name} on LinkedIn`}
					aria-describedby={`${roleId} ${metaId} ${TESTIMONIALS_NEW_TAB_HINT_ID}`}
					tabIndex={tabIndex}
					className={styles.author}
				>
					<span className={styles.avatar} aria-hidden="true">
						{photo ? (
							<Image src={photo} alt="" width={AVATAR_SIZE_PX} height={AVATAR_SIZE_PX} loading="eager" className={styles.avatarPhoto} />
						) : (
							initials
						)}
					</span>

					<span className={styles.info}>
						<span className={styles.name}>{name}</span>

						<span id={roleId} className={styles.role}>
							{role}
						</span>

						<span id={metaId} className={styles.meta}>
							{`${date} · ${relationship}`}
						</span>
					</span>

					<span className={styles.source}>
						<Image src={linkedinIcon} alt="" width={18} height={18} loading="eager" />
					</span>
				</a>
			</article>
		</div>
	);
}
