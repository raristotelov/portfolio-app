import { Fragment } from "react";
import { EXPERIENCE_NEW_TAB_HINT, EXPERIENCE_NEW_TAB_HINT_ID } from "@/constants/experience";
import Reveal from "@/components/ui/Reveal";
import { experience } from "@/data/experience";
import ExperienceCard from "./ExperienceCard";
import styles from "./Experience.module.scss";

export default function Experience() {
	return (
		<section id="experience" className={styles.section}>
			<div className={styles.container}>
				<div className={styles.header}>
					<h2 className={styles.title}>Experience</h2>
				</div>

				<div className={styles.list}>
					{experience.map((entry, index) => (
						<Fragment key={entry.company}>
							{index > 0 ? <div className={styles.connector} aria-hidden="true" /> : null}

							<Reveal>
								<ExperienceCard entry={entry} />
							</Reveal>
						</Fragment>
					))}
				</div>

				<p id={EXPERIENCE_NEW_TAB_HINT_ID} className={styles.newTabHint}>
					{EXPERIENCE_NEW_TAB_HINT}
				</p>
			</div>
		</section>
	);
}
