/**
 * Live preview for `TrackList`: a playlist's first tracks with their album and date added,
 * the second row playing under its equalizer, an explicit track, and a heart at each row's
 * end. Hover a row for its play button; the table drops columns as its box narrows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { HeartIcon } from "@sdxc/icons";
import { raw } from "@sdxc/u/general";
import { TrackList } from "@sdxc/ui/audio";

/** The source the page shows. */
const CODE = `<TrackList columns={{ album: true, added: true }} playingLabel="Now playing">
	<TrackList.Header>
		<TrackList.Heading cell="index">#</TrackList.Heading>
		<TrackList.Heading cell="title">Title</TrackList.Heading>
		<TrackList.Heading cell="album">Album</TrackList.Heading>
		<TrackList.Heading cell="added">Date added</TrackList.Heading>
		<TrackList.Heading cell="duration">Duration</TrackList.Heading>
		<TrackList.Heading cell="trailing">Actions</TrackList.Heading>
	</TrackList.Header>
	<TrackList.Body>
		<TrackList.Row>
			<TrackList.Index index={1}>
				<TrackList.PlayButton aria-label="Play Last Train Bloom" />
			</TrackList.Index>
			<TrackList.Main>
				<TrackList.Title>Last Train Bloom</TrackList.Title>
				<TrackList.Artists><a href="/artist/neon-orchard">Neon Orchard</a></TrackList.Artists>
			</TrackList.Main>
			<TrackList.Album><a href="/album/midnight-citrus">Midnight Citrus</a></TrackList.Album>
			<TrackList.Added>Yesterday</TrackList.Added>
			<TrackList.Duration seconds={242} />
			<TrackList.Trailing>{likeButton}</TrackList.Trailing>
		</TrackList.Row>
	</TrackList.Body>
</TrackList>`;

/** The tracks the preview lists. */
const TRACKS = [
	{
		title: "Last Train Bloom",
		artist: "Neon Orchard",
		album: "Midnight Citrus",
		added: "Yesterday",
		duration: 242,
	},
	{
		title: "Contour Lines",
		artist: "Velvet Cartography",
		album: "Maps in the Dark",
		added: "Yesterday",
		duration: 227,
		current: true,
	},
	{
		title: "Last Crossing",
		artist: "Night Ferry",
		album: "Harbor Lights",
		added: "3 days ago",
		duration: 271,
	},
	{
		title: "Orange Streetlights",
		artist: "Neon Orchard",
		album: "Midnight Citrus",
		added: "6 days ago",
		duration: 194,
		explicit: true,
	},
];

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ inlineSize: "100%" })]}>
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
					{TRACKS.map((track, index) => (
						<TrackList.Row current={track.current}>
							<TrackList.Index index={index + 1}>
								<TrackList.PlayButton type="button" aria-label={`Play ${track.title}`} />
							</TrackList.Index>
							<TrackList.Main>
								<TrackList.Title>{track.title}</TrackList.Title>
								<TrackList.Artists>
									{track.explicit ? <TrackList.Explicit /> : null}
									<a href="#artist">{track.artist}</a>
								</TrackList.Artists>
							</TrackList.Main>
							<TrackList.Album>
								<a href="#album">{track.album}</a>
							</TrackList.Album>
							<TrackList.Added>{track.added}</TrackList.Added>
							<TrackList.Duration seconds={track.duration} />
							<TrackList.Trailing>
								<HeartIcon
									size={16}
									aria-hidden="true"
									mix={[
										raw({ color: "var(--ui-brand-fg)", fill: index < 2 ? "currentColor" : "none" }),
									]}
								/>
							</TrackList.Trailing>
						</TrackList.Row>
					))}
				</TrackList.Body>
			</TrackList>
		</div>
	),
};
