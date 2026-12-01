/**
 * A shelf of titles standing spine-out, manga as books and anime as video cases, each opening a
 * dialog with its cover and where the author is in it. A spine is as thick as the series is long;
 * a book's height is fixed per title and every case stands as tall as the next, as on a real shelf.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { absolute, hstack, inset, relative, vstack } from "@sdxc/u/layout";
import { overflow } from "@sdxc/u/overflow";
import { m, p } from "@sdxc/u/size";
import { font, text } from "@sdxc/u/typography";
import { Badge, Dialog, Link } from "@sdxc/ui";

import type { AniList } from "~/app/services/integrations";

import { coverHref } from "~/app/services/covers";
import { BookSpine } from "~/resources/components/house/book-spine";
import { CoverFallback } from "~/resources/components/house/objects";

/** The height of one shelf row in rem; the tallest spine leaves a finger's width above it. */
const ROW_REM = 13.5;

/** The plank under each row, in rem. */
const PLANK_REM = 0.7;

/** The thinnest and thickest a spine gets, in rem. */
const SPINE_WIDTH_REM = { min: 1.9, max: 3.4 };

/** The length at which a spine reaches its thickest: chapters for manga, episodes for anime. */
const THICKEST_AT = { manga: 300, anime: 100 } as const;

/** The height every video case stands at, in rem. */
const CASE_HEIGHT_REM = 12;

/**
 * A title's spine size in rem. Its width grows with its length on a log scale, so a long series
 * stands out without a short one becoming a sliver; an ongoing series with no known length is
 * as thick as what the author has reached. A book's height comes from the AniList id, so it
 * always stands at the same height; video cases are all one height.
 *
 * @param entry The title's list entry.
 */
export function spineSize(
	entry: Pick<AniList.Entry, "id" | "type" | "chapters" | "episodes" | "progress">,
): { width: number; height: number } {
	let known = entry.type === "anime" ? entry.episodes : entry.chapters;
	let length = Math.max(1, known ?? entry.progress);
	let share = Math.min(1, Math.log(length) / Math.log(THICKEST_AT[entry.type]));
	let hash = Math.imul(entry.id ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
	return {
		width:
			Math.round(
				(SPINE_WIDTH_REM.min + (SPINE_WIDTH_REM.max - SPINE_WIDTH_REM.min) * share) * 100,
			) / 100,
		height: entry.type === "anime" ? CASE_HEIGHT_REM : 10.5 + ((hash >>> 8) % 6) * 0.5,
	};
}

/**
 * What the dialog says about where the author is with a title: the chapter or episode reached,
 * that it was finished, or that it waits on the watchlist, with the author's score when there
 * is one.
 *
 * @param entry The title's list entry.
 */
export function progressNote(entry: AniList.Entry): string {
	let score = entry.score ? ` · ${String(entry.score)}/10` : "";
	let anime = entry.type === "anime";
	if (entry.status === "COMPLETED") return `${anime ? "Watched" : "Finished"}${score}`;
	if (entry.status === "PLANNING") return anime ? "On the watchlist" : "On the reading list";
	if (entry.progress === 0) return `Just started${score}`;
	let length = anime ? entry.episodes : entry.chapters;
	let of = length ? ` of ${String(length)}` : "";
	let verb = anime ? "Watching episode" : "Reading chapter";
	return `${verb} ${String(entry.progress)}${of}${score}`;
}

/**
 * The titles as spines on shelves, each row on its own plank, followed by one dialog per title.
 * `id` keeps the dialogs of two shelves on one page apart.
 */
export function Bookshelf(handle: Handle<{ id: string; entries: AniList.Entry[] }>) {
	return () => {
		let { entries, id } = handle.props;
		return (
			<div>
				<ul
					mix={[
						m(0),
						raw({
							listStyle: "none",
							display: "flex",
							flexWrap: "wrap",
							alignItems: "flex-end",
							columnGap: "3px",
							rowGap: `${String(PLANK_REM)}rem`,
							padding: `0 1rem ${String(PLANK_REM)}rem`,
							background: `repeating-linear-gradient(180deg, transparent 0 ${String(ROW_REM)}rem, var(--room-walnut-light) ${String(ROW_REM)}rem ${String(ROW_REM + 0.15)}rem, var(--room-walnut) ${String(ROW_REM + 0.15)}rem ${String(ROW_REM + PLANK_REM)}rem)`,
						}),
					]}
				>
					{entries.map((entry) => {
						let size = spineSize(entry);
						return (
							<li
								key={entry.id}
								mix={[
									raw({ display: "flex", alignItems: "flex-end", height: `${String(ROW_REM)}rem` }),
								]}
							>
								<BookSpine
									dialog={`${id}-${String(entry.id)}`}
									title={entry.title}
									binding={entry.type === "anime" ? "case" : "book"}
									color={entry.cover?.color ?? null}
									width={size.width}
									height={size.height}
								/>
							</li>
						);
					})}
				</ul>
				{entries.map((entry) => (
					<BookDialog key={entry.id} id={`${id}-${String(entry.id)}`} entry={entry} />
				))}
			</div>
		);
	};
}

/**
 * The title taken down from the shelf: its cover, where the author is in it, AniList's synopsis
 * and a link to AniList. Opening it focuses the title, so no control lights up under a click and
 * a screen reader starts at the title; the cover is where the View Transition lands.
 */
function BookDialog(handle: Handle<{ id: string; entry: AniList.Entry }>) {
	return () => {
		let { entry, id } = handle.props;
		let titleId = `${id}-title`;
		let facts = [entry.format, entry.year ? String(entry.year) : null].filter(
			(fact): fact is string => fact !== null,
		);
		return (
			<Dialog id={id} aria-labelledby={titleId} closedby="any" mix={[raw({ maxWidth: "40rem" })]}>
				<div mix={[hstack({ gap: 6, align: "start" }), raw({ flexWrap: "wrap" })]}>
					<div
						data-book=""
						mix={[
							relative(),
							overflow("hidden"),
							raw({
								flex: "0 0 11rem",
								aspectRatio: "2 / 3",
								borderRadius: "0.15rem 0.4rem 0.4rem 0.15rem",
								background: `linear-gradient(135deg, color-mix(in oklch, ${entry.cover?.color ?? "oklch(0.32 0.06 162)"}, black 30%), color-mix(in oklch, ${entry.cover?.color ?? "oklch(0.32 0.06 162)"}, black 60%))`,
								boxShadow:
									"0 18px 40px -16px oklch(0 0 0 / 0.6), inset 6px 0 0 oklch(0 0 0 / 0.3), inset 7px 0 0 oklch(1 0 0 / 0.08)",
							}),
						]}
					>
						<CoverFallback title={entry.title} />
						{entry.cover && (
							<img
								src={coverHref(entry.cover.url)}
								alt=""
								loading="lazy"
								decoding="async"
								mix={[
									absolute(),
									inset(0),
									raw({ width: "100%", height: "100%", objectFit: "cover" }),
								]}
							/>
						)}
					</div>
					<div mix={[vstack({ gap: 4 }), raw({ flex: "1 1 14rem", minWidth: 0 })]}>
						<Dialog.Header>
							<Dialog.Title id={titleId} tabIndex={-1} autofocus mix={[raw({ outline: "none" })]}>
								{entry.title}
							</Dialog.Title>
							<Dialog.Description>{progressNote(entry)}</Dialog.Description>
						</Dialog.Header>
						{entry.description && (
							<div
								mix={[vstack({ gap: 3 }), font("serif"), text("base"), raw({ lineHeight: 1.6 })]}
							>
								{entry.description.split("\n\n").map((paragraph, index) => (
									<p key={String(index)} mix={[m(0), raw({ whiteSpace: "pre-line" })]}>
										{paragraph}
									</p>
								))}
							</div>
						)}
						{facts.length > 0 && (
							<p mix={[m(0), font("sans"), text("sm"), fg("neutral.muted")]}>{facts.join(" · ")}</p>
						)}
						{entry.genres.length > 0 && (
							<ul
								mix={[m(0), p(0), hstack({ gap: 2 }), raw({ listStyle: "none", flexWrap: "wrap" })]}
							>
								{entry.genres.map((genre) => (
									<li key={genre}>
										<Badge variant="secondary">{genre}</Badge>
									</li>
								))}
							</ul>
						)}
						<Link
							href={entry.siteUrl}
							rel="noopener"
							mix={[font("sans"), text("sm"), raw({ alignSelf: "flex-start" })]}
						>
							Open on AniList ↗
						</Link>
					</div>
				</div>
				<Dialog.Close commandfor={id} aria-label="Put it back on the shelf" />
			</Dialog>
		);
	};
}
