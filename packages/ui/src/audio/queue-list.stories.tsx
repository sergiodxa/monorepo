/**
 * The queue panel of a player: the track playing over the ones after it, each row a button that
 * jumps to its track, and the panel once nothing is left to play.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { QueueList } from "./queue-list.js";

/** The tracks after the one playing. */
const NEXT = [
	{ title: "Zest", subtitle: "Neon Orchard", duration: 175, hue: 330 },
	{
		title: "Sugar & Static",
		subtitle: "Neon Orchard, Velvet Cartography",
		duration: 207,
		hue: 300,
	},
	{ title: "Grove at 2AM", subtitle: "Neon Orchard", duration: 229, hue: 20 },
	{
		title: "The Shop the Size of a Wardrobe, Live at the Old Customs House",
		subtitle: "Achterberg Trio with the Harbour Commissioners’ Brass Band",
		duration: 3724,
		hue: 140,
	},
];

/** A gradient standing in for a cover. */
function Art(handle: Handle<{ hue: number }>) {
	return () => (
		<span
			style={{
				background: `linear-gradient(150deg, oklch(0.35 0.1 ${handle.props.hue}), oklch(0.7 0.15 ${handle.props.hue + 40}))`,
			}}
		/>
	);
}

/** The panel's column, with the track playing at its top. */
function QueuePanel(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<div mix={css({ display: "grid", gap: "1.25rem", maxInlineSize: "22rem" })}>
			<QueueList>
				<QueueList.Heading>Now playing</QueueList.Heading>
				<QueueList.Items>
					<QueueList.Item current>
						<QueueList.Art>
							<Art hue={330} />
						</QueueList.Art>
						<QueueList.Title>Last Train Bloom</QueueList.Title>
						<QueueList.Subtitle>Neon Orchard</QueueList.Subtitle>
						<QueueList.Duration seconds={242} />
					</QueueList.Item>
				</QueueList.Items>
			</QueueList>
			<QueueList>
				<QueueList.Heading>Next up</QueueList.Heading>
				{handle.props.children}
			</QueueList>
		</div>
	);
}

export default {
	nextUp: () => (
		<QueuePanel>
			<QueueList.Items>
				{NEXT.map((track) => (
					<QueueList.Item key={track.title}>
						<QueueList.Art>
							<Art hue={track.hue} />
						</QueueList.Art>
						<QueueList.Title>{track.title}</QueueList.Title>
						<QueueList.Subtitle>{track.subtitle}</QueueList.Subtitle>
						<QueueList.Duration seconds={track.duration} />
						<QueueList.Action>
							<button type="button" aria-label={`Play ${track.title}`} />
						</QueueList.Action>
					</QueueList.Item>
				))}
			</QueueList.Items>
		</QueuePanel>
	),
	lastTrack: () => (
		<QueuePanel>
			<QueueList.Empty>Nothing queued. Add a song to keep the music going.</QueueList.Empty>
		</QueuePanel>
	),
} satisfies Stories;
