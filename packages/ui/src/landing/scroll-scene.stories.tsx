/**
 * A scene played by scrolling: a keyboard's layers come apart while the stage stays pinned, over
 * a whole page and inside a panel that scrolls on its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { fg } from "@sdxc/u/color";
import { text } from "@sdxc/u/typography";

import { displayHeading } from "../styles/landing.js";
import { StoryPage } from "../test/story-page.js";

import { sceneMotion, ScrollScene } from "./scroll-scene.js";

/** The layers, top first, each a color the stack separates into. */
const LAYERS = [
	{ name: "Keycaps", fill: "var(--ui-neutral-fg-emphasis)", ink: "var(--ui-bg)" },
	{ name: "Plate", fill: "var(--ui-neutral-fg-muted)", ink: "var(--ui-bg)" },
	{ name: "Case", fill: "var(--ui-brand-bg-solid)", ink: "white" },
];

/** The panel's height, which the scene inside measures its stage against. */
const PANEL = "20rem";

/** The three layers, stacked at the start of the scene named `timeline` and apart at its end. */
function Layers(handle: Handle<{ timeline: string }>) {
	return () => (
		<div
			mix={css({
				position: "relative",
				blockSize: "12rem",
				marginInline: "auto",
				inlineSize: "min(100% - 3rem, 18rem)",
			})}
		>
			{LAYERS.map((layer, index) => (
				<div
					key={layer.name}
					mix={[
						css({
							position: "absolute",
							insetInline: "0",
							insetBlockStart: "1rem",
							blockSize: "3rem",
							display: "grid",
							placeItems: "center",
							borderRadius: "0.5rem",
							backgroundColor: layer.fill,
							color: layer.ink,
							fontSize: "0.8125rem",
							fontWeight: "600",
							zIndex: String(LAYERS.length - index),
							translate: `0 ${index * 3.5}rem`,
							boxShadow: "0 8px 16px -8px rgb(0 0 0 / 0.4)",
						}),
						sceneMotion(
							handle.props.timeline,
							{
								from: { translate: `0 ${index * 0.5}rem` },
								to: { translate: `0 ${index * 3.5}rem` },
							},
							"contain 10% contain 80%",
						),
					]}
				>
					{layer.name}
				</div>
			))}
		</div>
	);
}

export default {
	wholePage: () => (
		<StoryPage>
			<header mix={css({ padding: "3rem 1.5rem 1rem", textAlign: "center" })}>
				<h1 mix={displayHeading(2)}>Three layers, one keyboard</h1>
				<p mix={[fg("neutral"), css({ marginBlockStart: "0.75rem" })]}>Scroll to take it apart.</p>
			</header>
			<ScrollScene timeline="page-layers" length={2}>
				<Layers timeline="page-layers" />
			</ScrollScene>
			<p mix={[fg("neutral"), css({ padding: "1rem 1.5rem 6rem", textAlign: "center" })]}>
				Every layer comes out with two screws.
			</p>
		</StoryPage>
	),
	insideAPanel: () => (
		<div
			role="region"
			aria-label="The keyboard, layer by layer"
			mix={css({
				maxInlineSize: "32rem",
				marginInline: "auto",
				blockSize: PANEL,
				overflowY: "auto",
				overscrollBehavior: "contain",
				borderRadius: "0.75rem",
				boxShadow: "inset 0 0 0 1px var(--ui-neutral-border)",
				"--ui-scroll-scene-viewport": PANEL,
				"--ui-landing-header-height": "0px",
			})}
		>
			<p mix={[text("sm"), fg("neutral.muted"), css({ textAlign: "center", margin: "1.5rem" })]}>
				Scroll inside this panel
			</p>
			<ScrollScene timeline="panel-layers" length={2}>
				<Layers timeline="panel-layers" />
			</ScrollScene>
			<p mix={[text("sm"), fg("neutral.muted"), css({ textAlign: "center", margin: "1.5rem" })]}>
				Every layer comes out with two screws.
			</p>
		</div>
	),
} satisfies Stories;
