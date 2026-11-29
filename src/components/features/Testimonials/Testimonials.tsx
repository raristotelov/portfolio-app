import { FiArrowRight } from "react-icons/fi";
import {
	TESTIMONIALS_LINKEDIN_URL,
	TESTIMONIALS_NEW_TAB_HINT,
	TESTIMONIALS_NEW_TAB_HINT_ID,
	TESTIMONIALS_VIEW_ALL_LABEL,
} from "@/constants/testimonials";
import { testimonials } from "@/data/testimonials";
import TestimonialsMarquee from "./TestimonialsMarquee";
import styles from "./Testimonials.module.scss";

const ARROW_ICON_SIZE = 14;

export default function Testimonials() {
	return (
		<section id="testimonials" className={styles.section}>
			<div className={styles.header}>
				<h2 className={styles.title}>Testimonials</h2>
			</div>

			<TestimonialsMarquee testimonials={testimonials} />

			<div className={styles.footer}>
				<a
					href={TESTIMONIALS_LINKEDIN_URL}
					target="_blank"
					rel="noopener noreferrer"
					aria-describedby={TESTIMONIALS_NEW_TAB_HINT_ID}
					className={styles.viewAll}
				>
					{TESTIMONIALS_VIEW_ALL_LABEL}

					<FiArrowRight size={ARROW_ICON_SIZE} aria-hidden="true" className={styles.arrow} />
				</a>
			</div>

			<p id={TESTIMONIALS_NEW_TAB_HINT_ID} className={styles.newTabHint}>
				{TESTIMONIALS_NEW_TAB_HINT}
			</p>
		</section>
	);
}
