/**
 * The analog objects rooms draw content as: paper documents, manuals, index cards, postcards,
 * ruled sheets, school folders, blueprints, books, media cases and archive boxes. Each one is
 * a plain link a reader can tab to, lifting on hover or focus only when motion is welcome,
 * so the metaphor decorates the content and never stands between a reader and it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { mf } from "@sdxc/microformats/ui";
import { visuallyHidden } from "@sdxc/u/a11y";
import { bg, border, fg } from "@sdxc/u/color";
import { rounded, transition } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { absolute, gap, grid, hstack, inset, relative, vstack } from "@sdxc/u/layout";
import { overflow } from "@sdxc/u/overflow";
import { motionSafe } from "@sdxc/u/responsive";
import { aspect, is, m, minBs, p, pbs, pi } from "@sdxc/u/size";
import { focusWithin, hover, when } from "@sdxc/u/state";
import { rotate, translateY } from "@sdxc/u/transform";
import {
	font,
	leading,
	lineClamp,
	text,
	textDecoration,
	textTransform,
	tracking,
	weight,
} from "@sdxc/u/typography";

import { coverHref } from "~/app/services/covers";

/** Props every object shares: where it leads, and whether that is off the site. */
interface ObjectLink {
	href: string;
	/** A link off the site, which opens where a bookmark points. */
	external?: boolean;
}

/**
 * The instant a dated object was published, for a listing whose objects are `h-entry` posts;
 * the object then prints its date as the entry's `dt-published`.
 */
interface ObjectEntry {
	datetime?: string;
}

/** An object's printed date, marked up as the entry's publish time when it has an instant. */
function ObjectDate(handle: Handle<{ datetime?: string; children: RemixNode }>) {
	return () => {
		let { children, datetime } = handle.props;
		if (datetime === undefined) return <>{children}</>;
		return (
			<time datetime={datetime} mix={[mf("dt-published")]}>
				{children}
			</time>
		);
	};
}

/**
 * A small-caps label over a hairline, heading a shelf of objects in a room; the room's own
 * muted ink keeps it quiet beside the objects it names.
 */
export function ShelfLabel(handle: Handle<{ id?: string; children: RemixNode }>) {
	return () => (
		<h2
			id={handle.props.id}
			mix={[
				m(0),
				pbs(2),
				font("sans"),
				text("xs"),
				weight("semibold"),
				textTransform("uppercase"),
				tracking("widest"),
				fg("neutral.muted"),
				border({ width: "1px 0 0", color: "neutral" }),
			]}
		>
			{handle.props.children}
		</h2>
	);
}

/**
 * An article as a sheet of ivory paper: title set like a letterhead, the excerpt as its first
 * lines, the date in the corner. It lifts off the desk on hover or focus.
 */
export function PaperDocument(
	handle: Handle<
		ObjectLink & ObjectEntry & { title: string; summary: string; date: string; label: string }
	>,
) {
	return () => {
		let { date, datetime, external, href, label, summary, title } = handle.props;
		return (
			<a
				href={href}
				rel={external ? "noopener" : undefined}
				mix={[
					mf("u-url"),
					relative(),
					vstack({ gap: 3 }),
					p(5),
					minBs("12rem"),
					textDecoration("none"),
					bg("var(--room-paper)"),
					fg("var(--room-ink)"),
					rounded("sm"),
					raw({
						boxShadow: "var(--room-shadow)",
					}),
					transition("transform, box-shadow", { duration: 200 }),
					motionSafe(hover([translateY(-1), raw({ boxShadow: "var(--room-shadow-lifted)" })])),
					motionSafe(focusWithin(translateY(-1))),
				]}
			>
				<span
					mix={[
						font("sans"),
						text("xs"),
						textTransform("uppercase"),
						tracking("widest"),
						fg("var(--room-ink-muted)"),
						raw({
							marginInline: "-1.25rem",
							paddingInline: "1.25rem",
							paddingBottom: "0.75rem",
							borderBottom: "1px solid var(--room-paper-shade)",
						}),
					]}
				>
					{label} · <ObjectDate datetime={datetime}>{date}</ObjectDate>
				</span>
				<strong
					mix={[mf("p-name"), font("serif"), text("xl"), leading("tight"), weight("semibold")]}
				>
					{title}
				</strong>
				{summary && (
					<span
						mix={[
							mf("p-summary"),
							font("serif"),
							text("sm"),
							lineClamp(4),
							fg("var(--room-ink-muted)"),
						]}
					>
						{summary}
					</span>
				)}
			</a>
		);
	};
}

/**
 * A tutorial as an instruction manual: a cover band carrying "Manual No." and its number, the
 * title below, the way a drawer of manuals reads at a glance.
 */
export function Manual(
	handle: Handle<
		ObjectLink & ObjectEntry & { title: string; summary: string; number: number; date?: string }
	>,
) {
	return () => {
		let { date, datetime, href, number, summary, title } = handle.props;
		return (
			<a
				href={href}
				mix={[
					mf("u-url"),
					grid(),
					textDecoration("none"),
					bg("var(--room-paper)"),
					fg("var(--room-ink)"),
					rounded("sm"),
					overflow("hidden"),
					raw({ boxShadow: "var(--room-shadow)", gridTemplateRows: "auto 1fr" }),
					transition("transform, box-shadow", { duration: 200 }),
					motionSafe(hover([translateY(-1), raw({ boxShadow: "var(--room-shadow-lifted)" })])),
					motionSafe(focusWithin(translateY(-1))),
				]}
			>
				<span
					mix={[
						hstack({ justify: "between", align: "center" }),
						pi(4),
						p(2),
						bg("brand.solid"),
						fg("brand.on-solid"),
						font("sans"),
						text("xs"),
						textTransform("uppercase"),
						tracking("widest"),
						weight("semibold"),
					]}
				>
					<span>Instruction manual</span>
					<span>No. {String(number).padStart(3, "0")}</span>
				</span>
				<span mix={[vstack({ gap: 2 }), p(4)]}>
					<strong mix={[mf("p-name"), font("serif"), text("lg"), leading("tight")]}>{title}</strong>
					{summary && (
						<span
							mix={[
								mf("p-summary"),
								font("serif"),
								text("sm"),
								lineClamp(3),
								fg("var(--room-ink-muted)"),
							]}
						>
							{summary}
						</span>
					)}
					{date && (
						<span mix={[font("sans"), text("xs"), fg("var(--room-ink-muted)")]}>
							<ObjectDate datetime={datetime}>{date}</ObjectDate>
						</span>
					)}
				</span>
			</a>
		);
	};
}

/**
 * A glossary entry as an indexed reference card: a red rule under the term, blue lines under
 * the definition, as in a card catalogue.
 */
export function IndexCard(handle: Handle<ObjectLink & { term: string; definition: string }>) {
	return () => {
		let { definition, href, term } = handle.props;
		return (
			<a
				href={href}
				mix={[
					vstack({ gap: 2 }),
					p(4),
					minBs("9rem"),
					textDecoration("none"),
					bg("var(--room-paper)"),
					fg("var(--room-ink)"),
					rounded("sm"),
					raw({
						boxShadow: "var(--room-shadow)",
						backgroundImage:
							"linear-gradient(180deg, transparent 0 2.6rem, var(--room-margin) 2.6rem calc(2.6rem + 1px), transparent calc(2.6rem + 1px)), repeating-linear-gradient(180deg, transparent 0 1.35rem, var(--room-rule) 1.35rem calc(1.35rem + 1px))",
						backgroundPosition: "0 0, 0 2.7rem",
					}),
					transition("transform", { duration: 200 }),
					motionSafe(hover(translateY(-1))),
					motionSafe(focusWithin(translateY(-1))),
				]}
			>
				<strong mix={[font("serif"), text("lg")]}>{term}</strong>
				<span mix={[font("serif"), text("sm"), leading("relaxed"), lineClamp(3)]}>
					{definition}
				</span>
			</a>
		);
	};
}

/**
 * A note as a postcard: its own words in handwriting-sized serif on card stock, the date
 * where a postmark would sit, tilted a little until a reader picks it up.
 */
export function Postcard(
	handle: Handle<
		ObjectLink & ObjectEntry & { text: string; date: string; tilt?: number; stamp?: string }
	>,
) {
	return () => {
		let { date, datetime, href, stamp, text: words, tilt = 0 } = handle.props;
		return (
			<a
				href={href}
				mix={[
					mf("u-url"),
					relative(),
					grid(),
					gap(3),
					p(5),
					minBs("10rem"),
					textDecoration("none"),
					bg("var(--room-paper)"),
					fg("var(--room-ink)"),
					rounded("sm"),
					raw({ boxShadow: "var(--room-shadow)", gridTemplateColumns: "1fr auto" }),
					motionSafe(rotate(tilt)),
					transition("transform, box-shadow", { duration: 200 }),
					motionSafe(hover([rotate(0), translateY(-1)])),
					motionSafe(focusWithin([rotate(0), translateY(-1)])),
				]}
			>
				<span
					mix={[mf("p-summary"), font("serif"), text("base"), leading("relaxed"), lineClamp(6)]}
				>
					{words}
				</span>
				<span
					mix={[
						vstack({ gap: 1, align: "center" }),
						p(1),
						is("4.5rem"),
						font("hand"),
						text("xs"),
						fg("var(--room-ink-muted)"),
						border({ width: 1, color: "var(--room-ink-muted)", style: "dashed" }),
						raw({ alignSelf: "start", textAlign: "center" }),
					]}
				>
					<span aria-hidden="true" mix={[text("2xl")]}>
						{stamp ?? "✉️"}
					</span>
					<ObjectDate datetime={datetime}>{date}</ObjectDate>
				</span>
			</a>
		);
	};
}

/**
 * A TIL as a loose, hole-punched sheet of ruled paper with a red margin, the way a discovery
 * gets jotted down before it is filed.
 */
export function LooseSheet(
	handle: Handle<
		ObjectLink & ObjectEntry & { title: string; summary: string; date: string; tilt?: number }
	>,
) {
	return () => {
		let { date, datetime, href, summary, tilt = 0, title } = handle.props;
		return (
			<a
				href={href}
				mix={[
					mf("u-url"),
					relative(),
					vstack({ gap: 1 }),
					p(4),
					minBs("11rem"),
					textDecoration("none"),
					bg("var(--room-paper)"),
					fg("var(--room-ink)"),
					raw({
						paddingInlineStart: "3.25rem",
						boxShadow: "var(--room-shadow)",
						backgroundImage:
							"radial-gradient(circle at 1.1rem 1.5rem, oklch(0.2 0 0 / 0.55) 0.32rem, transparent 0.36rem), radial-gradient(circle at 1.1rem calc(100% - 1.5rem), oklch(0.2 0 0 / 0.55) 0.32rem, transparent 0.36rem), linear-gradient(90deg, transparent 0 2.6rem, var(--room-margin) 2.6rem calc(2.6rem + 1px), transparent calc(2.6rem + 1px)), repeating-linear-gradient(180deg, transparent 0 1.5rem, var(--room-rule) 1.5rem calc(1.5rem + 1px))",
						lineHeight: "1.5rem",
					}),
					motionSafe(rotate(tilt)),
					transition("transform", { duration: 200 }),
					motionSafe(hover([rotate(0), translateY(-1)])),
					motionSafe(focusWithin([rotate(0), translateY(-1)])),
				]}
			>
				<span mix={[font("hand"), text("sm"), fg("var(--room-red-ink)")]}>
					<ObjectDate datetime={datetime}>{date}</ObjectDate>
				</span>
				<strong mix={[mf("p-name"), font("serif"), text("lg")]}>{title}</strong>
				{summary && (
					<span mix={[mf("p-summary"), font("serif"), text("sm"), lineClamp(4)]}>{summary}</span>
				)}
			</a>
		);
	};
}

/**
 * A notebook as a colored school binder: a tab with its subject in handwriting, a label on
 * the cover, and how many sheets it holds. The color is the notebook's own.
 */
export function SchoolFolder(
	handle: Handle<ObjectLink & { title: string; subject?: string; color: string; count: number }>,
) {
	return () => {
		let { color, count, href, subject, title } = handle.props;
		return (
			<a
				href={href}
				mix={[
					relative(),
					grid(),
					textDecoration("none"),
					fg("var(--room-ink)"),
					raw({ gridTemplateRows: "auto 1fr", paddingTop: "0.25rem" }),
					transition("transform", { duration: 200 }),
					motionSafe(hover(translateY(-2))),
					motionSafe(focusWithin(translateY(-2))),
				]}
			>
				<span
					mix={[
						pi(3),
						p(1),
						font("hand"),
						text("sm"),
						raw({
							justifySelf: "start",
							marginInlineStart: "1.25rem",
							background: `var(--folder-${color})`,
							color: "white",
							borderRadius: "0.5rem 0.5rem 0 0",
						}),
					]}
				>
					{subject || title}
				</span>
				<span
					mix={[
						vstack({ gap: 3, justify: "end" }),
						p(4),
						minBs("10rem"),
						rounded("md"),
						raw({
							background: `linear-gradient(160deg, color-mix(in oklch, var(--folder-${color}), white 12%), var(--folder-${color}))`,
							boxShadow: "var(--room-shadow), inset 0 0 0 1px oklch(1 0 0 / 0.15)",
						}),
					]}
				>
					<span
						mix={[
							vstack({ gap: 1 }),
							p(3),
							bg("var(--room-paper)"),
							rounded("sm"),
							raw({ boxShadow: "0 1px 2px oklch(0 0 0 / 0.25)" }),
						]}
					>
						<strong mix={[font("serif"), text("lg"), leading("tight")]}>{title}</strong>
						<span mix={[font("hand"), text("sm"), fg("var(--room-ink-muted)")]}>
							{count === 1 ? "1 sheet" : `${String(count)} sheets`}
						</span>
					</span>
				</span>
			</a>
		);
	};
}

/**
 * A project as a blueprint sheet: white linework on blueprint blue, a title block in the
 * corner with its kind, status and revision count, the way a drawing is filed.
 */
export function BlueprintSheet(
	handle: Handle<
		ObjectLink & {
			title: string;
			description: string;
			kind: string;
			status: string;
			revisions: number;
		}
	>,
) {
	return () => {
		let { description, href, kind, revisions, status, title } = handle.props;
		return (
			<a
				href={href}
				class="dark"
				mix={[
					relative(),
					grid(),
					gap(4),
					p(5),
					textDecoration("none"),
					fg("neutral.emphasis"),
					rounded("sm"),
					border({ width: 1, color: "neutral" }),
					raw({
						background:
							"linear-gradient(oklch(1 0 0 / 0.08) 1px, transparent 1px) 0 0 / 16px 16px, linear-gradient(90deg, oklch(1 0 0 / 0.08) 1px, transparent 1px) 0 0 / 16px 16px, oklch(0.3 0.08 255)",
						boxShadow:
							"var(--room-shadow), inset 0 0 0 6px oklch(0.3 0.08 255), inset 0 0 0 7px oklch(1 0 0 / 0.35)",
					}),
					transition("box-shadow, transform", { duration: 200 }),
					motionSafe(hover(translateY(-1))),
					motionSafe(focusWithin(translateY(-1))),
					hover(
						raw({
							boxShadow:
								"var(--room-shadow-lifted), inset 0 0 0 6px oklch(0.3 0.08 255), inset 0 0 0 7px oklch(1 0 0 / 0.75)",
						}),
					),
				]}
			>
				<span mix={[vstack({ gap: 2 })]}>
					<strong mix={[font("mono"), text("xl"), tracking("tight")]}>{title}</strong>
					<span mix={[font("serif"), text("sm"), lineClamp(4), fg("neutral.muted")]}>
						{description}
					</span>
				</span>
				<span
					mix={[
						grid(),
						font("mono"),
						text("xs"),
						textTransform("uppercase"),
						border({ width: 1, color: "neutral" }),
						raw({ gridTemplateColumns: "repeat(3, minmax(0, 1fr))", justifySelf: "end" }),
					]}
				>
					<TitleBlockCell label="Kind" value={kind} />
					<TitleBlockCell label="Status" value={status} />
					<TitleBlockCell label="Rev." value={String(revisions)} />
				</span>
			</a>
		);
	};
}

/** One box of a blueprint's title block: a caption over its value, ruled from its neighbours. */
function TitleBlockCell(handle: Handle<{ label: string; value: string }>) {
	return () => (
		<span
			mix={[vstack({ gap: 0.5 }), pi(2), p(1), border({ width: "0 0 0 1px", color: "neutral" })]}
		>
			<span mix={[fg("neutral.muted"), raw({ fontSize: "0.625rem" })]}>{handle.props.label}</span>
			<span>{handle.props.value}</span>
		</span>
	);
}

/**
 * The title printed on a cover while its artwork loads, or for good when there is none; the
 * artwork paints over it once it arrives, so a slow image host never leaves a blank cover.
 */
export function CoverFallback(handle: Handle<{ title: string; byline?: string }>) {
	return () => (
		<span
			aria-hidden="true"
			mix={[
				absolute(),
				inset(0),
				vstack({ gap: 2, align: "center", justify: "center" }),
				p(3),
				font("serif"),
				raw({ textAlign: "center", color: "var(--room-silver)" }),
			]}
		>
			<span mix={[text("base"), weight("semibold"), leading("tight"), lineClamp(5)]}>
				{handle.props.title}
			</span>
			{handle.props.byline && (
				<span mix={[font("sans"), text("xs"), tracking("wide")]}>{handle.props.byline}</span>
			)}
		</span>
	);
}

/**
 * A story as a book standing face-out on the shelf: its cover when it has one, else a leather
 * binding with the title embossed in silver; it slides forward on hover or focus.
 */
export function BookFace(
	handle: Handle<ObjectLink & { title: string; cover?: string; caption: string; byline?: string }>,
) {
	return () => {
		let { byline, caption, cover, href, title } = handle.props;
		return (
			<a
				href={href}
				title={`${title} · ${caption}`}
				mix={[
					vstack({ gap: 2 }),
					textDecoration("none"),
					fg("neutral.emphasis"),
					transition("transform", { duration: 220 }),
					motionSafe(hover(translateY(-2))),
					motionSafe(focusWithin(translateY(-2))),
				]}
			>
				<span
					mix={[
						relative(),
						aspect("portrait"),
						overflow("hidden"),
						raw({
							borderRadius: "0.15rem 0.4rem 0.4rem 0.15rem",
							boxShadow:
								"var(--room-shadow), inset 6px 0 0 oklch(0 0 0 / 0.35), inset 7px 0 0 oklch(1 0 0 / 0.08)",
							background:
								"linear-gradient(135deg, oklch(0.32 0.06 162), oklch(0.2 0.04 162)), oklch(0.2 0.04 162)",
						}),
					]}
				>
					<CoverFallback title={title} byline={byline} />
					{cover && (
						<img
							src={coverHref(cover)}
							alt=""
							loading="lazy"
							decoding="async"
							mix={[absolute(), inset(0), is("full"), raw({ height: "100%", objectFit: "cover" })]}
						/>
					)}
				</span>
				<span mix={[visuallyHidden()]}>
					{title}, {caption}
				</span>
			</a>
		);
	};
}

/**
 * Something watched as a DVD case on a shelf: cover art behind a plastic sheen, its progress
 * printed on the spine label, sliding forward on hover or focus. It links out to where the
 * entry lives, since the house keeps no catalogue of its own.
 */
export function MediaCase(
	handle: Handle<ObjectLink & { title: string; cover?: string; caption: string; tint?: string }>,
) {
	return () => {
		let { caption, cover, external, href, tint, title } = handle.props;
		return (
			<a
				href={href}
				rel={external ? "noopener" : undefined}
				title={`${title} · ${caption}`}
				mix={[
					vstack({ gap: 2 }),
					textDecoration("none"),
					fg("neutral.emphasis"),
					transition("transform", { duration: 220 }),
					motionSafe(hover(translateY(-2))),
					motionSafe(focusWithin(translateY(-2))),
				]}
			>
				<span
					mix={[
						relative(),
						overflow("hidden"),
						raw({
							aspectRatio: "135 / 190",
							borderRadius: "0.35rem",
							background: tint
								? `color-mix(in oklch, ${tint}, oklch(0.15 0 0) 60%)`
								: "oklch(0.25 0.02 170)",
							boxShadow:
								"var(--room-shadow), inset 0 0 0 3px oklch(0.12 0 0 / 0.9), inset 0 0 0 4px oklch(1 0 0 / 0.12)",
						}),
					]}
				>
					<CoverFallback title={title} />
					{cover && (
						<img
							src={coverHref(cover)}
							alt=""
							loading="lazy"
							decoding="async"
							mix={[absolute(), inset(0), is("full"), raw({ height: "100%", objectFit: "cover" })]}
						/>
					)}
					<span
						aria-hidden="true"
						mix={[
							absolute(),
							inset(0),
							raw({
								background:
									"linear-gradient(115deg, oklch(1 0 0 / 0.18), transparent 35%, transparent 70%, oklch(1 0 0 / 0.08))",
							}),
						]}
					/>
				</span>
				<span mix={[visuallyHidden()]}>
					{title}, {caption}
				</span>
			</a>
		);
	};
}

/**
 * An album or playlist as a CD in its jewel case: the artwork under clear plastic with the
 * hinge on the left, the disc sliding partly out on hover or focus. Without an `href`, as for
 * a playlist with no public page, it is an anchor without a destination, which nobody tabs to.
 */
export function JewelCase(
	handle: Handle<{
		href?: string;
		external?: boolean;
		title: string;
		artwork?: string;
		caption: string;
	}>,
) {
	return () => {
		let { artwork, caption, external, href, title } = handle.props;
		return (
			<a
				href={href}
				rel={external ? "noopener" : undefined}
				mix={[vstack({ gap: 2 }), textDecoration("none"), fg("neutral.emphasis"), discSlides()]}
			>
				<span mix={[relative(), aspect("square")]}>
					<span
						aria-hidden="true"
						data-disc=""
						mix={[
							absolute(),
							raw({
								inset: "6%",
								borderRadius: "50%",
								background:
									"radial-gradient(circle, oklch(0.2 0 0) 0 7%, oklch(0.85 0.01 250) 7.5% 14%, transparent 14.5%), conic-gradient(from 30deg, oklch(0.9 0.02 250), oklch(0.78 0.05 200), oklch(0.92 0.03 330), oklch(0.8 0.04 120), oklch(0.9 0.02 250))",
								transition: "transform 260ms ease",
							}),
						]}
					/>
					<span
						mix={[
							absolute(),
							inset(0),
							overflow("hidden"),
							raw({
								borderRadius: "0.2rem",
								background: "oklch(0.22 0.01 250)",
								boxShadow:
									"var(--room-shadow), inset 0.6rem 0 0 oklch(0.1 0 0 / 0.85), inset 0 0 0 1px oklch(1 0 0 / 0.2)",
							}),
						]}
					>
						{artwork && (
							<img
								src={artwork}
								alt=""
								loading="lazy"
								mix={[
									absolute(),
									is("full"),
									raw({
										inset: "0 0 0 0.6rem",
										width: "calc(100% - 0.6rem)",
										height: "100%",
										objectFit: "cover",
									}),
								]}
							/>
						)}
						<span
							aria-hidden="true"
							mix={[
								absolute(),
								inset(0),
								raw({
									background:
										"linear-gradient(120deg, oklch(1 0 0 / 0.22), transparent 30%, transparent 75%, oklch(1 0 0 / 0.1))",
								}),
							]}
						/>
					</span>
				</span>
				<span mix={[visuallyHidden()]}>
					{title}, {caption}
				</span>
			</a>
		);
	};
}

/** Slides a jewel case's disc out to the right when the case is hovered or focused. */
function discSlides() {
	return motionSafe(
		when("&:is(:hover, :focus-visible) [data-disc]", raw({ transform: "translateX(28%)" })),
	);
}

/**
 * An archived thing as a cardboard archive box with a handwritten label, the way the attic
 * keeps what is no longer in use.
 */
export function ArchiveBox(handle: Handle<ObjectLink & { label: string; caption: string }>) {
	return () => {
		let { caption, href, label } = handle.props;
		return (
			<a
				href={href}
				mix={[
					vstack({ gap: 3, align: "center", justify: "center" }),
					p(5),
					minBs("9rem"),
					textDecoration("none"),
					rounded("sm"),
					raw({
						color: "oklch(0.25 0.03 60)",
						background:
							"linear-gradient(180deg, oklch(0.62 0.07 70) 0 18%, oklch(0.55 0.07 65) 18% 20%, oklch(0.66 0.07 72) 20%)",
						boxShadow: "var(--room-shadow)",
					}),
					transition("transform", { duration: 200 }),
					motionSafe(hover(translateY(-1))),
					motionSafe(focusWithin(translateY(-1))),
				]}
			>
				<span
					mix={[
						pi(3),
						p(2),
						font("hand"),
						text("lg"),
						bg("var(--room-paper)"),
						raw({ color: "var(--room-ink)", transform: "rotate(-1.5deg)" }),
					]}
				>
					{label}
				</span>
				<span mix={[font("sans"), text("xs")]}>{caption}</span>
			</a>
		);
	};
}
