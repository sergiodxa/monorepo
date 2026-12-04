/**
 * The AniList titles as the rooms display them: manga face-out on a comic-shop wall rack, row
 * after row of covers leaning back on painted ledges, and anime as one-sheets in backlit
 * poster cases. Each cover opens the room's title dialog, which loads its details on demand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { visuallyHidden } from "@sdxc/u/a11y";
import { outline } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { absolute, inset, relative } from "@sdxc/u/layout";
import { overflow } from "@sdxc/u/overflow";
import { motionSafe } from "@sdxc/u/responsive";
import { m, p } from "@sdxc/u/size";
import { focusVisible, hover } from "@sdxc/u/state";

import type { AniList } from "~/app/services/integrations";

import { coverHref } from "~/app/services/covers";
import { CoverFallback } from "~/resources/components/house/objects";
import { progressNote, titleSrc } from "~/resources/components/house/title-details";

/** The color a title without a cover accent is printed in. */
const UNTINTED = "oklch(0.32 0.06 162)";

/** Props shared by a rack cover and a poster: what it shows and the dialog it opens. */
interface TitleObjectProps {
	title: string;
	/** The catalogue cover URL, or `null` to show the title alone. */
	cover: string | null;
	/** The cover's accent color, or `null` for the house's green. */
	tint: string | null;
	/** Where the cover leads before the dialog's island loads, or with a modified click. */
	href: string;
	/** What a screen reader hears after the title, such as where the author is in it. */
	note: string;
	/** The room's title dialog and the title's fragment URL; absent, the cover only links out. */
	opens?: { dialog: string; src: string };
}

/**
 * The cover art itself, marked as the shape the title dialog's cover grows out of. The title
 * shows in print until the image arrives, and stays when there is none.
 */
function CoverArt(handle: Handle<{ title: string; cover: string | null }>) {
	return () => (
		<span
			data-cover=""
			mix={[relative(), overflow("hidden"), raw({ display: "block", aspectRatio: "2 / 3" })]}
		>
			<CoverFallback title={handle.props.title} />
			{handle.props.cover && (
				<img
					src={coverHref(handle.props.cover)}
					alt=""
					loading="lazy"
					decoding="async"
					mix={[absolute(), inset(0), raw({ width: "100%", height: "100%", objectFit: "cover" })]}
				/>
			)}
		</span>
	);
}

/**
 * One manga leaning back in the rack, the bottom of its cover tucked behind the ledge in front
 * of it; pointing at it lifts it upright off the ledge.
 */
export function RackCover(handle: Handle<TitleObjectProps>) {
	return () => {
		let { cover, href, note, opens, tint, title } = handle.props;
		return (
			<a
				href={href}
				rel="noopener"
				title={title}
				aria-haspopup={opens ? "dialog" : undefined}
				data-title-dialog={opens?.dialog}
				data-title-src={opens?.src}
				data-title-cover={opens && cover ? coverHref(cover) : undefined}
				style={{
					background: `linear-gradient(160deg, color-mix(in oklch, ${tint ?? UNTINTED}, black 25%), color-mix(in oklch, ${tint ?? UNTINTED}, black 60%))`,
				}}
				mix={[
					raw({
						display: "block",
						borderRadius: "0.1rem",
						transformOrigin: "50% 100%",
						transform: "perspective(40rem) rotateX(9deg)",
						boxShadow: "0 -1px 0 oklch(1 0 0 / 0.15) inset, 0 6px 10px -6px oklch(0 0 0 / 0.55)",
						transition: "transform 220ms ease",
					}),
					motionSafe(
						hover(raw({ transform: "perspective(40rem) rotateX(0deg) translateY(-0.5rem)" })),
					),
					motionSafe(
						focusVisible(
							raw({ transform: "perspective(40rem) rotateX(0deg) translateY(-0.5rem)" }),
						),
					),
					focusVisible(outline({ color: "brand.ring", offset: 2 })),
				]}
			>
				<CoverArt title={title} cover={cover} />
				<span mix={[visuallyHidden()]}>{`, ${note}`}</span>
			</a>
		);
	};
}

/**
 * The comic-shop wall: as many covers to a row as fit, each row standing on a painted ledge
 * that hides the bottom of its covers, the rows close enough that the wall reads as one rack.
 */
export function ComicRack(handle: Handle<{ dialog: string; entries: AniList.Entry[] }>) {
	return () => (
		<ul
			mix={[
				m(0),
				p(0),
				raw({
					listStyle: "none",
					display: "grid",
					gridTemplateColumns: "repeat(auto-fill, minmax(min(6.25rem, 30%), 1fr))",
					columnGap: "0.45rem",
					rowGap: "0.35rem",
					paddingInline: "0.6rem",
				}),
			]}
		>
			{handle.props.entries.map((entry) => (
				<li
					key={entry.id}
					mix={[
						relative(),
						raw({
							paddingBlockStart: "0.4rem",
							paddingBlockEnd: "0.55rem",
							"&::after": {
								content: '""',
								position: "absolute",
								insetInline: "-0.45rem",
								bottom: 0,
								height: "1.35rem",
								background:
									"linear-gradient(180deg, var(--room-walnut-light), var(--room-walnut) 30%, color-mix(in oklch, var(--room-walnut), black 30%))",
								boxShadow: "inset 0 1px 0 oklch(1 0 0 / 0.18), 0 8px 10px -8px oklch(0 0 0 / 0.6)",
								pointerEvents: "none",
								zIndex: 1,
							},
						}),
					]}
				>
					<RackCover
						title={entry.title}
						cover={entry.cover?.url ?? null}
						tint={entry.cover?.color ?? null}
						href={entry.siteUrl}
						note={progressNote(entry)}
						opens={{ dialog: handle.props.dialog, src: titleSrc(entry) }}
					/>
				</li>
			))}
		</ul>
	);
}

/**
 * A one-sheet in a backlit poster case, as a cinema lobby hangs them: a dark metal frame, a
 * gilt mat line, glass catching the light, and a glow in the poster's own color around it.
 */
export function Poster(handle: Handle<TitleObjectProps>) {
	return () => {
		let { cover, href, note, opens, tint, title } = handle.props;
		return (
			<a
				href={href}
				rel="noopener"
				title={title}
				aria-haspopup={opens ? "dialog" : undefined}
				data-title-dialog={opens?.dialog}
				data-title-src={opens?.src}
				data-title-cover={opens && cover ? coverHref(cover) : undefined}
				style={{ "--poster-tint": tint ?? UNTINTED }}
				mix={[
					raw({
						display: "block",
						padding: "0.45rem",
						borderRadius: "0.25rem",
						background:
							"linear-gradient(150deg, oklch(0.36 0.01 80), oklch(0.15 0 0) 35%, oklch(0.12 0 0) 70%, oklch(0.28 0.01 80))",
						boxShadow:
							"var(--room-shadow), inset 0 0 0 1px oklch(1 0 0 / 0.1), 0 0 26px -6px color-mix(in oklch, var(--poster-tint), transparent 35%)",
						transition: "transform 220ms ease, box-shadow 220ms ease",
					}),
					motionSafe(hover(raw({ transform: "translateY(-0.3rem)" }))),
					motionSafe(focusVisible(raw({ transform: "translateY(-0.3rem)" }))),
					hover(
						raw({
							boxShadow:
								"var(--room-shadow), inset 0 0 0 1px oklch(1 0 0 / 0.14), 0 0 36px -4px color-mix(in oklch, var(--poster-tint), transparent 15%)",
						}),
					),
					focusVisible(outline({ color: "brand.ring", offset: 2 })),
				]}
			>
				<span
					mix={[
						relative(),
						raw({
							display: "block",
							background: `linear-gradient(135deg, color-mix(in oklch, var(--poster-tint), black 30%), color-mix(in oklch, var(--poster-tint), black 65%))`,
							"&::after": {
								content: '""',
								position: "absolute",
								inset: 0,
								boxShadow:
									"inset 0 0 0 1px oklch(0.8 0.1 85 / 0.55), inset 0 0 18px oklch(0 0 0 / 0.35)",
								background:
									"linear-gradient(118deg, transparent 34%, oklch(1 0 0 / 0.13) 44%, transparent 54%)",
								pointerEvents: "none",
							},
						}),
					]}
				>
					<CoverArt title={title} cover={cover} />
				</span>
				<span mix={[visuallyHidden()]}>{`, ${note}`}</span>
			</a>
		);
	};
}

/**
 * Posters hung side by side, as many to a row as fit at least `min` wide; `min` sets how
 * grand a wall is, larger for what is showing now than for the archive.
 */
export function PosterWall(
	handle: Handle<{ dialog: string; entries: AniList.Entry[]; min: string }>,
) {
	return () => (
		<ul
			mix={[
				m(0),
				p(0),
				raw({
					listStyle: "none",
					display: "grid",
					gridTemplateColumns: `repeat(auto-fill, minmax(min(${handle.props.min}, 40%), 1fr))`,
					gap: "1.25rem",
				}),
			]}
		>
			{handle.props.entries.map((entry) => (
				<li key={entry.id}>
					<Poster
						title={entry.title}
						cover={entry.cover?.url ?? null}
						tint={entry.cover?.color ?? null}
						href={entry.siteUrl}
						note={progressNote(entry)}
						opens={{ dialog: handle.props.dialog, src: titleSrc(entry) }}
					/>
				</li>
			))}
		</ul>
	);
}
