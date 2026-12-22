/**
 * The label and value rows every game window lists its figures in, so the inspector, the city
 * panel and the legislature read alike: the label quiet on the left, the figure on the right.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Facts as FactRows } from "./inspector";

import { DISPLAY_FONT } from "./hud";

/**
 * Label and value rows, the shape every window lists its figures in: the label quiet on the
 * left, the figure in the display face on the right, so a narrow window reads at a glance.
 */
export function Facts(handle: Handle<{ facts: FactRows }>) {
	return () => (
		<dl
			mix={css({
				display: "grid",
				gridTemplateColumns: "minmax(7.5rem, 1fr) minmax(0, auto)",
				margin: "0",
				"& > div": {
					display: "contents",
				},
				"& dt, & dd": {
					margin: "0",
					paddingBlock: "0.3125rem",
					borderBlockEnd: "1px dashed var(--hud-edge)",
				},
				"& dt": { color: "var(--hud-muted)", paddingInlineEnd: "0.75rem" },
				"& dd": {
					fontFamily: DISPLAY_FONT,
					fontWeight: "800",
					fontVariantNumeric: "tabular-nums",
					textAlign: "end",
				},
			})}
		>
			{handle.props.facts.map(([label, value]) => (
				<div key={label}>
					<dt>{label}</dt>
					<dd>{value}</dd>
				</div>
			))}
		</dl>
	);
}

/**
 * A total above the rows it sums: the label in ink, the figure larger and tinted by whether money
 * came in or went out, on a solid rule with room above, so the sums read apart from their lines.
 */
export function Total(
	handle: Handle<{ label: string; value: string; tone: "in" | "out" | "flat" }>,
) {
	return () => {
		let { label, value, tone } = handle.props;
		let color = { in: "#2f7d32", out: "#b3261e", flat: "var(--hud-ink)" }[tone];
		return (
			<p
				data-total={tone}
				mix={css({
					display: "flex",
					justifyContent: "space-between",
					alignItems: "baseline",
					gap: "0.75rem",
					margin: "0.625rem 0 0",
					paddingBlock: "0.25rem",
					borderBlockEnd: "2px solid var(--hud-edge)",
				})}
			>
				<span mix={css({ fontWeight: "800", color: "var(--hud-ink)" })}>{label}</span>
				<span
					mix={css({
						fontFamily: DISPLAY_FONT,
						fontSize: "1.0625rem",
						fontWeight: "900",
						fontVariantNumeric: "tabular-nums",
					})}
					style={{ color }}
				>
					{value}
				</span>
			</p>
		);
	};
}
