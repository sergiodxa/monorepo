/**
 * A cover that grows from a grid into its own view and back, and a book that shrinks into its shelf
 * row. Press one to see it move.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, css, on } from "@remix-run/component";
import { bg, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { gap, grid, gridTemplate, vstack } from "@sdxc/u/layout";
import { bs, is, maxIs, p } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { Button } from "./button.js";
import { SharedElement } from "./shared-element.js";
import { Text } from "./text.js";

/** The covers the grid lays out. */
const COVERS = [
	{ slug: "standards", title: "Built on standards", tint: "brand" },
	{ slug: "results", title: "Results everywhere", tint: "success" },
	{ slug: "schemas", title: "One schema, both ends", tint: "warning" },
] as const;

/** Draws the change inside a view transition, which is what moves the element shared by both views. */
function morph(handle: Handle) {
	if (typeof document.startViewTransition !== "function") return void handle.update();
	document.startViewTransition(() => handle.update());
}

/** A grid of covers and the view each one opens. */
export const CoverGrid = clientEntry(import.meta.url, function CoverGrid(handle: Handle) {
	let openSlug: string | null = null;

	/** Opens one cover, or the grid again. */
	function open(slug: string | null) {
		openSlug = slug;
		morph(handle);
	}

	return () => {
		let cover = COVERS.find((entry) => entry.slug === openSlug);

		if (cover === undefined) {
			return (
				<div
					mix={[
						grid(),
						gridTemplate({ columns: "repeat(3, 1fr)" }),
						gap(3),
						is("full"),
						maxIs("26rem"),
					]}
				>
					{COVERS.map((entry) => (
						<Button
							key={entry.slug}
							variant="ghost"
							mix={[
								p(0),
								is("full"),
								bs("5rem"),
								css({ whiteSpace: "normal" }),
								on<HTMLButtonElement, "click">("click", () => open(entry.slug)),
							]}
						>
							<SharedElement
								id={`cover-${entry.slug}`}
								mix={[
									is("full"),
									bs("full"),
									rounded("lg"),
									bg(`${entry.tint}.tint`),
									fg(entry.tint),
									p(2),
									text("xs"),
									weight("medium"),
									css({ display: "grid", placeItems: "center", textAlign: "center" }),
								]}
							>
								{entry.title}
							</SharedElement>
						</Button>
					))}
				</div>
			);
		}

		return (
			<div mix={[vstack({ gap: 3, align: "stretch" }), is("full"), maxIs("26rem")]}>
				<SharedElement
					id={`cover-${cover.slug}`}
					mix={[
						is("full"),
						bs("9rem"),
						rounded("lg"),
						bg(`${cover.tint}.tint`),
						fg(cover.tint),
						p(4),
						text("xl"),
						weight("semibold"),
						css({ display: "grid", placeItems: "center", textAlign: "center" }),
					]}
				>
					{cover.title}
				</SharedElement>
				<div>
					<Button
						variant="outline"
						size="sm"
						mix={on<HTMLButtonElement, "click">("click", () => open(null))}
					>
						Back to the grid
					</Button>
				</div>
			</div>
		);
	};
});

/** A book's page, whose cover becomes the thumbnail of its row on the shelf. */
export const BookPage = clientEntry(import.meta.url, function BookPage(handle: Handle) {
	let onPage = true;

	/** Goes to the book's page, or back to the shelf. */
	function go(toPage: boolean) {
		onPage = toPage;
		morph(handle);
	}

	return () => {
		if (onPage) {
			return (
				<div mix={vstack({ gap: 3, align: "start" })}>
					<SharedElement
						id="book-cover"
						mix={[
							is("8rem"),
							bs("11rem"),
							rounded("lg"),
							bg("brand.tint"),
							fg("brand"),
							p(3),
							weight("semibold"),
							css({ display: "grid", placeItems: "center", textAlign: "center" }),
						]}
					>
						Built on Standards
					</SharedElement>
					<Text>Built on Standards, by Ana Torres</Text>
					<Button
						variant="outline"
						size="sm"
						mix={on<HTMLButtonElement, "click">("click", () => go(false))}
					>
						Back to the shelf
					</Button>
				</div>
			);
		}

		return (
			<Button
				variant="ghost"
				mix={[bs("auto"), gap(3), on<HTMLButtonElement, "click">("click", () => go(true))]}
			>
				<SharedElement
					id="book-cover"
					mix={[
						is("2rem"),
						bs("2.75rem"),
						rounded("sm"),
						bg("brand.tint"),
						fg("brand"),
						text("xs"),
						css({ display: "grid", placeItems: "center", textAlign: "center" }),
					]}
				>
					B
				</SharedElement>
				Built on Standards
			</Button>
		);
	};
});

export default {
	coverGrid: () => <CoverGrid />,
	bookPage: () => <BookPage />,
} satisfies Stories;
