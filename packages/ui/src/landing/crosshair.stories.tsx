/**
 * A ruled panel with a registration mark on each corner, at both sizes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { Crosshair } from "./crosshair.js";

/** Corners every panel marks. */
const CORNERS: Crosshair.Corner[] = ["start-start", "start-end", "end-start", "end-end"];

export default {
	sizes: () => (
		<div mix={css({ display: "flex", flexWrap: "wrap", gap: "3rem", padding: "1rem" })}>
			{(["md", "sm"] as const).map((size) => (
				<div
					key={size}
					mix={css({
						position: "relative",
						display: "grid",
						placeItems: "center",
						inlineSize: "14rem",
						blockSize: "8rem",
						border: "1px solid var(--ui-landing-hairline)",
						color: "var(--ui-neutral-fg-muted)",
						fontFamily: "monospace",
						fontSize: "0.75rem",
					})}
				>
					{size === "md" ? "21px marks" : "11px marks"}
					{CORNERS.map((corner) => (
						<Crosshair key={corner} corner={corner} size={size} />
					))}
				</div>
			))}
		</div>
	),
} satisfies Stories;
