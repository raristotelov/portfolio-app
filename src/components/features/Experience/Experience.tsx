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
					{experience.map((entry) => (
						<ExperienceCard key={entry.company} entry={entry} />
					))}
				</div>
			</div>
		</section>
	);
}
