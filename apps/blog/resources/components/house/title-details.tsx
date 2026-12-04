/**
 * One AniList title as the room's title dialog shows it once taken off the shelf: the cover,
 * where the author is in it, AniList's synopsis, format, genres and a link to AniList. It is
 * the whole body of the title fragment, loaded into the dialog's frame on demand.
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
import { CoverFallback } from "~/resources/components/house/objects";
import routes from "~/routes/web";

/** The heading id the title dialog is labelled by, whichever title its frame holds. */
export const TITLE_HEADING_ID = "anilist-title-heading";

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

/** The URL of a title's details fragment, which the room's title dialog loads. */
export function titleSrc(entry: Pick<AniList.Entry, "type" | "id">): string {
	return routes.anilistFrame.href({ medium: entry.type, id: String(entry.id) });
}

/** The title fragment's whole body, as the frame route renders it. */
export function TitleFrameView() {
	return ({ model }: { model: { entry: AniList.Entry } }) => <TitleDetails entry={model.entry} />;
}

/**
 * The title's details. The heading takes focus when the dialog opens, so no control lights up
 * under a click and a screen reader starts at the title; the cover is where the View
 * Transition from the spine lands.
 */
export function TitleDetails(handle: Handle<{ entry: AniList.Entry }>) {
	return () => {
		let { entry } = handle.props;
		let tint = entry.cover?.color ?? "oklch(0.32 0.06 162)";
		let facts = [entry.format, entry.year ? String(entry.year) : null].filter(
			(fact): fact is string => fact !== null,
		);
		return (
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
							boxShadow:
								"0 18px 40px -16px oklch(0 0 0 / 0.6), inset 6px 0 0 oklch(0 0 0 / 0.3), inset 7px 0 0 oklch(1 0 0 / 0.08)",
						}),
					]}
					style={{
						background: `linear-gradient(135deg, color-mix(in oklch, ${tint}, black 30%), color-mix(in oklch, ${tint}, black 60%))`,
					}}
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
						<Dialog.Title
							id={TITLE_HEADING_ID}
							tabIndex={-1}
							autofocus
							mix={[raw({ outline: "none" })]}
						>
							{entry.title}
						</Dialog.Title>
						<Dialog.Description>{progressNote(entry)}</Dialog.Description>
					</Dialog.Header>
					{entry.description && (
						<div mix={[vstack({ gap: 3 }), font("serif"), text("base"), raw({ lineHeight: 1.6 })]}>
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
		);
	};
}
