/**
 * The end of a row that stands for a record: when something about it happened, then its
 * control. The date's own place and size keep it apart from the sentence describing the row,
 * and on a phone the two take a line of their own with the control at its end.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Handle, RemixNode } from "remix/component";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { hstack } from "@sdxc/u/layout";
import { minIs } from "@sdxc/u/size";
import { balance, text } from "@sdxc/u/typography";
import { SettingsSection } from "@sdxc/ui/app";

/** A card too narrow for the control to sit beside the row's text. */
export const NARROW_CARD = "@container ui-settings-card (max-width: 31.99rem)";

/**
 * Renders the date as small, muted text, then the control. On a narrow card a date too long for
 * its line wraps, which keeps every control at the card's own inset.
 */
export function RowEnd(handle: Handle<{ date: RemixNode; children?: RemixNode }>) {
	return () => (
		<SettingsSection.Control
			mix={[
				hstack({ gap: 4, align: "center" }),
				raw({
					whiteSpace: "nowrap",
					[NARROW_CARD]: { inlineSize: "100%", justifyContent: "space-between" },
				}),
			]}
		>
			<span
				mix={[
					minIs(0),
					text("xs"),
					fg("neutral.muted"),
					balance(),
					raw({ [NARROW_CARD]: { whiteSpace: "normal" } }),
				]}
			>
				{handle.props.date}
			</span>
			{handle.props.children}
		</SettingsSection.Control>
	);
}
