/**
 * The small things Rooftree gets right, one coloured block each, for a reader who already
 * understood what the app is for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { dark } from "@sdxc/u/responsive";
import { Bento, LandingHeader, LandingSection } from "@sdxc/ui/landing";

import { renderNearView } from "~/resources/views/demos/near-view";
import {
	KidsScene,
	OfflineScene,
	PlaceScene,
	QuietScene,
	ScanScene,
	VoiceScene,
} from "~/resources/views/demos/rooftree/bento-scenes";

/**
 * The six small features, each on its own colour block, keyed by the hue it is tinted with
 * and led by the app scene that shows it.
 */
const DETAILS = [
	{
		hue: 292,
		scene: OfflineScene,
		title: "Works without signal",
		body: (
			<>
				Tick items off in the basement aisle; Rooftree <strong>syncs the moment you're back</strong>{" "}
				online.
			</>
		),
	},
	{
		hue: 92,
		scene: ScanScene,
		title: "Scan to restock",
		body: (
			<>
				Point the camera at an empty box and it lands on the list with{" "}
				<strong>its exact name</strong>.
			</>
		),
	},
	{
		hue: 235,
		scene: VoiceScene,
		title: "Add by voice",
		body: (
			<>
				Say "oat milk and two lemons" with flour on your hands, and{" "}
				<strong>both rows appear</strong>.
			</>
		),
	},
	{
		hue: 15,
		scene: PlaceScene,
		title: "Reminders by place",
		body: (
			<>
				Your phone nudges you <strong>as you walk past the shop</strong>, not at a time you guessed.
			</>
		),
	},
	{
		hue: 160,
		scene: KidsScene,
		title: "Accounts for kids",
		body: (
			<>
				Children see their chores and the calendar, and <strong>nothing they can delete</strong>.
			</>
		),
	},
	{
		hue: 55,
		scene: QuietScene,
		title: "Quiet by default",
		body: (
			<>
				One summary each evening instead of a ping per tick, <strong>unless it's yours</strong> to
				do.
			</>
		),
	},
] as const;

/**
 * The small things: six features on pastel colour blocks, one hue each, each led by a
 * same-height app scene, shown at every width, so a row's titles line up and a phone still
 * sees the app; every line keeps 4.5:1 on its own fill.
 *
 * @returns The render function producing the band.
 */
export function Details() {
	return () => (
		<LandingSection id="small-things" mix={[renderNearView(940, 2300)]}>
			<LandingHeader>
				<LandingHeader.Eyebrow>The small things</LandingHeader.Eyebrow>
				<LandingHeader.Title>Built for the aisle, not the desk</LandingHeader.Title>
				<LandingHeader.Description>
					The features families asked for once they had used Rooftree for a month.
				</LandingHeader.Description>
			</LandingHeader>
			<Bento columns={3}>
				{DETAILS.map((detail) => {
					let Scene = detail.scene;
					return (
						<Bento.Cell key={detail.title} mix={[colourBlock(detail.hue)]}>
							<Bento.Media
								mix={[
									raw({
										display: "block",
										blockSize: "13.5rem",
										maskImage: "linear-gradient(to bottom, black 78%, transparent)",
									}),
								]}
							>
								<Scene />
							</Bento.Media>
							<Bento.Title size="lg">{detail.title}</Bento.Title>
							<Bento.Body>{detail.body}</Bento.Body>
						</Bento.Cell>
					);
				})}
			</Bento>
		</LandingSection>
	);
}

/**
 * Paints a card as a flat pastel block in one hue: the card grid draws its fill from
 * `--ui-surface-raised` and its lift from `--ui-shadow-surface`, so the block re-points both.
 */
function colourBlock(hue: number) {
	return [
		raw({
			"--ui-surface-raised": `oklch(0.95 0.04 ${hue})`,
			"--ui-shadow-surface": "none",
		}),
		dark(raw({ "--ui-surface-raised": `oklch(0.3 0.045 ${hue})` })),
	];
}
