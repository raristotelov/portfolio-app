import Navbar from "@/components/features/Navbar";
import Hero from "@/components/features/Hero";
import Projects from "@/components/features/Projects";
import Experience from "@/components/features/Experience";
import Skills from "@/components/features/Skills";
import Testimonials from "@/components/features/Testimonials";
import Contact from "@/components/features/Contact";
import Footer from "@/components/features/Footer";

export default function Home() {
	return (
		<>
			<Navbar />

			<main>
				<Hero />

				<Projects />

				<Experience />

				<Skills />

				<Testimonials />

				<Contact />
			</main>

			<Footer />
		</>
	);
}
