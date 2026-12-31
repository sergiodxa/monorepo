/**
 * An endless animation with the button that stops it: in the corner of a diagram, and at the end
 * of a sentence.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { keyframes } from "@sdxc/u/animation";
import { fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { hstack } from "@sdxc/u/layout";
import { p } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { landingSurface } from "../styles/landing.js";

import { MotionLoop } from "./motion-loop.js";

/** The pipeline's steps, left to right. */
const STEPS = ["Probe", "Confirm", "Page"] as const;

/** The line between two steps, with a dot that travels it while motion is allowed. */
function Wire(handle: Handle<{ delay: number }>) {
	return () => (
		<span
			aria-hidden="true"
			mix={[
				keyframes("story-pipeline-pulse", {
					from: { insetInlineStart: "0" },
					to: { insetInlineStart: "calc(100% - 6px)" },
				}),
				css({
					position: "relative",
					inlineSize: "3rem",
					blockSize: "1px",
					backgroundColor: "var(--ui-landing-hairline)",
					"&::after": {
						content: '""',
						position: "absolute",
						insetBlockStart: "-2.5px",
						insetInlineStart: "0",
						inlineSize: "6px",
						blockSize: "6px",
						borderRadius: "9999px",
						backgroundColor: "var(--ui-brand-fg)",
					},
					"@media (prefers-reduced-motion: no-preference)": {
						"&::after": {
							animation: `story-pipeline-pulse 1.6s ${handle.props.delay}s ease-in-out infinite`,
						},
					},
				}),
			]}
		/>
	);
}

export default {
	diagram: () => (
		<MotionLoop
			pauseLabel="Pause the pipeline animation"
			mix={[landingSurface(), rounded("xl"), p(8)]}
		>
			<div
				mix={[hstack({ gap: 4, align: "center", justify: "center" }), css({ flexWrap: "wrap" })]}
			>
				{STEPS.map((step, index) => (
					<div key={step} mix={hstack({ gap: 4, align: "center" })}>
						<span
							mix={[
								p(2, 4),
								rounded("lg"),
								text("sm"),
								weight("medium"),
								fg("neutral.emphasis"),
								css({ boxShadow: "inset 0 0 0 1px var(--ui-landing-hairline)" }),
							]}
						>
							{step}
						</span>
						{index < STEPS.length - 1 ? <Wire delay={index * 0.8} /> : null}
					</div>
				))}
			</div>
		</MotionLoop>
	),
	inline: () => (
		<MotionLoop placement="inline" pauseLabel="Pause the live dot">
			<span
				mix={[
					keyframes("story-live-dot", { "50%": { opacity: "0.2" } }),
					hstack({ gap: 2, align: "center" }),
					text("sm"),
					fg("neutral.emphasis"),
					css({
						"&::before": {
							content: '""',
							inlineSize: "0.5rem",
							blockSize: "0.5rem",
							borderRadius: "9999px",
							backgroundColor: "var(--ui-success-bg-solid)",
						},
						"@media (prefers-reduced-motion: no-preference)": {
							"&::before": { animation: "story-live-dot 1.6s ease-in-out infinite" },
						},
					}),
				]}
			>
				Checking 42 endpoints right now
			</span>
		</MotionLoop>
	),
} satisfies Stories;
