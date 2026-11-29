import Image from "next/image";
import { EXPERIENCE_NEW_TAB_HINT_ID } from "@/constants/experience";
import type { Experience } from "@/types/experience";
import ExperienceBullet from "./ExperienceBullet";
import ExperienceProjectItem from "./ExperienceProjectItem";
import styles from "./ExperienceCard.module.scss";

interface ExperienceCardProps {
	entry: Experience;
}

export default function ExperienceCard({ entry }: ExperienceCardProps) {
	const { logo } = entry;
	const baseLogoClasses = [styles.logo, logo.tall ? styles.logoTall : null];
	const lightLogoClassName = [...baseLogoClasses, logo.dark ? styles.logoLight : null].filter(Boolean).join(" ");
	const darkLogoClassName = [...baseLogoClasses, styles.logoDark].filter(Boolean).join(" ");

	return (
		<article className={styles.card}>
			<div className={styles.heading}>
				<div className={styles.top}>
					<h3 className={styles.company}>
						<a
							href={entry.url}
							target="_blank"
							rel="noopener noreferrer"
							aria-label={entry.company}
							aria-describedby={EXPERIENCE_NEW_TAB_HINT_ID}
							className={styles.companyLink}
						>
							<Image src={logo.light} alt="" loading="eager" className={lightLogoClassName} />

							{logo.dark ? <Image src={logo.dark} alt="" loading="eager" className={darkLogoClassName} /> : null}
						</a>
					</h3>

					<p className={styles.dates}>
						<span>{entry.dates}</span>

						<span className={styles.duration}>{` · ${entry.duration}`}</span>
					</p>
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
