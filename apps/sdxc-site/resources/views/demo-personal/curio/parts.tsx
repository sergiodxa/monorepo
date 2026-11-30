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
import { media, motionSafe } from "@sdxc/u/responsive";
import { focusVisible, hover, when } from "@sdxc/u/state";
import { FilterLinks } from "@sdxc/ui";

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

namespace SpecimenLabel {
	/** Native `<div>` attributes plus the drawer the object belongs to. */
	export interface Props extends TagProps<"div"> {
		collection: CollectionId;
	}
}

/**
 * A museum label on cream card: a catalogue number keyed by its drawer's colour, a title, a
 * meta line and Noor's note, each a part, so any object in any drawer is labelled alike.
 *
 * @example <SpecimenLabel collection="keys"><SpecimenLabel.Number>KY·004</SpecimenLabel.Number><SpecimenLabel.Title>The diary key</SpecimenLabel.Title></SpecimenLabel>
 */
export function SpecimenLabel(handle: Handle<SpecimenLabel.Props>) {
	return () => {
		let { collection: id, mix, children, ...rest } = handle.props;
		return (
			<div
				data-slot="curio-label"
				{...rest}
				style={`--curio-key: ${tint(id)}`}
				mix={mergeMix(
					[
						vstack({ gap: 1.5, align: "stretch" }),
						raw({
							backgroundColor: "var(--curio-paper)",
							color: "var(--curio-ink)",
							border: "1px solid var(--curio-rule)",
							padding: "0.75rem 0.9rem 0.85rem",
							boxShadow: "0 1px 0 var(--curio-rule), 0 10px 24px -18px rgb(0 0 0 / 0.5)",
						}),
					],
					mix,
				)}
			>
				{children}
			</div>
		);
	};
}

/** The catalogue number, led by a square of the drawer's colour. */
SpecimenLabel.Number = function SpecimenLabelNumber(handle: Handle<TagProps<"span">>) {
	return () => {
		let { mix, children, ...rest } = handle.props;
		return (
			<span
				{...rest}
				mix={mergeMix(
					[hstack({ gap: 1.5, align: "center" }), mono(), raw({ fontWeight: 600 })],
					mix,
				)}
			>
				<span
					aria-hidden="true"
					mix={[
						raw({
							inlineSize: "0.7rem",
							blockSize: "0.7rem",
							backgroundColor: "var(--curio-key)",
							flex: "none",
						}),
					]}
				/>
				{children}
			</span>
		);
	};
};

/** The object's name, set in the display face. */
SpecimenLabel.Title = function SpecimenLabelTitle(handle: Handle<TagProps<"span">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				{...rest}
				mix={mergeMix(
					[display("1.2rem"), raw({ lineHeight: 1.05, letterSpacing: "-0.02em" })],
					mix,
				)}
			/>
		);
	};
};

/** A line of facts: maker, place, date, material. */
SpecimenLabel.Meta = function SpecimenLabelMeta(handle: Handle<TagProps<"span">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				{...rest}
				mix={mergeMix([mono("0.68rem"), raw({ color: "var(--curio-muted)" })], mix)}
			/>
		);
	};
};

/** Noor's aside, in the italic annotation serif. */
SpecimenLabel.Note = function SpecimenLabelNote(handle: Handle<TagProps<"span">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				{...rest}
				mix={mergeMix(
					[
						raw({
							fontFamily: SERIF,
							fontStyle: "italic",
							fontSize: "0.98rem",
							lineHeight: 1.4,
							textWrap: "pretty",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

namespace Tape {
	export interface Props {
		/** Where the strip sits on the piece it holds. */
		at?: "top" | "start" | "end";
	}
}

/** A strip of translucent tape, holding a piece to the wall; decoration only. */
export function Tape(handle: Handle<Tape.Props>) {
	return () => {
		let { at = "top" } = handle.props;
		let place = {
			top: {
				insetBlockStart: "-0.7rem",
				insetInlineStart: "50%",
				translate: "-50% 0",
				rotate: "-3deg",
			},
			start: { insetBlockStart: "-0.4rem", insetInlineStart: "-1rem", rotate: "-38deg" },
			end: { insetBlockStart: "-0.4rem", insetInlineEnd: "-1rem", rotate: "36deg" },
		}[at];
		return (
			<span
				aria-hidden="true"
				mix={[
					raw({
						position: "absolute",
						zIndex: 2,
						inlineSize: "5.5rem",
						blockSize: "1.4rem",
						backgroundColor: "var(--curio-tape)",
						backgroundImage:
							"repeating-linear-gradient(90deg, transparent 0 3px, rgb(255 255 255 / 0.12) 3px 4px)",
						clipPath:
							"polygon(2% 8%, 0 30%, 3% 52%, 0 76%, 2% 100%, 98% 94%, 100% 70%, 97% 46%, 100% 22%, 98% 0)",
						pointerEvents: "none",
						...place,
					}),
				]}
			/>
		);
	};
}

namespace Pinned {
	/** Native `<div>` attributes plus how far the piece leans. */
	export interface Props extends TagProps<"div"> {
		/** Degrees the piece leans on the wall; it straightens under the pointer. */
		tilt?: number;
	}
}

/**
 * A piece pinned to the wall: positioned for its tape, tilted a little, and set straight when
 * the pointer or focus reaches it. Tilts halve on a phone, where the wall is one column.
 */
export function Pinned(handle: Handle<Pinned.Props>) {
	return () => {
		let { tilt = 0, mix, ...rest } = handle.props;
		return (
			<div
				{...rest}
				style={`--curio-tilt: ${tilt}deg`}
				mix={mergeMix(
					[
						raw({ position: "relative", rotate: "calc(var(--curio-tilt) / 2)" }),
						media("(min-width: 48rem)", raw({ rotate: "var(--curio-tilt)" })),
						motionSafe(
							raw({
								transition:
									"rotate 260ms cubic-bezier(.3,.7,.4,1), translate 260ms cubic-bezier(.3,.7,.4,1)",
							}),
						),
						when("&:is(:hover, :focus-within)", raw({ rotate: "0deg", translate: "0 -3px" })),
					],
					mix,
				)}
			/>
		);
	};
}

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
				<ul
					mix={[
						raw({
							listStyle: "none",
							margin: 0,
							padding: 0,
							display: "grid",
							gap: "1rem",
							gridTemplateColumns: "repeat(auto-fill, minmax(15rem, 1fr))",
						}),
					]}
				>
					{items.map(({ because, entry }, index) => (
						<li>
							<Pinned tilt={index % 2 === 0 ? -1 : 1.2}>
								<a href={pathHref(href, entry.path)} mix={objectLink()}>
									<SpecimenLabel collection={entry.collection}>
										<SpecimenLabel.Number>
											{entry.number} · {collection(entry.collection).label}
										</SpecimenLabel.Number>
										<SpecimenLabel.Title>{entry.title}</SpecimenLabel.Title>
										<SpecimenLabel.Note>{because}</SpecimenLabel.Note>
									</SpecimenLabel>
								</a>
							</Pinned>
						</li>
					))}
				</ul>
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
