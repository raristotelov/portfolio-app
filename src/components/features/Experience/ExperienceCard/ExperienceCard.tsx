import type { Experience } from "@/types/experience";
import ExperienceBullet from "./ExperienceBullet";
import ExperienceProjectItem from "./ExperienceProjectItem";
import styles from "./ExperienceCard.module.scss";

interface ExperienceCardProps {
	entry: Experience;
}

export default function ExperienceCard({ entry }: ExperienceCardProps) {
	return (
		<article className={styles.card}>
			<div className={styles.heading}>
				<div className={styles.top}>
					<h3 className={styles.company}>{entry.company}</h3>

					<p className={styles.dates}>{entry.dates}</p>
				</div>

				<p className={styles.role}>{entry.role}</p>
			</div>

			{"projects" in entry ? (
				<ul className={styles.projects}>
					{entry.projects.map((project) => (
						<ExperienceProjectItem key={project.title} {...project} />
					))}
				</ul>
			) : (
				<ul className={styles.bullets}>
					{entry.bullets.map((text) => (
						<ExperienceBullet key={text} text={text} />
					))}
				</ul>
			)}
		</article>
	);
}
