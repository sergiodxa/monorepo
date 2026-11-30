/**
 * Live example for a record's `TrackList`: two sides, each opening with its name and running
 * time, rows numbered A1 and B1, and margin notes beside a track on a wide table that move
 * under it once the table narrows. There is no player, so each number stays put on hover.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { TrackList } from "@sdxc/ui/audio";

/** The example's heading on the page. */
const TITLE = "Sides and margin notes";

/** The source the page shows, matching the markup below. */
const CODE = `<TrackList columns={{ note: true }} aria-label="Tracklist with notes">
	{record.sides.map((side) => (
		<TrackList.Side key={side.name} side={side.name}>
			<TrackList.SideHeader seconds={side.seconds}>Side {side.name}</TrackList.SideHeader>
			{side.tracks.map((track, index) => (
				<TrackList.Row key={track.title}>
					<TrackList.Index index={index + 1} />
					<TrackList.Main>
						<TrackList.Title>{track.title}</TrackList.Title>
					</TrackList.Main>
					<TrackList.Duration seconds={track.seconds} />
					<TrackList.Trailing />
					{track.note ? <TrackList.Note>{track.note}</TrackList.Note> : null}
				</TrackList.Row>
			))}
		</TrackList.Side>
	))}
</TrackList>`;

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

/** What the preview registry reads: the example's title, its source, and the markup to draw. */
export default {
	title: TITLE,
	code: CODE,
	render: () => (
		<div mix={[raw({ inlineSize: "100%" })]}>
			<TrackList columns={{ note: true }} aria-label="Tracklist with notes">
				{SIDES.map((side) => (
					<TrackList.Side side={side.name}>
						<TrackList.SideHeader
							seconds={side.tracks.reduce((sum, track) => sum + track.seconds, 0)}
						>
							Side {side.name}
						</TrackList.SideHeader>
						{side.tracks.map((track, index) => (
							<TrackList.Row>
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
		</div>
	),
};
