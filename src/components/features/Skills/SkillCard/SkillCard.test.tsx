import { render, screen } from "@testing-library/react";
import dockerIcon from "@/assets/skills/docker.svg";
import reactIcon from "@/assets/skills/react.svg";
import NextjsIcon from "@/components/ui/NextjsIcon";
import VercelIcon from "@/components/ui/VercelIcon";
import SkillCard from "./SkillCard";

describe("SkillCard", () => {
	describe("inline icons", () => {
		it("exposes the Vercel icon as an image named after the skill", () => {
			render(<SkillCard name="Vercel" icon={{ kind: "inline", Component: VercelIcon }} />);

			expect(screen.getByRole("img", { name: "Vercel" })).toBeInTheDocument();
		});

		it("exposes the Next.js icon as an image named after the skill", () => {
			render(<SkillCard name="Next.js" icon={{ kind: "inline", Component: NextjsIcon }} />);

			expect(screen.getByRole("img", { name: "Next.js" })).toBeInTheDocument();
		});
	});

	describe("image icons", () => {
		it("renders an image with the skill name as alt text", () => {
			render(<SkillCard name="React" icon={{ kind: "image", src: reactIcon }} />);

			expect(screen.getByRole("img", { name: "React" })).toBeInTheDocument();
		});

		it("loads the image eagerly", () => {
			render(<SkillCard name="React" icon={{ kind: "image", src: reactIcon }} />);

			expect(screen.getByRole("img", { name: "React" })).not.toHaveAttribute("loading", "lazy");
		});

		it("sources the image from the imported file", () => {
			render(<SkillCard name="React" icon={{ kind: "image", src: reactIcon }} />);

			const source = screen.getByRole("img", { name: "React" }).getAttribute("src") ?? "";

			expect(decodeURIComponent(source)).toContain(reactIcon.src);
		});
	});

	it("shows the skill name as visible text", () => {
		render(<SkillCard name="Docker" icon={{ kind: "image", src: dockerIcon }} />);

		expect(screen.getByText("Docker")).toBeVisible();
	});
});
