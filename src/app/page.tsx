import Navbar from "@/components/features/Navbar";
import Hero from "@/components/features/Hero";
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

				<Experience />

				<Skills />

				<Testimonials />

				{/* <Projects /> */}

				<Contact />
			</main>

			<Footer />
		</>
	);
}
