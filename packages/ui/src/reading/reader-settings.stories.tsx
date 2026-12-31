/**
 * How a reader sets the page: type size as specimens, line length and paper as swatches, with the
 * line saying where the choice is kept, and one choice with an option the book cannot offer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { visuallyHidden } from "@sdxc/u/a11y";

import { Button } from "../components/button.js";

import { ReaderSettings } from "./reader-settings.js";

/** Each size's name and the size its specimen is drawn at. */
const SIZES = [
	{ value: "s", name: "Small", size: "0.9375rem" },
	{ value: "m", name: "Medium", size: "1.0625rem" },
	{ value: "l", name: "Large", size: "1.25rem" },
	{ value: "xl", name: "Largest", size: "1.4375rem" },
];

/** Each paper's name and colours. */
const PAPERS = [
	{ value: "light", name: "White", bg: "oklch(0.982 0.009 82)", fg: "oklch(0.22 0.014 56)" },
	{ value: "sepia", name: "Sepia", bg: "oklch(0.925 0.036 78)", fg: "oklch(0.27 0.035 52)" },
	{ value: "dark", name: "Night", bg: "oklch(0.19 0.01 60)", fg: "oklch(0.9 0.014 80)" },
];

export default {
	page: () => (
		<ReaderSettings action="/settings" mix={css({ maxInlineSize: "30rem" })}>
			<ReaderSettings.Choice name="size" value="m">
				<ReaderSettings.Legend>Size</ReaderSettings.Legend>
				{SIZES.map((size) => (
					<ReaderSettings.Option key={size.value} value={size.value}>
						<ReaderSettings.Sample style={{ fontSize: size.size }}>Aa</ReaderSettings.Sample>
						<span mix={visuallyHidden()}>{size.name}</span>
					</ReaderSettings.Option>
				))}
			</ReaderSettings.Choice>
			<ReaderSettings.Choice name="measure" value="medium">
				<ReaderSettings.Legend>Line length</ReaderSettings.Legend>
				<ReaderSettings.Option value="narrow">Narrow</ReaderSettings.Option>
				<ReaderSettings.Option value="medium">Medium</ReaderSettings.Option>
				<ReaderSettings.Option value="wide">Wide</ReaderSettings.Option>
			</ReaderSettings.Choice>
			<ReaderSettings.Choice name="paper" value="sepia">
				<ReaderSettings.Legend>Paper</ReaderSettings.Legend>
				{PAPERS.map((paper) => (
					<ReaderSettings.Option
						key={paper.value}
						value={paper.value}
						style={{ backgroundColor: paper.bg, color: paper.fg }}
					>
						{paper.name}
					</ReaderSettings.Option>
				))}
			</ReaderSettings.Choice>
			<ReaderSettings.Actions>
				<Button type="submit">Set the page</Button>
				<p
					role="status"
					mix={css({ margin: "0", fontSize: "0.875rem", color: "var(--ui-neutral-fg-muted)" })}
				>
					Kept in a cookie on this device.
				</p>
			</ReaderSettings.Actions>
		</ReaderSettings>
	),
	unavailableFace: () => (
		<ReaderSettings action="/settings" mix={css({ maxInlineSize: "30rem" })}>
			<ReaderSettings.Choice name="face" value="serif">
				<ReaderSettings.Legend>Face</ReaderSettings.Legend>
				<ReaderSettings.Option value="serif" style={{ fontFamily: "var(--ui-font-serif)" }}>
					Serif
				</ReaderSettings.Option>
				<ReaderSettings.Option value="sans">Sans</ReaderSettings.Option>
				<ReaderSettings.Option value="publisher" disabled>
					Publisher’s own
				</ReaderSettings.Option>
			</ReaderSettings.Choice>
		</ReaderSettings>
	),
} satisfies Stories;
