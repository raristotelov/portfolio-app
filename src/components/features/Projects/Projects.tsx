import { PROJECTS_NEW_TAB_HINT, PROJECTS_NEW_TAB_HINT_ID, PROJECTS_TITLE } from "@/constants/projects";
import { projects } from "@/data/projects";
import ProjectsShowcase from "./ProjectsShowcase";
import styles from "./Projects.module.scss";

export default function Projects() {
	return (
		<section id="projects" className={styles.section}>
			<ProjectsShowcase title={PROJECTS_TITLE} projects={projects} />

			<p id={PROJECTS_NEW_TAB_HINT_ID} className={styles.newTabHint}>
				{PROJECTS_NEW_TAB_HINT}
			</p>
		</section>
	);
}
