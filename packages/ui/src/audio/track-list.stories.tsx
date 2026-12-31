/**
 * The track table as a playlist whose rows play and pause, an album whose rows show less, and a
 * record split into sides with margin notes. The playlist is an island, since a page keeps the
 * playing row.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, css, on } from "@remix-run/component";
import { HeartIcon, PauseIcon } from "@sdxc/icons";

import { TrackList } from "./track-list.js";

/** The playlist's first tracks. */
const TRACKS = [
	{
		title: "Last Train Bloom",
		artist: "Neon Orchard",
		album: "Midnight Citrus",
		added: "Yesterday",
		duration: 242,
		explicit: false,
		liked: true,
	},
	{
		title: "Contour Lines",
		artist: "Velvet Cartography",
		album: "Maps in the Dark",
		added: "Yesterday",
		duration: 227,
		explicit: false,
		liked: true,
	},
	{
		title: "Last Crossing",
		artist: "Night Ferry",
		album: "Harbor Lights",
		added: "3 days ago",
		duration: 271,
		explicit: false,
		liked: false,
	},
	{
		title: "Orange Streetlights",
		artist: "Neon Orchard",
		album: "Midnight Citrus",
		added: "6 days ago",
		duration: 194,
		explicit: true,
		liked: false,
	},
];

/** The record's two sides. */
const SIDES = [
	{
		name: "A",
		tracks: [
			{
				title: "Bell on the Downbeat",
				seconds: 214,
				note: "The tram bell, a clean high G, slightly sharp.",
			},
			{ title: "Harbour Fog", seconds: 260 },
			{ title: "Seven Hills", seconds: 301, note: "Recorded walking; you can hear the cobbles." },
		],
	},
	{
		name: "B",
		tracks: [
			{ title: "Rain on Zinc", seconds: 233 },
			{
				title: "The Shop the Size of a Wardrobe",
				seconds: 188,
				note: "Bought before this one ended.",
			},
		],
	},
];

/** A playlist that opens on its second track; pressing a row plays it, and again pauses it. */
export const Playlist = clientEntry(import.meta.url, function Playlist(handle: Handle) {
	let current = 1;
	let playing = true;

	return () => (
		<div data-audio-paused={playing ? undefined : ""}>
			<TrackList columns={{ album: true, added: true }} playingLabel="Now playing">
				<TrackList.Header>
					<TrackList.Heading cell="index">#</TrackList.Heading>
					<TrackList.Heading cell="title">Title</TrackList.Heading>
					<TrackList.Heading cell="album">Album</TrackList.Heading>
					<TrackList.Heading cell="added">Date added</TrackList.Heading>
					<TrackList.Heading cell="duration">Duration</TrackList.Heading>
					<TrackList.Heading cell="trailing">Actions</TrackList.Heading>
				</TrackList.Header>
				<TrackList.Body>
					{TRACKS.map((track, index) => {
						let sounding = playing && index === current;
						return (
							<TrackList.Row key={track.title} current={index === current}>
								<TrackList.Index index={index + 1}>
									<TrackList.PlayButton
										type="button"
										aria-label={`${sounding ? "Pause" : "Play"} ${track.title}`}
										mix={on("click", () => {
											playing = !sounding;
											current = index;
											void handle.update();
										})}
									>
										{sounding ? (
											<PauseIcon aria-hidden="true" size={16} fill="currentColor" />
										) : undefined}
									</TrackList.PlayButton>
								</TrackList.Index>
								<TrackList.Main>
									<TrackList.Title>{track.title}</TrackList.Title>
									<TrackList.Artists>
										{track.explicit ? <TrackList.Explicit /> : null}
										<a href="/artist">{track.artist}</a>
									</TrackList.Artists>
								</TrackList.Main>
								<TrackList.Album>
									<a href="/album">{track.album}</a>
								</TrackList.Album>
								<TrackList.Added>{track.added}</TrackList.Added>
								<TrackList.Duration seconds={track.duration} />
								<TrackList.Trailing>
									<HeartIcon
										size={16}
										aria-hidden="true"
										fill={track.liked ? "currentColor" : "none"}
										mix={css({ color: "var(--ui-brand-fg)" })}
									/>
								</TrackList.Trailing>
							</TrackList.Row>
						);
					})}
				</TrackList.Body>
			</TrackList>
		</div>
	);
});

export default {
	playlist: () => <Playlist />,
	album: () => (
		<TrackList playingLabel="Now playing">
			<TrackList.Header>
				<TrackList.Heading cell="index">#</TrackList.Heading>
				<TrackList.Heading cell="title">Title</TrackList.Heading>
				<TrackList.Heading cell="duration">Duration</TrackList.Heading>
				<TrackList.Heading cell="trailing">Actions</TrackList.Heading>
			</TrackList.Header>
			<TrackList.Body>
				{TRACKS.map((track, index) => (
					<TrackList.Row key={track.title}>
						<TrackList.Index index={index + 1}>
							<TrackList.PlayButton type="button" aria-label={`Play ${track.title}`} />
						</TrackList.Index>
						<TrackList.Main>
							<TrackList.Title>{track.title}</TrackList.Title>
						</TrackList.Main>
						<TrackList.Duration seconds={track.duration} />
						<TrackList.Trailing />
					</TrackList.Row>
				))}
			</TrackList.Body>
		</TrackList>
	),
	sidesAndNotes: () => (
		<TrackList columns={{ note: true }} aria-label="Tracklist with notes">
			{SIDES.map((side) => (
				<TrackList.Side key={side.name} side={side.name}>
					<TrackList.SideHeader
						seconds={side.tracks.reduce((sum, track) => sum + track.seconds, 0)}
					>
						Side {side.name}
					</TrackList.SideHeader>
					{side.tracks.map((track, index) => (
						<TrackList.Row key={track.title}>
							<TrackList.Index index={index + 1} />
							<TrackList.Main>
								<TrackList.Title>{track.title}</TrackList.Title>
							</TrackList.Main>
							<TrackList.Duration seconds={track.seconds} />
							<TrackList.Trailing />
							{track.note === undefined ? null : <TrackList.Note>{track.note}</TrackList.Note>}
						</TrackList.Row>
					))}
				</TrackList.Side>
			))}
		</TrackList>
	),
} satisfies Stories;
