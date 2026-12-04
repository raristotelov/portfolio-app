import { useEffect, useRef, type RefObject } from "react";
import { DIALOG_FOCUSABLE_SELECTOR, KEY_ESCAPE, KEY_TAB } from "@/constants/projects";

type KeyHandlers = Partial<Record<string, () => void>>;

export function useModalDialog(dialogRef: RefObject<HTMLElement | null>, isOpen: boolean, onClose: () => void, keyHandlers: KeyHandlers = {}) {
	const onCloseRef = useRef(onClose);
	const keyHandlersRef = useRef(keyHandlers);

	useEffect(() => {
		onCloseRef.current = onClose;
		keyHandlersRef.current = keyHandlers;
	});

	useEffect(() => {
		const dialog = dialogRef.current;

		if (!isOpen || !dialog) {
			return;
		}

		const getFocusables = () => [...dialog.querySelectorAll<HTMLElement>(DIALOG_FOCUSABLE_SELECTOR)];
		const root = document.documentElement;
		const previousOverflow = root.style.overflow;
		root.style.overflow = "hidden";
		getFocusables()[0]?.focus();

		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === KEY_ESCAPE) {
				onCloseRef.current();

				return;
			}

			const handler = keyHandlersRef.current[event.key];

			if (handler) {
				event.preventDefault();
				handler();

				return;
			}

			if (event.key !== KEY_TAB) {
				return;
			}

			const focusables = getFocusables();
			const first = focusables[0];
			const last = focusables[focusables.length - 1];

			if (!first || !last) {
				return;
			}

			const isOutside = !(document.activeElement instanceof Node) || !dialog.contains(document.activeElement);

			if (event.shiftKey && (document.activeElement === first || isOutside)) {
				event.preventDefault();
				last.focus();
			} else if (!event.shiftKey && (document.activeElement === last || isOutside)) {
				event.preventDefault();
				first.focus();
			}
		};

		document.addEventListener("keydown", handleKeyDown);

		return () => {
			document.removeEventListener("keydown", handleKeyDown);
			root.style.overflow = previousOverflow;
		};
	}, [dialogRef, isOpen]);
}
