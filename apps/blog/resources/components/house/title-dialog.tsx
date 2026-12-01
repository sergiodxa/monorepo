/**
 * The one dialog a room opens for any title on its walls. Covers are plain links to AniList
 * carrying the dialog's id and their title's fragment URL; once this island loads, it takes
 * over their clicks, loads the title into its frame and grows the cover into the dialog.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { maxIs } from "@sdxc/u/size";
import { Dialog } from "@sdxc/ui";
import { DialogDismiss } from "@sdxc/ui/dialog-dismiss";
import { clientEntry, Frame, ref } from "remix/component";

import { TITLE_HEADING_ID } from "~/resources/components/house/title-details";

/** The `view-transition-name` the shelf's cover and the dialog's share while one becomes the other. */
const PICKED_TITLE = "picked-title";

/** Props of {@link TitleDialog}, serialized into the page for hydration. */
export type TitleDialogProps = {
	/** The dialog's `id`, which the room's covers name, and its frame's name. */
	id: string;
	/** The fragment the frame starts with, so the server-rendered dialog holds a real title. */
	src: string;
};

/** A cover's link, read from its `data-title-*` attributes. */
interface TitleLink {
	element: HTMLAnchorElement;
	src: string;
	cover: string | null;
}

/** The title link `target` sits in, when it names `dialog`. */
function titleLinkOf(target: EventTarget | null, dialog: string): TitleLink | null {
	if (!(target instanceof Element)) return null;
	let element = target.closest<HTMLAnchorElement>(`a[data-title-dialog="${dialog}"]`);
	let src = element?.dataset.titleSrc;
	if (!element || !src) return null;
	return { element, src, cover: element.dataset.titleCover ?? null };
}

/** Whether a click is a plain primary-button click, which the dialog answers in this tab. */
function isPlainClick(event: MouseEvent): boolean {
	return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

/**
 * Whether this browser can grow the cover into the dialog: it runs View Transitions and the
 * reader has not asked for less motion.
 */
function canGrowCover(): boolean {
	return (
		typeof document.startViewTransition === "function" &&
		!matchMedia("(prefers-reduced-motion: reduce)").matches
	);
}

/**
 * Opens the dialog inside a View Transition that hands the shared name from the pressed
 * cover to the dialog's, so the cover visibly grows from its place on the wall into the
 * dialog, and shrinks back onto the wall when the dialog's close button is used.
 *
 * @param link The cover's link that was pressed.
 * @param dialog The room's title dialog, already holding the title.
 */
function takeDown(link: HTMLElement, dialog: HTMLDialogElement): void {
	let cover = dialog.querySelector<HTMLElement>("[data-book]");
	if (cover === null || !canGrowCover()) return dialog.showModal();
	let picked = cover;
	let spine = link.querySelector<HTMLElement>("[data-cover]") ?? link;
	spine.style.viewTransitionName = PICKED_TITLE;
	let opening = document.startViewTransition(() => {
		spine.style.viewTransitionName = "";
		picked.style.viewTransitionName = PICKED_TITLE;
		dialog.showModal();
	});
	void opening.finished.finally(() => {
		picked.style.viewTransitionName = "";
	});

	dialog.addEventListener(
		"command",
		(event) => {
			if ((event as CommandEvent).command !== "close" || !dialog.open) return;
			event.preventDefault();
			picked.style.viewTransitionName = PICKED_TITLE;
			let closing = document.startViewTransition(() => {
				picked.style.viewTransitionName = "";
				spine.style.viewTransitionName = PICKED_TITLE;
				dialog.close();
			});
			void closing.finished.finally(() => {
				spine.style.viewTransitionName = "";
			});
		},
		{ once: true },
	);
}

/**
 * The dialog, its frame and its close button. Pointing at or focusing a cover loads its title into the hidden frame and its cover into the image cache, so the title is usually
 * there by the time the spine is clicked; a click waits for it before opening the dialog.
 */
export const TitleDialog = clientEntry(
	import.meta.url,
	function TitleDialog(handle: Handle<TitleDialogProps>) {
		let loaded: { src: string; ready: Promise<void> } | null = null;

		/** Loads `src` into the frame once, however many times the reader shows interest. */
		function load(src: string): Promise<void> {
			if (loaded?.src === src) return loaded.ready;
			let frame = handle.frames.get(handle.props.id);
			if (!frame) return Promise.resolve();
			let ready = frame.reload({ src }).then(
				() => {},
				() => {
					loaded = null;
				},
			);
			loaded = { src, ready };
			return ready;
		}

		/** Prepares the title of the cover `event` reached, without opening anything. */
		function prepare(event: Event): void {
			let spine = titleLinkOf(event.target, handle.props.id);
			if (spine === null) return;
			if (spine.cover) new Image().src = spine.cover;
			void load(spine.src);
		}

		/** Listens for the room's covers on the whole document until the dialog leaves it. */
		function watchCovers(dialog: HTMLDialogElement, signal: AbortSignal): void {
			loaded = { src: handle.props.src, ready: Promise.resolve() };
			document.addEventListener("pointerover", prepare, { signal });
			document.addEventListener("focusin", prepare, { signal });
			document.addEventListener(
				"click",
				(event) => {
					let spine = titleLinkOf(event.target, handle.props.id);
					if (spine === null || !isPlainClick(event)) return;
					event.preventDefault();
					let element = spine.element;
					void load(spine.src).then(() => takeDown(element, dialog));
				},
				{ signal },
			);
		}

		return () => (
			<Dialog
				id={handle.props.id}
				aria-labelledby={TITLE_HEADING_ID}
				closedby="any"
				mix={[maxIs("40rem"), ref(watchCovers)]}
			>
				<Frame name={handle.props.id} src={handle.props.src} />
				<DialogDismiss />
				<Dialog.Close commandfor={handle.props.id} aria-label="Put it back on the shelf" />
			</Dialog>
		);
	},
);
