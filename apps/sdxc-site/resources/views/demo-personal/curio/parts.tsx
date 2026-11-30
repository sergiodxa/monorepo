/**
 * The cabinet's shared pieces: specimen labels with catalogue numbers, strips of tape, pinned
 * pieces that tilt on the wall, a drawer's room header, filter rows and the "kept near" links
 * between drawers. Every drawer's page is assembled from these so the cabinet reads as one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "remix/component";

import { fg } from "@sdxc/u/color";
import { mergeMix, raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { focusVisible, hover } from "@sdxc/u/state";
import { FilterLinks } from "@sdxc/ui";
import { CrossRefs } from "@sdxc/ui/personal";

import type { CollectionId, ObjectRef } from "./data/collections";

import { resolveRefs } from "./data/catalogue";
import { collection } from "./data/collections";

/** The display face: a heavy grotesk, set tight, for titles and numbers. */
export const DISPLAY = "var(--curio-display)";

/** The label face: a monospace for catalogue numbers, dates and small capitals. */
export const MONO = "var(--curio-mono)";

/** The annotation face: an italic book serif, Noor's own voice in the margins. */
export const SERIF = "var(--curio-serif)";

/** The widest a page's content runs. */
export const PAGE_MAX = "88rem";

/** The colour a drawer is keyed by, which flips lighter in the dark scheme. */
export function tint(id: CollectionId): string {
	return `var(--curio-${id})`;
}

/**
 * The address of a catalogue path, keeping a `#fragment` out of the encoded page path so
 * a subject on the learning page links to its own section.
 */
export function pathHref(href: (page?: string) => string, path: string): string {
	let [page, fragment] = path.split("#");
	return fragment === undefined ? href(page) : `${href(page)}#${fragment}`;
}

/** The page's column: centred, padded at the edges, never wider than {@link PAGE_MAX}. */
export function column() {
	return [
		raw({
			inlineSize: "100%",
			maxInlineSize: PAGE_MAX,
			marginInline: "auto",
			paddingInline: "clamp(1rem, 4vw, 3rem)",
		}),
	];
}

/** Small monospace capitals, the voice of every label, stamp and date. */
export function mono(size = "0.72rem") {
	return raw({
		fontFamily: MONO,
		fontSize: size,
		letterSpacing: "0.06em",
		textTransform: "uppercase",
		lineHeight: 1.4,
	});
}

/** A heavy display setting at a fluid size, for titles that carry a page. */
export function display(size: string) {
	return raw({
		fontFamily: DISPLAY,
		fontWeight: 850,
		fontSize: size,
		lineHeight: 0.92,
		letterSpacing: "-0.035em",
		textWrap: "balance",
		margin: 0,
	});
}

/** A link that underlines under the pointer and rings on focus, in the surrounding colour. */
export function quietLink() {
	return [
		raw({ color: "inherit", textDecoration: "none", borderRadius: "2px" }),
		hover(raw({ textDecoration: "underline", textUnderlineOffset: "0.2em" })),
		focusVisible(raw({ outline: "2px solid var(--curio-ink)", outlineOffset: "3px" })),
	];
}

/** A block link around a whole object, which lifts slightly and rings on focus. */
export function objectLink() {
	return [
		raw({ display: "block", color: "inherit", textDecoration: "none", borderRadius: "3px" }),
		focusVisible(raw({ outline: "3px solid var(--curio-ink)", outlineOffset: "4px" })),
	];
}

/**
 * The custom property that keys a package `SpecimenLabel` to a drawer: its catalogue-number
 * square takes the drawer's colour, so every label still says where the object lives.
 *
 * @example <SpecimenLabel style={labelKey("keys")}>…</SpecimenLabel>
 */
export function labelKey(id: CollectionId): string {
	return `--ui-specimen-label-key: ${tint(id)}`;
}

/**
 * The cabinet's look for the `@sdxc/ui` parts it hangs: cream labels in its faces, translucent
 * tape, paper cross-references and meters in its ink. Set once on the shell, so a part
 * dropped into any drawer already reads as Curio's.
 */
export const PART_STYLES = {
	"--ui-specimen-label-bg": "var(--curio-paper)",
	"--ui-specimen-label-fg": "var(--curio-ink)",
	"--ui-specimen-label-border-color": "var(--curio-rule)",
	"--ui-specimen-label-shadow": "0 1px 0 var(--curio-rule), 0 10px 24px -18px rgb(0 0 0 / 0.5)",
	"--ui-specimen-label-padding": "0.75rem 0.9rem 0.85rem",
	"--ui-specimen-label-mono-font-family": MONO,
	"--ui-specimen-label-title-font-family": DISPLAY,
	"--ui-specimen-label-title-font-size": "1.2rem",
	"--ui-specimen-label-title-font-weight": "850",
	"--ui-specimen-label-meta-fg": "var(--curio-muted)",
	"--ui-specimen-label-note-font-family": SERIF,
	"--ui-specimen-label-note-font-size": "0.98rem",
	"--ui-tape-bg": "var(--curio-tape)",
	"--ui-cross-refs-item-bg": "var(--curio-paper)",
	"--ui-cross-refs-item-border-color": "var(--curio-rule)",
	"--ui-cross-refs-kind-font-family": MONO,
	"--ui-cross-refs-title-font-family": DISPLAY,
	"--ui-cross-refs-reason-font-family": SERIF,
	"--ui-segmented-meter-track": "var(--curio-rule)",
	"--ui-segmented-meter-fill-outline": "var(--curio-ink)",
} as const;

namespace RoomHead {
	export interface Props {
		collection: CollectionId;
		/** How many objects the drawer holds, printed on its label. */
		count: number;
		/** A line about the layout or the filter in view, under Noor's aside. */
		children?: RemixNode;
	}
}

/**
 * The top of a drawer's room: its letter, huge and in its colour, its name, Noor's aside and
 * the object count, set like the label on a cabinet drawer.
 */
export function RoomHead(handle: Handle<RoomHead.Props>) {
	return () => {
		let { children, collection: id, count } = handle.props;
		let entry = collection(id);
		return (
			<header
				data-slot={`curio-room-${id}`}
				mix={[
					raw({
						display: "grid",
						gridTemplateColumns: "auto minmax(0, 1fr)",
						alignItems: "end",
						columnGap: "clamp(1rem, 3vw, 2.5rem)",
						rowGap: "1rem",
						paddingBlock: "clamp(2rem, 5vw, 4rem) 1.5rem",
						borderBlockEnd: "2px solid var(--curio-ink)",
					}),
				]}
			>
				<span
					aria-hidden="true"
					mix={[
						display("clamp(5rem, 16vw, 11rem)"),
						raw({ color: tint(id), lineHeight: 0.78, WebkitTextStroke: "2px var(--curio-ink)" }),
					]}
				>
					{entry.drawer}
				</span>
				<div mix={[vstack({ gap: 3, align: "start" }), raw({ minInlineSize: 0 })]}>
					<span mix={[mono()]}>
						Drawer {entry.drawer} · {entry.prefix}·001–{String(count).padStart(3, "0")} · {count}{" "}
						objects
					</span>
					<h1 mix={[display("clamp(2.6rem, 7vw, 5.5rem)")]}>{entry.label}</h1>
					<p
						mix={[
							raw({
								fontFamily: SERIF,
								fontStyle: "italic",
								fontSize: "clamp(1.05rem, 1.6vw, 1.3rem)",
								lineHeight: 1.4,
								margin: 0,
								maxInlineSize: "40rem",
								textWrap: "pretty",
							}),
						]}
					>
						“{entry.aside}”
					</p>
					{children}
				</div>
			</header>
		);
	};
}

namespace Filters {
	export interface Props {
		label: string;
		/** Every filter as a label, an address and whether it is the one showing. */
		links: readonly { label: string; href: string; current: boolean; count?: number }[];
		collection: CollectionId;
	}
}

/**
 * A row of filter links set as index tabs, the current one filled in the drawer's colour.
 * Each is a plain address, so a filtered drawer is shareable and works without script.
 */
export function Filters(handle: Handle<Filters.Props>) {
	return () => {
		let { collection: id, label, links } = handle.props;
		return (
			<div
				mix={[hstack({ gap: 3, align: "center" }), raw({ flexWrap: "wrap" })]}
				data-slot={`curio-filters-${id}`}
			>
				<span mix={[mono(), raw({ color: "var(--curio-muted)" })]}>{label}</span>
				<FilterLinks
					wrap
					aria-label={label}
					mix={[
						raw({
							"--ui-filter-links-gap": "0.35rem",
							"--ui-filter-links-link-radius": "2px",
							"--ui-filter-links-link-border-width": "1px",
							"--ui-filter-links-link-border-style": "solid",
							"--ui-filter-links-link-border-color": "var(--curio-ink)",
							"--ui-filter-links-link-bg": "var(--curio-paper)",
							"--ui-filter-links-link-fg": "var(--curio-ink)",
							"--ui-filter-links-link-hover-bg": "var(--curio-wall-deep)",
							"--ui-filter-links-link-hover-fg": "var(--curio-ink)",
							"--ui-filter-links-link-font-family": MONO,
							"--ui-filter-links-link-font-size": "0.72rem",
							"--ui-filter-links-link-text-transform": "uppercase",
							"--ui-filter-links-link-letter-spacing": "0.06em",
							"--ui-filter-links-link-padding": "0.4rem 0.7rem",
							"--ui-filter-links-current-bg": tint(id),
							"--ui-filter-links-current-fg": "var(--curio-on-key)",
							"--ui-filter-links-current-border-color": "var(--curio-ink)",
							flexWrap: "wrap",
							overflow: "visible",
						}),
					]}
				>
					{links.map((link) => (
						<FilterLinks.Link href={link.href} current={link.current}>
							{link.label}
							{link.count === undefined ? null : (
								<FilterLinks.Count>{link.count}</FilterLinks.Count>
							)}
						</FilterLinks.Link>
					))}
				</FilterLinks>
			</div>
		);
	};
}

namespace KeptNear {
	export interface Props {
		refs: readonly ObjectRef[] | undefined;
		href: (page?: string) => string;
	}
}

/**
 * The objects in other drawers that belong with this one, each a label with Noor's reason,
 * so a visitor can wander from a film to a record to a key as she would in the room.
 */
export function KeptNear(handle: Handle<KeptNear.Props>) {
	return () => {
		let { href, refs } = handle.props;
		let items = resolveRefs(refs);
		if (items.length === 0) return null;
		return (
			<aside
				aria-labelledby="curio-kept-near"
				data-slot="curio-kept-near"
				mix={[vstack({ gap: 4, align: "stretch" })]}
			>
				<h2 id="curio-kept-near" mix={[mono("0.78rem"), raw({ margin: 0, fontWeight: 600 })]}>
					Kept near it in the cabinet
				</h2>
				<CrossRefs items={items} tilt={1}>
					{({ because, entry }) => (
						<CrossRefs.Item href={pathHref(href, entry.path)}>
							<CrossRefs.Kind
								style={`--ui-cross-refs-kind-color: ${tint(entry.collection)}`}
								mix={[raw({ fontWeight: 600 })]}
							>
								{entry.number} · {collection(entry.collection).label}
							</CrossRefs.Kind>
							<CrossRefs.Title mix={[raw({ letterSpacing: "-0.02em" })]}>
								{entry.title}
							</CrossRefs.Title>
							<CrossRefs.Reason>{because}</CrossRefs.Reason>
						</CrossRefs.Item>
					)}
				</CrossRefs>
			</aside>
		);
	};
}

namespace BackTo {
	export interface Props {
		href: string;
		label: string;
	}
}

/** The way back to the drawer an object came from, above its page. */
export function BackTo(handle: Handle<BackTo.Props>) {
	return () => {
		let { href, label } = handle.props;
		return (
			<a
				href={href}
				mix={[
					mono(),
					quietLink(),
					raw({ display: "inline-block", paddingBlock: "1.25rem 0.5rem" }),
				]}
			>
				← Back to {label}
			</a>
		);
	};
}

namespace Stamp {
	/** Native `<span>` attributes plus the ink colour. */
	export interface Props extends TagProps<"span"> {
		color?: string;
	}
}

/** A rubber stamp: bordered capitals, slightly rotated, in one ink. */
export function Stamp(handle: Handle<Stamp.Props>) {
	return () => {
		let { color = "var(--curio-records)", mix, ...rest } = handle.props;
		return (
			<span
				{...rest}
				mix={mergeMix(
					[
						mono("0.7rem"),
						raw({
							display: "inline-block",
							color,
							border: `2px solid ${color}`,
							borderRadius: "3px",
							padding: "0.2rem 0.45rem",
							rotate: "-4deg",
							fontWeight: 700,
						}),
					],
					mix,
				)}
			/>
		);
	};
}

namespace Prose {
	export interface Props {
		paragraphs: readonly string[];
	}
}

/** Paragraphs set for reading: the body face at a comfortable measure. */
export function Prose(handle: Handle<Prose.Props>) {
	return () => (
		<div
			mix={[
				vstack({ gap: 4, align: "stretch" }),
				raw({ maxInlineSize: "38rem", fontSize: "1.08rem", lineHeight: 1.65 }),
			]}
		>
			{handle.props.paragraphs.map((paragraph) => (
				<p mix={[raw({ margin: 0, textWrap: "pretty" }), fg("neutral.emphasis")]}>{paragraph}</p>
			))}
		</div>
	);
}
