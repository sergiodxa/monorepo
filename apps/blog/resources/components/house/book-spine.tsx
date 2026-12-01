/**
 * A book or video case standing spine-out on a shelf, as the button that takes it down. It opens the book's
 * dialog through the platform's command invokers, so it works before this island loads; once
 * loaded, it fetches the cover on hover or focus, and a View Transition carries the spine into
 * the dialog and turns it to show the cover.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { outline } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { motionSafe } from "@sdxc/u/responsive";
import { focusVisible, hover } from "@sdxc/u/state";
import { font, leading, text, weight } from "@sdxc/u/typography";
import { clientEntry, on } from "remix/component";

/** The `view-transition-name` the spine and the dialog's book share while one becomes the other. */
const PICKED_BOOK = "picked-book";

/** Props of {@link BookSpine}, serialized into the page for hydration. */
export type BookSpineProps = {
	/** The `id` of the book's dialog. */
	dialog: string;
	title: string;
	/** A cloth-bound book with gilt bands, or a black plastic video case with a printed insert. */
	binding: "book" | "case";
	/** The cover's accent color the spine is bound in, or `null` for the house's leather. */
	color: string | null;
	/** The spine's width and height in rem, fixed per book so it never changes between visits. */
	width: number;
	height: number;
};

/**
 * Whether this browser can carry the spine into the dialog: it runs View Transitions and the
 * reader has not asked for less motion.
 */
function canTurnBook(): boolean {
	return (
		typeof document.startViewTransition === "function" &&
		!matchMedia("(prefers-reduced-motion: reduce)").matches
	);
}

/**
 * Opens the dialog inside a View Transition that hands the shared name from the spine to the
 * dialog's book, and turns it back onto the spine when the dialog's close button is used.
 *
 * @param spine The spine button that was pressed.
 * @param dialog The book's dialog.
 */
function takeDown(spine: HTMLElement, dialog: HTMLDialogElement): void {
	let book = dialog.querySelector<HTMLElement>("[data-book]");
	if (book === null) return dialog.showModal();
	let picked = book;
	spine.style.viewTransitionName = PICKED_BOOK;
	let opening = document.startViewTransition(() => {
		spine.style.viewTransitionName = "";
		picked.style.viewTransitionName = PICKED_BOOK;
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
			picked.style.viewTransitionName = PICKED_BOOK;
			let closing = document.startViewTransition(() => {
				picked.style.viewTransitionName = "";
				spine.style.viewTransitionName = PICKED_BOOK;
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
 * Starts loading the dialog's cover as soon as the reader shows interest in the book, so the
 * cover is usually there by the time the spine has turned into it.
 *
 * @param dialog The `id` of the book's dialog.
 */
function fetchCover(dialog: string): void {
	let cover = document.getElementById(dialog)?.querySelector("img");
	if (cover && cover.loading !== "eager") cover.loading = "eager";
}

/**
 * A cloth binding in `tint`, darkened toward its rounded edges, with two gilt bands at the head
 * and two at the tail.
 *
 * @param tint The cover's accent color.
 */
function bookFace(tint: string): string {
	let gilt = "oklch(0.82 0.09 85 / 0.75)";
	return [
		`linear-gradient(180deg, transparent 0.85rem, ${gilt} 0.85rem 0.95rem, transparent 0.95rem 1.1rem, ${gilt} 1.1rem 1.2rem, transparent 1.2rem calc(100% - 1.2rem), ${gilt} calc(100% - 1.2rem) calc(100% - 1.1rem), transparent calc(100% - 1.1rem) calc(100% - 0.95rem), ${gilt} calc(100% - 0.95rem) calc(100% - 0.85rem), transparent calc(100% - 0.85rem))`,
		`linear-gradient(90deg, color-mix(in oklch, ${tint}, black 55%), color-mix(in oklch, ${tint}, black 22%) 20%, color-mix(in oklch, ${tint}, black 30%) 80%, color-mix(in oklch, ${tint}, black 60%))`,
	].join(", ");
}

/**
 * A black plastic case seen edge-on: a glossy rim along each side and a band at head and tail,
 * around an insert printed in `tint` behind its clear sleeve.
 *
 * @param tint The cover's accent color.
 */
function caseFace(tint: string): string {
	let plastic = "oklch(0.17 0 0)";
	return [
		`linear-gradient(180deg, ${plastic} 0 0.7rem, transparent 0.7rem calc(100% - 0.7rem), ${plastic} calc(100% - 0.7rem))`,
		`linear-gradient(90deg, ${plastic} 0 0.22rem, oklch(1 0 0 / 0.18) 0.22rem 0.3rem, transparent 0.3rem calc(100% - 0.22rem), ${plastic} calc(100% - 0.22rem))`,
		`linear-gradient(90deg, color-mix(in oklch, ${tint}, black 35%), color-mix(in oklch, ${tint}, black 12%) 40%, color-mix(in oklch, ${tint}, black 40%))`,
	].join(", ");
}

/**
 * The spine, with the title set down its length and a long one fading out before the tail. A
 * book is bound in the cover's accent color with gilt bands at head and tail; a case is black
 * plastic around an insert printed in that color. It lifts a little on hover or focus.
 */
export const BookSpine = clientEntry(
	import.meta.url,
	function BookSpine(handle: Handle<BookSpineProps>) {
		return () => {
			let { binding, color, dialog, height, title, width } = handle.props;
			let tint = color ?? "oklch(0.32 0.06 162)";
			return (
				<button
					type="button"
					commandfor={dialog}
					command="show-modal"
					aria-haspopup="dialog"
					title={title}
					mix={[
						font("serif"),
						weight("semibold"),
						text("sm"),
						leading("tight"),
						raw({
							display: "flex",
							alignItems: "center",
							justifyContent: "center",
							flexShrink: 0,
							width: `${String(width)}rem`,
							height: `${String(height)}rem`,
							padding: "1.6rem 0",
							border: "none",
							borderRadius: binding === "case" ? "0.15rem" : "0.2rem 0.2rem 0.1rem 0.1rem",
							cursor: "pointer",
							color: "oklch(0.97 0.01 90)",
							textShadow: "0 1px 1px oklch(0 0 0 / 0.45)",
							background: binding === "case" ? caseFace(tint) : bookFace(tint),
							boxShadow: "inset 0 1px 0 oklch(1 0 0 / 0.12), 2px 0 3px -1px oklch(0 0 0 / 0.35)",
							transition: "transform 200ms ease",
						}),
						motionSafe(hover(raw({ transform: "translateY(-0.4rem)" }))),
						motionSafe(focusVisible(raw({ transform: "translateY(-0.4rem)" }))),
						focusVisible(outline({ color: "brand.ring", offset: 2 })),
						on("pointerenter", () => fetchCover(dialog)),
						on("focus", () => fetchCover(dialog)),
						on("pointerdown", () => fetchCover(dialog)),
						on("click", (event) => {
							if (!canTurnBook()) return;
							let target = document.getElementById(dialog);
							if (!(target instanceof HTMLDialogElement)) return;
							event.preventDefault();
							takeDown(event.currentTarget, target);
						}),
					]}
				>
					<span
						mix={[
							raw({
								display: "flex",
								flexDirection: "column",
								alignItems: "center",
								justifyContent: "safe center",
								height: "100%",
								overflow: "hidden",
								maskImage: "linear-gradient(180deg, black calc(100% - 1.25rem), transparent)",
							}),
						]}
					>
						<span
							mix={[
								raw({ writingMode: "vertical-rl", textOrientation: "mixed", whiteSpace: "nowrap" }),
							]}
						>
							{title}
						</span>
					</span>
				</button>
			);
		};
	},
);
