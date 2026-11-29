/**
 * Live preview for `QueueList`: a queue panel's "Now playing" section with the playing track
 * marked, over "Next up" with three tracks, each row a button that jumps to it. The covers
 * are drawn gradients.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { QueueList } from "@sdxc/ui/audio";

/** The source the page shows. */
const CODE = `<QueueList>
	<QueueList.Heading>Now playing</QueueList.Heading>
	<QueueList.Items>
		<QueueList.Item current>
			<QueueList.Art>{cover}</QueueList.Art>
			<QueueList.Title>Last Train Bloom</QueueList.Title>
			<QueueList.Subtitle>Neon Orchard</QueueList.Subtitle>
			<QueueList.Duration seconds={242} />
		</QueueList.Item>
	</QueueList.Items>
</QueueList>
<QueueList>
	<QueueList.Heading>Next up</QueueList.Heading>
	<QueueList.Items>
		<QueueList.Item>
			<QueueList.Title>Zest</QueueList.Title>
			<QueueList.Subtitle>Neon Orchard</QueueList.Subtitle>
			<QueueList.Duration seconds={175} />
			<QueueList.Action><button type="button" aria-label="Play Zest" /></QueueList.Action>
		</QueueList.Item>
	</QueueList.Items>
</QueueList>`;

/** A gradient standing in for a cover. */
function Art(handle: Handle<{ hue: number }>) {
	return () => (
		<span
			mix={[
				raw({
					background: `linear-gradient(150deg, oklch(0.35 0.1 ${handle.props.hue}), oklch(0.7 0.15 ${handle.props.hue + 40}))`,
				}),
			]}
		/>
	);
}

/** The queued tracks. */
const NEXT = [
	{ title: "Zest", subtitle: "Neon Orchard", duration: 175, hue: 330 },
	{
		title: "Sugar & Static",
		subtitle: "Neon Orchard, Velvet Cartography",
		duration: 207,
		hue: 300,
	},
	{ title: "Grove at 2AM", subtitle: "Neon Orchard", duration: 229, hue: 20 },
];

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ display: "grid", gap: "1.25rem", inlineSize: "min(100%, 22rem)" })]}>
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
				<QueueList.Items>
					{NEXT.map((track) => (
						<QueueList.Item>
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
			</QueueList>
		</div>
	),
};
