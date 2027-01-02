/**
 * Drawer G, writing: essays, lists and letters as sheets of paper on the desk, each stamped
 * with its form and filtered by it; and per piece a single typed sheet with a margin rule,
 * set the way its form reads: paragraphs, a numbered list or a letter with its sign-off.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { focusVisible, when } from "@sdxc/u/state";
import { Pinned, Tape } from "@sdxc/ui/personal";

import type { DemoPersonalContext } from "~/resources/views/demo-personal";

import type { Form, Piece } from "../data/writing";

import { findAccession } from "../data/catalogue";
import { labelDate } from "../data/collections";
import { FORMS, PIECES } from "../data/writing";
import {
	BackTo,
	column,
	display,
	Filters,
	KeptNear,
	mono,
	quietLink,
	RoomHead,
	SERIF,
	Stamp,
} from "../parts";

/** A sheet of writing paper with a red margin rule, the ground every piece is set on. */
function sheet() {
	return raw({
		backgroundColor: "var(--curio-paper)",
		backgroundImage:
			"linear-gradient(90deg, transparent calc(2.2rem - 1px), oklch(0.65 0.16 25 / 0.55) calc(2.2rem - 1px) calc(2.2rem + 1px), transparent calc(2.2rem + 1px))",
		border: "1px solid var(--curio-rule)",
		boxShadow: "0 1px 0 var(--curio-rule), 0 24px 40px -32px rgb(0 0 0 / 0.65)",
	});
}

namespace WritingRoom {
	export interface Props {
		context: DemoPersonalContext;
	}
}

/** The form filter and the pieces as sheets laid on the desk at slightly different angles. */
export function WritingRoom(handle: Handle<WritingRoom.Props>) {
	return () => {
		let { href, query } = handle.props.context;
		let param = query.get("form");
		let form = param !== null && Object.hasOwn(FORMS, param) ? (param as Form) : null;
		let shown = PIECES.filter((piece) => form === null || piece.form === form);
		return (
			<div mix={[column()]}>
				<RoomHead collection="writing" count={PIECES.length}>
					<Filters
						collection="writing"
						label="Form"
						links={[
							{
								label: "Everything",
								href: href("writing"),
								current: form === null,
								count: PIECES.length,
							},
							...(Object.keys(FORMS) as Form[]).map((key) => ({
								label: FORMS[key],
								href: `${href("writing")}?form=${key}`,
								current: form === key,
								count: PIECES.filter((piece) => piece.form === key).length,
							})),
						]}
					/>
				</RoomHead>
				<ul
					data-slot="curio-desk"
					mix={[
						raw({
							listStyle: "none",
							margin: 0,
							padding: "3rem 0 0",
							display: "grid",
							gap: "3rem 2.5rem",
							alignItems: "start",
						}),
						media("(min-width: 52rem)", raw({ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" })),
					]}
				>
					{shown.map((piece, index) => (
						<li
							mix={[
								media(
									"(min-width: 52rem)",
									raw({ marginBlockStart: index % 2 === 1 ? "4rem" : "0" }),
								),
							]}
						>
							<Pinned tilt={[-1.5, 1.2, 0.6, -2][index % 4]!}>
								{index % 2 === 0 ? <Tape at="top" /> : null}
								<SheetCard piece={piece} href={href(`writing/${piece.slug}`)} />
							</Pinned>
						</li>
					))}
				</ul>
			</div>
		);
	};
}

namespace SheetCard {
	export interface Props {
		piece: Piece;
		href: string;
	}
}

/** One piece as a sheet: its form stamped in the corner, the title typed, the opening lines. */
function SheetCard(handle: Handle<SheetCard.Props>) {
	return () => {
		let { href, piece } = handle.props;
		let opening = piece.form === "list" ? piece.body.slice(0, 3) : piece.body.slice(0, 1);
		return (
			<a
				href={href}
				mix={[
					vstack({ gap: 3, align: "stretch" }),
					sheet(),
					raw({
						position: "relative",
						padding: "1.6rem 1.4rem 1.6rem 3.2rem",
						color: "inherit",
						textDecoration: "none",
					}),
					focusVisible(raw({ outline: "3px solid var(--curio-writing)", outlineOffset: "4px" })),
				]}
			>
				<Stamp
					color="var(--curio-writing)"
					mix={[raw({ position: "absolute", insetBlockStart: "1rem", insetInlineEnd: "1rem" })]}
				>
					{FORMS[piece.form].slice(0, -1)}
				</Stamp>
				<span mix={[mono("0.64rem"), raw({ color: "var(--curio-muted)" })]}>
					{findAccession("writing", piece.slug)?.number} · {labelDate(piece.written)}
				</span>
				<span mix={[display("clamp(1.6rem, 3vw, 2.3rem)"), raw({ paddingInlineEnd: "4.5rem" })]}>
					{piece.title}
				</span>
				<span
					mix={[
						raw({ fontFamily: SERIF, fontStyle: "italic", fontSize: "1.05rem", lineHeight: 1.45 }),
					]}
				>
					{piece.dek}
				</span>
				<span
					mix={[
						raw({
							fontFamily: "var(--curio-mono)",
							fontSize: "0.8rem",
							lineHeight: 1.6,
							color: "var(--curio-muted)",
							display: "-webkit-box",
							WebkitLineClamp: 4,
							WebkitBoxOrient: "vertical",
							overflow: "hidden",
						}),
					]}
				>
					{opening.join(piece.form === "list" ? " / " : " ")}
				</span>
			</a>
		);
	};
}

namespace PiecePage {
	export interface Props {
		context: DemoPersonalContext;
		slug: string;
	}
}

/**
 * One piece on its own sheet: typed heading, dek, then the body set by form (a list
 * numbered large, a letter signed off at the right), then what it is kept near.
 */
export function PiecePage(handle: Handle<PiecePage.Props>) {
	return () => {
		let { context, slug } = handle.props;
		let { href } = context;
		let index = PIECES.findIndex((entry) => entry.slug === slug);
		let piece = PIECES[index]!;
		let next = PIECES[(index + 1) % PIECES.length]!;
		return (
			<div mix={[column()]}>
				<BackTo href={href("writing")} label="the desk" />
				<article
					data-slot="curio-sheet"
					mix={[
						sheet(),
						raw({
							maxInlineSize: "46rem",
							marginInline: "auto",
							marginBlockStart: "1.5rem",
							padding:
								"clamp(2rem, 5vw, 3.5rem) clamp(1.25rem, 5vw, 3.5rem) clamp(2rem, 5vw, 3.5rem) clamp(3.2rem, 7vw, 5rem)",
						}),
					]}
				>
					<header mix={[vstack({ gap: 3, align: "start" }), raw({ marginBlockEnd: "2.5rem" })]}>
						<span mix={[mono("0.66rem")]}>
							{findAccession("writing", piece.slug)?.number} · {FORMS[piece.form].slice(0, -1)} ·
							written {labelDate(piece.written)}
						</span>
						<h1 mix={[display("clamp(2.2rem, 6vw, 3.8rem)")]}>{piece.title}</h1>
						<p
							mix={[
								raw({
									margin: 0,
									fontFamily: SERIF,
									fontStyle: "italic",
									fontSize: "1.2rem",
									lineHeight: 1.45,
									color: "var(--curio-muted)",
								}),
							]}
						>
							{piece.dek}
						</p>
					</header>
					<PieceBody piece={piece} />
				</article>
				<div mix={[raw({ display: "grid", gap: "3rem", paddingBlockStart: "4rem" })]}>
					<KeptNear refs={piece.related} href={href} />
					<a
						href={href(`writing/${next.slug}`)}
						mix={[
							hstack({ gap: 4, align: "center", justify: "between" }),
							quietLink(),
							raw({ borderBlock: "2px solid var(--curio-ink)", paddingBlock: "1.25rem" }),
						]}
					>
						<span mix={[mono()]}>Next on the desk</span>
						<span mix={[display("clamp(1.4rem, 3.5vw, 2.3rem)"), raw({ textAlign: "end" })]}>
							{next.title} →
						</span>
					</a>
				</div>
			</div>
		);
	};
}

namespace PieceBody {
	export interface Props {
		piece: Piece;
	}
}

/** The body of a piece in the setting its form asks for. */
function PieceBody(handle: Handle<PieceBody.Props>) {
	return () => {
		let { piece } = handle.props;
		let reading = raw({
			fontFamily: SERIF,
			fontSize: "clamp(1.1rem, 1.6vw, 1.22rem)",
			lineHeight: 1.7,
			textWrap: "pretty",
		});
		if (piece.form === "list") {
			return (
				<ol
					mix={[
						reading,
						raw({
							listStyle: "none",
							margin: 0,
							padding: 0,
							display: "grid",
							gap: "1.1rem",
							counterReset: "curio-item",
						}),
					]}
				>
					{piece.body.map((item) => (
						<li
							mix={[
								raw({
									display: "grid",
									gridTemplateColumns: "2.6rem 1fr",
									alignItems: "baseline",
									counterIncrement: "curio-item",
								}),
								when(
									"&::before",
									raw({
										content: "counter(curio-item, decimal-leading-zero)",
										fontFamily: "var(--curio-display)",
										fontWeight: 850,
										fontSize: "1.3rem",
										color: "var(--curio-writing)",
									}),
								),
							]}
						>
							<span>{item}</span>
						</li>
					))}
				</ol>
			);
		}
		if (piece.form === "letter") {
			return (
				<div mix={[reading, vstack({ gap: 5, align: "stretch" })]}>
					{piece.body.map((paragraph, index) => (
						<p
							mix={[
								raw({
									margin: 0,
									fontStyle: index === 0 || index === piece.body.length - 1 ? "italic" : "normal",
									textAlign: index === piece.body.length - 1 ? "end" : "start",
								}),
							]}
						>
							{paragraph}
						</p>
					))}
				</div>
			);
		}
		return (
			<div mix={[reading, vstack({ gap: 5, align: "stretch" })]}>
				{piece.body.map((paragraph, index) => (
					<p
						mix={[
							raw({ margin: 0 }),
							index === 0
								? when(
										"&::first-letter",
										raw({
											fontFamily: "var(--curio-display)",
											fontWeight: 850,
											fontSize: "3.4em",
											float: "left",
											lineHeight: 0.8,
											marginInlineEnd: "0.12em",
											marginBlockStart: "0.08em",
											color: "var(--curio-writing)",
										}),
									)
								: raw({}),
						]}
					>
						{paragraph}
					</p>
				))}
			</div>
		);
	};
}
