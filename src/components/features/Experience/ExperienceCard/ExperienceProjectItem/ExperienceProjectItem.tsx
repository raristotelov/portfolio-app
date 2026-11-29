import type { ExperienceProject } from "@/types/experience";
import styles from "./ExperienceProjectItem.module.scss";

export default function ExperienceProjectItem({ title, description }: ExperienceProject) {
	return (
		<li className={styles.item}>
			<h4 className={styles.title}>{title}</h4>

			<p className={styles.description}>{description}</p>
		</li>
	);
}
