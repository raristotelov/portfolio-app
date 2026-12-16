import { useEffect, useRef, type RefObject } from "react";
import { DIALOG_FOCUSABLE_SELECTOR, KEY_ESCAPE, KEY_TAB } from "@/constants/projects";

type KeyHandlers = Partial<Record<string, () => void>>;

const openDialogs: HTMLElement[] = [];
let overflowBeforeLock = "";

function registerDialog(dialog: HTMLElement) {
	const root = document.documentElement;

	if (openDialogs.length === 0) {
		overflowBeforeLock = root.style.overflow;
		root.style.overflow = "hidden";
	}

	openDialogs.push(dialog);

	return () => {
		openDialogs.splice(openDialogs.indexOf(dialog), 1);

		if (openDialogs.length === 0) {
			root.style.overflow = overflowBeforeLock;
		}
	};
}

function isTopDialog(dialog: HTMLElement) {
	return openDialogs[openDialogs.length - 1] === dialog;
}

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
		const unregisterDialog = registerDialog(dialog);
		getFocusables()[0]?.focus({ preventScroll: true });

		const handleKeyDown = (event: KeyboardEvent) => {
			if (!isTopDialog(dialog)) {
				return;
			}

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
			unregisterDialog();
		};
	}, [dialogRef, isOpen]);
}
