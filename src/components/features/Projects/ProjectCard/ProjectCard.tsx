import Image from "next/image";
import { PROJECT_CARD_STACK_LIMIT } from "@/constants/projects";
import type { Project } from "@/types/project";
import styles from "./ProjectCard.module.scss";

interface ProjectCardProps {
	project: Project;
	onSelect: () => void;
}

export default function ProjectCard({ project, onSelect }: ProjectCardProps) {
	const [cover] = project.screenshots;

	return (
		<article className={styles.card}>
			<button type="button" className={styles.select} aria-label={`Open ${project.name}`} onClick={onSelect} />

			<div className={styles.media}>
				{cover ? <Image src={cover.src} alt="" fill sizes="(min-width: 1280px) 600px, 420px" className={styles.image} /> : null}
			</div>

			<div className={styles.body}>
				<h3 className={styles.name}>{project.name}</h3>

				<p className={styles.description}>{project.description}</p>

				<ul className={styles.stack}>
					{project.stack.slice(0, PROJECT_CARD_STACK_LIMIT).map((item) => (
						<li key={item} className={styles.chip}>
							{item}
						</li>
					))}
				</ul>
			</div>
		</article>
	);
}
