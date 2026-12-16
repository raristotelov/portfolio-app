import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { makeProject } from "../projectsTestUtils";
import ProjectCard from "./ProjectCard";

describe("ProjectCard", () => {
	it("renders the project name as a heading", () => {
		render(<ProjectCard project={makeProject({ name: "Console" })} onSelect={jest.fn()} />);

		expect(screen.getByRole("heading", { name: "Console" })).toBeInTheDocument();
	});

	it("renders the project description", () => {
		render(<ProjectCard project={makeProject({ description: "Native desktop assistant." })} onSelect={jest.fn()} />);

		expect(screen.getByText("Native desktop assistant.")).toBeInTheDocument();
	});

	it("exposes a button labelled with the project name", () => {
		render(<ProjectCard project={makeProject({ name: "Console" })} onSelect={jest.fn()} />);

		expect(screen.getByRole("button", { name: "Open Console" })).toBeInTheDocument();
	});

	it("calls onSelect when the open button is clicked", async () => {
		const onSelect = jest.fn();
		render(<ProjectCard project={makeProject({ name: "Console" })} onSelect={onSelect} />);

		await userEvent.click(screen.getByRole("button", { name: "Open Console" }));

		expect(onSelect).toHaveBeenCalledTimes(1);
	});

	it("calls onSelect when the open button is activated with the keyboard", async () => {
		const onSelect = jest.fn();
		render(<ProjectCard project={makeProject({ name: "Console" })} onSelect={onSelect} />);

		screen.getByRole("button", { name: "Open Console" }).focus();
		await userEvent.keyboard("{Enter}");

		expect(onSelect).toHaveBeenCalledTimes(1);
	});

	it("renders the first screenshot as a decorative cover image", () => {
		const project = makeProject({
			screenshots: [
				{ src: "/projects/first.jpg", label: "First" },
				{ src: "/projects/second.jpg", label: "Second" },
			],
		});
		const { container } = render(<ProjectCard project={project} onSelect={jest.fn()} />);
		const images = container.querySelectorAll("img");

		expect(images).toHaveLength(1);
		expect(images[0]).toHaveAttribute("alt", "");
		expect(images[0].getAttribute("src")).toContain(encodeURIComponent("/projects/first.jpg"));
	});

	it("renders no image when the project has no screenshots", () => {
		const { container } = render(<ProjectCard project={makeProject({ screenshots: [] })} onSelect={jest.fn()} />);

		expect(container.querySelector("img")).not.toBeInTheDocument();
	});

	it("shows every technology in order", () => {
		const stack = ["One", "Two", "Three", "Four", "Five", "Six"];
		render(<ProjectCard project={makeProject({ stack })} onSelect={jest.fn()} />);

		const chips = within(screen.getByRole("list")).getAllByRole("listitem");

		expect(chips.map((chip) => chip.textContent)).toEqual(stack);
	});

	it("renders no chip list entries for an empty stack", () => {
		render(<ProjectCard project={makeProject({ stack: [] })} onSelect={jest.fn()} />);

		expect(screen.queryAllByRole("listitem")).toHaveLength(0);
	});
});
