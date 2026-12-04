/**
 * The Foyer's doors: one glimpse into every open room, each drawn in that room's own object
 * and showing its newest real content — a document on the Study's desk, a blueprint, a
 * folder, a book, a case, a disc, a postcard. Rooms with nothing in them have no door.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { bg, fg } from "@sdxc/u/color";
import { rounded, transition } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { gap, grid, hstack, vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { m, p } from "@sdxc/u/size";
import { focusWithin, hover } from "@sdxc/u/state";
import { font, text, textDecoration, textTransform, tracking, weight } from "@sdxc/u/typography";

import type { House } from "~/app/services/house";
import type { Shelves } from "~/app/services/shelves";
import type { RoomSlug } from "~/config/rooms";

import { ROOMS } from "~/config/rooms";
import {
	BlueprintSheet,
	BookFace,
	JewelCase,
	MediaCase,
	PaperDocument,
	SchoolFolder,
} from "~/resources/components/house/objects";
import { PostObject, shortDate } from "~/resources/views/house/room";

/** Type contracts of the Foyer's doors. */
export namespace FoyerDoors {
	/** What the doors read: the house, its outside shelves, and which rooms are open. */
	export interface Props {
		house: House.Contents;
		shelves: Shelves;
		open: ReadonlyArray<RoomSlug>;
	}
}

/**
 * Every open room's door in a heterogeneous grid: wide doors for rooms whose glimpse is a row
 * of objects, narrow ones for a single object, so the Foyer reads as a curated wall rather
 * than a grid of identical cards.
 */
export function FoyerDoors(handle: Handle<FoyerDoors.Props>) {
	return () => {
		let { house, open, shelves } = handle.props;
		let posts = (room: RoomSlug) => house.posts.filter((post) => post.rooms.includes(room));
		let shelved = (room: RoomSlug) =>
			house.collections.filter((collection) => collection.room === room);
		let isOpen = (room: RoomSlug) => open.includes(room);

		let study = posts("study").filter((post) => post.kind === "article");
		let project = shelved("workshop").find((collection) => collection.type === "project");
		let release = posts("workshop").find((post) => post.kind === "release");
		let folders = shelved("schoolroom");
		let sheet = posts("schoolroom")[0];
		let story = shelved("library").find((collection) => collection.type === "story");
		let reading = shelves.anilist?.reading[0];
		let watching = shelves.anilist?.watching.slice(0, 3) ?? [];
		let playlist = shelves.appleMusic?.playlists[0];
		let played = shelves.appleMusic?.recentlyPlayed.slice(0, 2) ?? [];
		let living = posts("living-room").slice(0, 2);
		let game = posts("game-room").slice(0, 2);
		let attic = posts("attic").slice(0, 2);

		return (
			<section aria-labelledby="rooms-heading" id="rooms" mix={[vstack({ gap: 6 })]}>
				<h2
					id="rooms-heading"
					mix={[
						m(0),
						font("sans"),
						text("xs"),
						weight("semibold"),
						textTransform("uppercase"),
						tracking("widest"),
						fg("neutral.muted"),
					]}
				>
					Off the hallway
				</h2>
				<div
					mix={[
						grid(),
						gap(6),
						raw({ gridTemplateColumns: "minmax(0, 1fr)" }),
						media(
							"(min-width: 56rem)",
							raw({ gridTemplateColumns: "repeat(12, minmax(0, 1fr))", alignItems: "start" }),
						),
					]}
				>
					{isOpen("study") && study.length > 0 && (
						<Door room="study" span={7}>
							<div
								mix={[
									grid(),
									gap(4),
									raw({ gridTemplateColumns: "repeat(auto-fit, minmax(14rem, 1fr))" }),
								]}
							>
								{study.slice(0, 2).map((post) => (
									<PaperDocument
										key={post.id}
										href={post.href}
										title={post.title}
										summary={post.summary}
										date={shortDate(post.timestamp)}
										label="Article"
									/>
								))}
							</div>
						</Door>
					)}
					{isOpen("workshop") && (project || release) && (
						<Door room="workshop" span={5}>
							{project && project.type === "project" ? (
								<BlueprintSheet
									href={project.href}
									title={project.topic.title}
									description={project.topic.description}
									kind={project.topic.meta.kind}
									status={project.topic.meta.status}
									revisions={project.count}
								/>
							) : (
								release && <PostObject post={release} />
							)}
						</Door>
					)}
					{isOpen("schoolroom") && (folders.length > 0 || sheet) && (
						<Door room="schoolroom" span={4}>
							{folders.length > 0 ? (
								<div
									mix={[grid(), gap(3), raw({ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" })]}
								>
									{folders
										.slice(0, 2)
										.map((collection) =>
											collection.type === "notebook" ? (
												<SchoolFolder
													key={collection.topic.id}
													href={collection.href}
													title={collection.topic.title}
													subject={collection.topic.meta.subject}
													color={collection.topic.meta.color}
													count={collection.count}
												/>
											) : null,
										)}
								</div>
							) : (
								sheet && <PostObject post={sheet} index={1} />
							)}
						</Door>
					)}
					{isOpen("library") && (story || reading) && (
						<Door room="library" span={4}>
							<div mix={[raw({ maxWidth: "11rem" })]}>
								{story && story.type === "story" ? (
									<BookFace
										href={story.href}
										title={story.topic.title}
										cover={story.topic.meta.cover}
										byline={story.topic.meta.fandom}
										caption={`${String(story.count)} chapters · ${story.topic.meta.status}`}
									/>
								) : (
									reading && (
										<BookFace
											href={reading.siteUrl}
											title={reading.title}
											cover={reading.cover?.url}
											caption={`Reading, chapter ${String(reading.progress)}`}
										/>
									)
								)}
							</div>
						</Door>
					)}
					{isOpen("screening-room") && watching.length > 0 && (
						<Door room="screening-room" span={4}>
							<div
								mix={[grid(), gap(3), raw({ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" })]}
							>
								{watching.map((entry) => (
									<MediaCase
										key={entry.id}
										href={entry.siteUrl}
										external
										title={entry.title}
										cover={entry.cover?.url}
										tint={entry.cover?.color ?? undefined}
										caption={`Episode ${String(entry.progress)}`}
									/>
								))}
							</div>
						</Door>
					)}
					{isOpen("music-room") && (playlist || played.length > 0) && (
						<Door room="music-room" span={4}>
							<div
								mix={[grid(), gap(3), raw({ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" })]}
							>
								{playlist ? (
									<JewelCase
										href={playlist.url ?? undefined}
										external
										title={playlist.name}
										artwork={playlist.artwork ?? undefined}
										caption="A playlist of mine"
									/>
								) : null}
								{played.slice(0, playlist ? 1 : 2).map((item) => (
									<JewelCase
										key={item.id}
										href={item.url ?? undefined}
										external
										title={item.name}
										artwork={item.artwork ?? undefined}
										caption="Recently played"
									/>
								))}
							</div>
						</Door>
					)}
					{isOpen("living-room") && living.length > 0 && (
						<Door room="living-room" span={8}>
							<div
								mix={[
									grid(),
									gap(4),
									raw({ gridTemplateColumns: "repeat(auto-fit, minmax(15rem, 1fr))" }),
								]}
							>
								{living.map((post, index) => (
									<PostObject key={post.id} post={post} index={index} />
								))}
							</div>
						</Door>
					)}
					{isOpen("game-room") && game.length > 0 && (
						<Door room="game-room" span={4}>
							{game.slice(0, 1).map((post) => (
								<PostObject key={post.id} post={post} />
							))}
						</Door>
					)}
					{isOpen("attic") && attic.length > 0 && (
						<Door room="attic" span={4}>
							{attic.slice(0, 1).map((post) => (
								<PostObject key={post.id} post={post} />
							))}
						</Door>
					)}
				</div>
			</section>
		);
	};
}

/**
 * One door off the hallway: the room's name and purpose as a sign that links into the room,
 * then the glimpse. The sign is the door's link, so the glimpse's own objects stay links to
 * their content rather than nesting inside another.
 */
function Door(handle: Handle<{ room: RoomSlug; span: number; children: RemixNode }>) {
	return () => {
		let { children, room, span } = handle.props;
		let definition = ROOMS[room];
		return (
			<article
				aria-labelledby={`door-${room}`}
				mix={[
					vstack({ gap: 4 }),
					p(5),
					rounded("lg"),
					bg("neutral.bg-tint-hover"),
					raw({ boxShadow: "inset 0 0 0 1px var(--room-edge), var(--room-shadow)" }),
					media("(min-width: 56rem)", raw({ gridColumn: `span ${String(span)}` })),
					transition("box-shadow", { duration: 200 }),
					focusWithin(
						raw({ boxShadow: "inset 0 0 0 1px var(--room-edge-hover), var(--room-shadow)" }),
					),
					hover(raw({ boxShadow: "inset 0 0 0 1px var(--room-edge-hover), var(--room-shadow)" })),
				]}
			>
				<a
					href={`/${room}`}
					id={`door-${room}`}
					mix={[vstack({ gap: 1 }), textDecoration("none"), fg("neutral.emphasis")]}
				>
					<span
						mix={[
							hstack({ gap: 2, align: "baseline" }),
							font("serif"),
							text("2xl"),
							weight("semibold"),
						]}
					>
						{definition.name}
						<span aria-hidden="true" mix={[fg("neutral.muted"), text("lg")]}>
							→
						</span>
					</span>
					<span mix={[font("serif"), text("sm"), fg("neutral.muted")]}>{definition.purpose}</span>
				</a>
				{children}
			</article>
		);
	};
}
