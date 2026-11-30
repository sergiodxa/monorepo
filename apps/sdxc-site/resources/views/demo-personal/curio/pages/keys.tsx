/**
 * Drawer F, orphan keys: the physical collection laid in a felt specimen tray, every key drawn
 * to the same scale with its label pinned beneath, filtered by metal; and per key a specimen
 * sheet with a millimetre rule, its tag, the guess at what it opened and its story.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { focusVisible, hover } from "@sdxc/u/state";

import type { DemoPersonalContext } from "~/resources/views/demo-personal";

import type { Material, OrphanKey } from "../data/keys";

import { KeyArt } from "../art";
import { findAccession } from "../data/catalogue";
import { labelDate } from "../data/collections";
import { KEYS, MATERIALS } from "../data/keys";
import {
	BackTo,
	column,
	display,
	Filters,
	KeptNear,
	mono,
	Prose,
	quietLink,
	RoomHead,
	SpecimenLabel,
} from "../parts";

namespace KeysRoom {
	export interface Props {
		context: DemoPersonalContext;
	}
}

/** The material filter and the tray, longest keys given the widest compartments. */
export function KeysRoom(handle: Handle<KeysRoom.Props>) {
	return () => {
		let { href, query } = handle.props.context;
		let param = query.get("material");
		let material = param !== null && Object.hasOwn(MATERIALS, param) ? (param as Material) : null;
		let shown = KEYS.filter((key) => material === null || key.material === material);
		return (
			<div mix={[column()]}>
				<RoomHead collection="keys" count={KEYS.length}>
					<Filters
						collection="keys"
						label="Metal"
						links={[
							{
								label: "Every metal",
								href: href("keys"),
								current: material === null,
								count: KEYS.length,
							},
							...(Object.keys(MATERIALS) as Material[]).map((key) => ({
								label: MATERIALS[key].label,
								href: `${href("keys")}?material=${key}`,
								current: material === key,
								count: KEYS.filter((item) => item.material === key).length,
							})),
						]}
					/>
				</RoomHead>
				<ul
					data-slot="curio-key-tray"
					mix={[
						raw({
							listStyle: "none",
							margin: "2.5rem 0 0",
							padding: "clamp(0.6rem, 2vw, 1.2rem)",
							display: "grid",
							gap: "clamp(0.6rem, 1.5vw, 1rem)",
							gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 15rem), 1fr))",
							gridAutoFlow: "dense",
							backgroundColor: "oklch(0.32 0.05 160)",
							backgroundImage: "radial-gradient(rgb(255 255 255 / 0.05) 1px, transparent 1.5px)",
							backgroundSize: "5px 5px",
							borderRadius: "4px",
							boxShadow:
								"inset 0 0 0 10px oklch(0.4 0.06 60), inset 0 0 0 12px oklch(0.25 0.04 60), 0 24px 40px -30px rgb(0 0 0 / 0.7)",
						}),
					]}
				>
					{shown.map((key) => (
						<li
							mix={[
								media(
									"(min-width: 40rem)",
									raw({ gridColumn: key.length > 60 ? "span 2" : "auto" }),
								),
							]}
						>
							<Compartment item={key} href={href(`keys/${key.slug}`)} />
						</li>
					))}
				</ul>
				<p mix={[mono("0.64rem"), raw({ color: "var(--curio-muted)", marginBlockStart: "1rem" })]}>
					Every key in the tray is drawn at the same scale, so the long ones look long.
				</p>
			</div>
		);
	};
}

namespace Compartment {
	export interface Props {
		item: OrphanKey;
		href: string;
	}
}

/** One compartment of the tray: the key on felt, drawn to scale, and its paper label. */
function Compartment(handle: Handle<Compartment.Props>) {
	return () => {
		let { href, item } = handle.props;
		return (
			<a
				href={href}
				mix={[
					vstack({ gap: 4, align: "stretch", justify: "between" }),
					raw({
						blockSize: "100%",
						padding: "1.6rem 1rem 1rem",
						backgroundColor: "rgb(0 0 0 / 0.18)",
						boxShadow: "inset 0 2px 6px rgb(0 0 0 / 0.45)",
						color: "inherit",
						textDecoration: "none",
						"--curio-paper": "oklch(0.32 0.05 160)",
					}),
					hover(raw({ backgroundColor: "rgb(255 255 255 / 0.06)" })),
					focusVisible(raw({ outline: "3px solid var(--curio-keys)", outlineOffset: "-3px" })),
				]}
			>
				<span mix={[raw({ display: "block", filter: "drop-shadow(0 6px 4px rgb(0 0 0 / 0.45))" })]}>
					<KeyArt item={item} toScale />
				</span>
				<span
					mix={[
						raw({
							alignSelf: "start",
							rotate: "-1.5deg",
							"--curio-paper": "oklch(0.97 0.02 85)",
							"--curio-ink": "oklch(0.18 0.012 255)",
							"--curio-muted": "oklch(0.42 0.014 255)",
							"--curio-rule": "oklch(0.18 0.012 255 / 0.16)",
						}),
					]}
				>
					<SpecimenLabel collection="keys">
						<SpecimenLabel.Number>{findAccession("keys", item.slug)?.number}</SpecimenLabel.Number>
						<SpecimenLabel.Title>{item.name}</SpecimenLabel.Title>
						<SpecimenLabel.Meta>
							{MATERIALS[item.material].label} · {item.length} mm · {item.era}
						</SpecimenLabel.Meta>
					</SpecimenLabel>
				</span>
			</a>
		);
	};
}

namespace KeyPage {
	export interface Props {
		context: DemoPersonalContext;
		slug: string;
	}
}

/**
 * One key's specimen sheet: the drawing over a millimetre rule, its tag if it came with one,
 * the facts and the guess at what it opened, its story and what it is kept near.
 */
export function KeyPage(handle: Handle<KeyPage.Props>) {
	return () => {
		let { context, slug } = handle.props;
		let { href } = context;
		let index = KEYS.findIndex((entry) => entry.slug === slug);
		let item = KEYS[index]!;
		let next = KEYS[(index + 1) % KEYS.length]!;
		return (
			<div mix={[column()]}>
				<BackTo href={href("keys")} label="the tray" />
				<header mix={[vstack({ gap: 3, align: "start" }), raw({ paddingBlock: "1.5rem 2rem" })]}>
					<span mix={[mono()]}>
						{findAccession("keys", item.slug)?.number} · {MATERIALS[item.material].label} ·{" "}
						{item.era}
					</span>
					<h1 mix={[display("clamp(2.8rem, 8vw, 6.4rem)")]}>{item.name}</h1>
				</header>
				<figure
					data-slot="curio-specimen-sheet"
					mix={[
						raw({
							margin: 0,
							position: "relative",
							padding: "clamp(2rem, 6vw, 4.5rem) clamp(1rem, 5vw, 4rem) 2rem",
							backgroundColor: "var(--curio-paper)",
							border: "1px solid var(--curio-rule)",
							boxShadow: "0 30px 50px -40px rgb(0 0 0 / 0.7)",
						}),
					]}
				>
					<div
						mix={[
							raw({
								maxInlineSize: `${Math.max(18, item.length * 0.45)}rem`,
								marginInline: "auto",
							}),
						]}
					>
						<KeyArt item={item} />
						<Ruler length={item.length} />
					</div>
					{item.tag === undefined ? null : (
						<span
							mix={[
								mono("0.8rem"),
								raw({
									position: "absolute",
									insetBlockStart: "1.25rem",
									insetInlineEnd: "clamp(1rem, 4vw, 3rem)",
									padding: "0.5rem 0.9rem 0.5rem 1.6rem",
									backgroundColor: "oklch(0.88 0.05 80)",
									color: "oklch(0.25 0.03 60)",
									rotate: "6deg",
									fontWeight: 700,
									clipPath: "polygon(0.9rem 0, 100% 0, 100% 100%, 0.9rem 100%, 0 50%)",
								}),
							]}
						>
							Tag: {item.tag}
						</span>
					)}
					<figcaption
						mix={[
							mono("0.62rem"),
							raw({ color: "var(--curio-muted)", textAlign: "center", marginBlockStart: "1.5rem" }),
						]}
					>
						Drawn side-on, bow to tip, {item.length} millimetres
					</figcaption>
				</figure>
				<div
					mix={[
						raw({ display: "grid", gap: "2.5rem", paddingBlockStart: "3rem" }),
						media(
							"(min-width: 56rem)",
							raw({ gridTemplateColumns: "20rem minmax(0, 1fr)", gap: "4rem" }),
						),
					]}
				>
					<SpecimenLabel
						collection="keys"
						data-slot="curio-key-label"
						mix={[raw({ alignSelf: "start" })]}
					>
						<SpecimenLabel.Number>{findAccession("keys", item.slug)?.number}</SpecimenLabel.Number>
						<SpecimenLabel.Title>Found</SpecimenLabel.Title>
						<SpecimenLabel.Note>{item.found}</SpecimenLabel.Note>
						<SpecimenLabel.Title>Probably opened</SpecimenLabel.Title>
						<SpecimenLabel.Note>{item.opened}</SpecimenLabel.Note>
						<SpecimenLabel.Meta>
							A guess, labelled as one · catalogued {labelDate(item.added)}
						</SpecimenLabel.Meta>
					</SpecimenLabel>
					<Prose paragraphs={item.story} />
				</div>
				<div mix={[raw({ display: "grid", gap: "3rem", paddingBlockStart: "3.5rem" })]}>
					<KeptNear refs={item.related} href={href} />
					<a
						href={href(`keys/${next.slug}`)}
						mix={[
							hstack({ gap: 4, align: "center", justify: "between" }),
							quietLink(),
							raw({ borderBlock: "2px solid var(--curio-ink)", paddingBlock: "1.25rem" }),
						]}
					>
						<span mix={[mono()]}>Next in the tray</span>
						<span mix={[display("clamp(1.6rem, 4vw, 2.6rem)")]}>{next.name} →</span>
					</a>
				</div>
			</div>
		);
	};
}

/** How far a rule's tick reaches down: longest at each centimetre, middling at each half. */
function tickHeight(mm: number): number {
	if (mm % 10 === 0) return 9;
	if (mm % 5 === 0) return 6;
	return 4;
}

namespace Ruler {
	export interface Props {
		/** The key's length in millimetres, which the rule runs to. */
		length: number;
	}
}

/** A millimetre rule under the drawing, at the drawing's own two units to the millimetre. */
function Ruler(handle: Handle<Ruler.Props>) {
	return () => {
		let { length } = handle.props;
		let width = length * 2 + 24;
		return (
			<svg
				viewBox={`0 0 ${width} 22`}
				width="100%"
				aria-hidden="true"
				style="display:block;margin-block-start:0.75rem;overflow:visible;font-family:var(--curio-mono)"
			>
				<path d={`M3 1 H${3 + length * 2}`} stroke="var(--curio-ink)" stroke-width="1" />
				{Array.from({ length: length + 1 }, (_, mm) => (
					<path
						d={`M${3 + mm * 2} 1 V${tickHeight(mm)}`}
						stroke="var(--curio-ink)"
						stroke-width="0.5"
					/>
				))}
				{Array.from({ length: Math.floor(length / 10) + 1 }, (_, cm) => (
					<text x={3 + cm * 20} y="18" font-size="6" text-anchor="middle" fill="var(--curio-muted)">
						{cm * 10}
					</text>
				))}
			</svg>
		);
	};
}
