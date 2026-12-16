import { useRef } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { KEY_ARROW_LEFT, KEY_ARROW_RIGHT, KEY_ESCAPE, KEY_TAB } from "@/constants/projects";
import { useModalDialog } from "./useModalDialog";

interface DialogProbeProps {
	isOpen: boolean;
	onClose: () => void;
	keyHandlers?: Partial<Record<string, () => void>>;
	withButtons?: boolean;
}

function DialogProbe({ isOpen, onClose, keyHandlers, withButtons = true }: DialogProbeProps) {
	const dialogRef = useRef<HTMLDivElement>(null);

	useModalDialog(dialogRef, isOpen, onClose, keyHandlers);

	return (
		<div>
			<button type="button">Outside</button>

			<div ref={dialogRef} role="dialog" aria-label="Probe dialog">
				{withButtons ? (
					<>
						<button type="button">First</button>

						<button type="button" disabled>
							Disabled
						</button>

						<a href="#anchor">Middle</a>

						<button type="button">Last</button>
					</>
				) : (
					<p>Nothing to focus</p>
				)}
			</div>
		</div>
	);
}

function pressKey(key: string, init: KeyboardEventInit = {}) {
	return fireEvent.keyDown(document, { key, ...init });
}

describe("useModalDialog", () => {
	afterEach(() => {
		document.documentElement.style.overflow = "";
	});

	describe("opening", () => {
		it("focuses the first focusable element when opened", () => {
			render(<DialogProbe isOpen onClose={jest.fn()} />);

			expect(screen.getByRole("button", { name: "First" })).toHaveFocus();
		});

		it("does not scroll to the focused element, so the dialog opens at its top", () => {
			const focus = jest.spyOn(HTMLElement.prototype, "focus");

			render(<DialogProbe isOpen onClose={jest.fn()} />);

			expect(focus).toHaveBeenCalledWith({ preventScroll: true });

			focus.mockRestore();
		});

		it("does not move focus while closed", () => {
			render(<DialogProbe isOpen={false} onClose={jest.fn()} />);

			expect(document.body).toHaveFocus();
		});

		it("focuses the first element once it opens after being closed", () => {
			const { rerender } = render(<DialogProbe isOpen={false} onClose={jest.fn()} />);

			rerender(<DialogProbe isOpen onClose={jest.fn()} />);

			expect(screen.getByRole("button", { name: "First" })).toHaveFocus();
		});

		it("locks page scrolling while open", () => {
			render(<DialogProbe isOpen onClose={jest.fn()} />);

			expect(document.documentElement.style.overflow).toBe("hidden");
		});

		it("does not lock page scrolling while closed", () => {
			render(<DialogProbe isOpen={false} onClose={jest.fn()} />);

			expect(document.documentElement.style.overflow).toBe("");
		});

		it("restores the previous overflow value when closed", () => {
			document.documentElement.style.overflow = "scroll";
			const { rerender } = render(<DialogProbe isOpen onClose={jest.fn()} />);

			rerender(<DialogProbe isOpen={false} onClose={jest.fn()} />);

			expect(document.documentElement.style.overflow).toBe("scroll");
		});

		it("restores the previous overflow value on unmount", () => {
			document.documentElement.style.overflow = "auto";
			const { unmount } = render(<DialogProbe isOpen onClose={jest.fn()} />);

			unmount();

			expect(document.documentElement.style.overflow).toBe("auto");
		});
	});

	describe("closing keys", () => {
		it("calls onClose on Escape", () => {
			const onClose = jest.fn();
			render(<DialogProbe isOpen onClose={onClose} />);

			pressKey(KEY_ESCAPE);

			expect(onClose).toHaveBeenCalledTimes(1);
		});

		it("does not call onClose on Escape while closed", () => {
			const onClose = jest.fn();
			render(<DialogProbe isOpen={false} onClose={onClose} />);

			pressKey(KEY_ESCAPE);

			expect(onClose).not.toHaveBeenCalled();
		});

		it("stops listening after being closed", () => {
			const onClose = jest.fn();
			const { rerender } = render(<DialogProbe isOpen onClose={onClose} />);

			rerender(<DialogProbe isOpen={false} onClose={onClose} />);
			pressKey(KEY_ESCAPE);

			expect(onClose).not.toHaveBeenCalled();
		});

		it("stops listening after unmount", () => {
			const onClose = jest.fn();
			const { unmount } = render(<DialogProbe isOpen onClose={onClose} />);

			unmount();
			pressKey(KEY_ESCAPE);

			expect(onClose).not.toHaveBeenCalled();
		});

		it("calls the latest onClose after a re-render", () => {
			const firstOnClose = jest.fn();
			const secondOnClose = jest.fn();
			const { rerender } = render(<DialogProbe isOpen onClose={firstOnClose} />);

			rerender(<DialogProbe isOpen onClose={secondOnClose} />);
			pressKey(KEY_ESCAPE);

			expect(firstOnClose).not.toHaveBeenCalled();
			expect(secondOnClose).toHaveBeenCalledTimes(1);
		});

		it("does not treat other keys as close", () => {
			const onClose = jest.fn();
			render(<DialogProbe isOpen onClose={onClose} />);

			pressKey("a");

			expect(onClose).not.toHaveBeenCalled();
		});
	});

	describe("stacked dialogs", () => {
		interface StackProps {
			isTopOpen: boolean;
			onCloseBottom?: () => void;
			onCloseTop?: () => void;
			onBottomArrow?: () => void;
		}

		function Stack({ isTopOpen, onCloseBottom = jest.fn(), onCloseTop = jest.fn(), onBottomArrow = jest.fn() }: StackProps) {
			return (
				<>
					<DialogProbe isOpen onClose={onCloseBottom} keyHandlers={{ [KEY_ARROW_RIGHT]: onBottomArrow }} />

					<DialogProbe isOpen={isTopOpen} onClose={onCloseTop} />
				</>
			);
		}

		it("sends Escape only to the dialog opened last", () => {
			const onCloseBottom = jest.fn();
			const onCloseTop = jest.fn();
			const { rerender } = render(<Stack isTopOpen={false} onCloseBottom={onCloseBottom} onCloseTop={onCloseTop} />);

			rerender(<Stack isTopOpen onCloseBottom={onCloseBottom} onCloseTop={onCloseTop} />);
			pressKey(KEY_ESCAPE);

			expect(onCloseTop).toHaveBeenCalledTimes(1);
			expect(onCloseBottom).not.toHaveBeenCalled();
		});

		it("does not run the key handlers of the dialog underneath", () => {
			const onBottomArrow = jest.fn();
			const { rerender } = render(<Stack isTopOpen={false} onBottomArrow={onBottomArrow} />);

			rerender(<Stack isTopOpen onBottomArrow={onBottomArrow} />);
			pressKey(KEY_ARROW_RIGHT);

			expect(onBottomArrow).not.toHaveBeenCalled();
		});

		it("gives the keys back to the dialog underneath once the top one closes", () => {
			const onCloseBottom = jest.fn();
			const { rerender } = render(<Stack isTopOpen={false} onCloseBottom={onCloseBottom} />);

			rerender(<Stack isTopOpen onCloseBottom={onCloseBottom} />);
			rerender(<Stack isTopOpen={false} onCloseBottom={onCloseBottom} />);
			pressKey(KEY_ESCAPE);

			expect(onCloseBottom).toHaveBeenCalledTimes(1);
		});

		it("keeps the page locked until the last dialog closes", () => {
			const { rerender, unmount } = render(<Stack isTopOpen={false} />);

			rerender(<Stack isTopOpen />);
			rerender(<Stack isTopOpen={false} />);

			expect(document.documentElement.style.overflow).toBe("hidden");

			unmount();

			expect(document.documentElement.style.overflow).toBe("");
		});

		it("unlocks the page when both dialogs disappear together", () => {
			const { rerender, unmount } = render(<Stack isTopOpen={false} />);

			rerender(<Stack isTopOpen />);
			unmount();

			expect(document.documentElement.style.overflow).toBe("");
		});
	});

	describe("custom key handlers", () => {
		it("calls the handler registered for the pressed key", () => {
			const onLeft = jest.fn();
			const onRight = jest.fn();
			render(<DialogProbe isOpen onClose={jest.fn()} keyHandlers={{ [KEY_ARROW_LEFT]: onLeft, [KEY_ARROW_RIGHT]: onRight }} />);

			pressKey(KEY_ARROW_RIGHT);

			expect(onRight).toHaveBeenCalledTimes(1);
			expect(onLeft).not.toHaveBeenCalled();
		});

		it("prevents the default action of a handled key", () => {
			render(<DialogProbe isOpen onClose={jest.fn()} keyHandlers={{ [KEY_ARROW_LEFT]: jest.fn() }} />);

			expect(pressKey(KEY_ARROW_LEFT)).toBe(false);
		});

		it("leaves keys without a handler untouched", () => {
			render(<DialogProbe isOpen onClose={jest.fn()} keyHandlers={{ [KEY_ARROW_LEFT]: jest.fn() }} />);

			expect(pressKey(KEY_ARROW_RIGHT)).toBe(true);
		});

		it("calls the latest handlers after a re-render", () => {
			const firstHandler = jest.fn();
			const secondHandler = jest.fn();
			const { rerender } = render(<DialogProbe isOpen onClose={jest.fn()} keyHandlers={{ [KEY_ARROW_LEFT]: firstHandler }} />);

			rerender(<DialogProbe isOpen onClose={jest.fn()} keyHandlers={{ [KEY_ARROW_LEFT]: secondHandler }} />);
			pressKey(KEY_ARROW_LEFT);

			expect(firstHandler).not.toHaveBeenCalled();
			expect(secondHandler).toHaveBeenCalledTimes(1);
		});

		it("stops calling a handler once it is removed", () => {
			const onLeft = jest.fn();
			const { rerender } = render(<DialogProbe isOpen onClose={jest.fn()} keyHandlers={{ [KEY_ARROW_LEFT]: onLeft }} />);

			rerender(<DialogProbe isOpen onClose={jest.fn()} keyHandlers={{}} />);
			pressKey(KEY_ARROW_LEFT);

			expect(onLeft).not.toHaveBeenCalled();
		});

		it("lets Escape close even when a handler exists for other keys", () => {
			const onClose = jest.fn();
			render(<DialogProbe isOpen onClose={onClose} keyHandlers={{ [KEY_ARROW_LEFT]: jest.fn() }} />);

			pressKey(KEY_ESCAPE);

			expect(onClose).toHaveBeenCalledTimes(1);
		});
	});

	describe("focus trap", () => {
		it("wraps focus from the last to the first focusable on Tab", () => {
			render(<DialogProbe isOpen onClose={jest.fn()} />);
			screen.getByRole("button", { name: "Last" }).focus();

			const wasAllowed = pressKey(KEY_TAB);

			expect(wasAllowed).toBe(false);
			expect(screen.getByRole("button", { name: "First" })).toHaveFocus();
		});

		it("wraps focus from the first to the last focusable on Shift+Tab", () => {
			render(<DialogProbe isOpen onClose={jest.fn()} />);

			const wasAllowed = pressKey(KEY_TAB, { shiftKey: true });

			expect(wasAllowed).toBe(false);
			expect(screen.getByRole("button", { name: "Last" })).toHaveFocus();
		});

		it("lets Tab move naturally between elements in the middle", () => {
			render(<DialogProbe isOpen onClose={jest.fn()} />);
			screen.getByRole("link", { name: "Middle" }).focus();

			const wasAllowed = pressKey(KEY_TAB);

			expect(wasAllowed).toBe(true);
			expect(screen.getByRole("link", { name: "Middle" })).toHaveFocus();
		});

		it("lets Shift+Tab move naturally between elements in the middle", () => {
			render(<DialogProbe isOpen onClose={jest.fn()} />);
			screen.getByRole("link", { name: "Middle" }).focus();

			expect(pressKey(KEY_TAB, { shiftKey: true })).toBe(true);
		});

		it("pulls focus back to the first element when Tab is pressed from outside the dialog", () => {
			render(<DialogProbe isOpen onClose={jest.fn()} />);
			screen.getByRole("button", { name: "Outside" }).focus();

			pressKey(KEY_TAB);

			expect(screen.getByRole("button", { name: "First" })).toHaveFocus();
		});

		it("pulls focus back to the last element when Shift+Tab is pressed from outside the dialog", () => {
			render(<DialogProbe isOpen onClose={jest.fn()} />);
			screen.getByRole("button", { name: "Outside" }).focus();

			pressKey(KEY_TAB, { shiftKey: true });

			expect(screen.getByRole("button", { name: "Last" })).toHaveFocus();
		});

		it("skips disabled controls when computing the trap boundaries", () => {
			render(<DialogProbe isOpen onClose={jest.fn()} />);
			screen.getByRole("button", { name: "Last" }).focus();

			pressKey(KEY_TAB);

			expect(screen.getByRole("button", { name: "Disabled" })).not.toHaveFocus();
			expect(screen.getByRole("button", { name: "First" })).toHaveFocus();
		});

		it("does nothing on Tab when the dialog has no focusable element", () => {
			render(<DialogProbe isOpen onClose={jest.fn()} withButtons={false} />);

			expect(pressKey(KEY_TAB)).toBe(true);
		});
	});
});
