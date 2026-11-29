import styles from "./ExperienceBullet.module.scss";

interface ExperienceBulletProps {
	text: string;
}

export default function ExperienceBullet({ text }: ExperienceBulletProps) {
	return <li className={styles.bullet}>{text}</li>;
}
