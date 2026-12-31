/**
 * Holds the end of a row to its card: on a phone the control lines up with the card's inset
 * however long the date is, with or without a sentence describing the row.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { Button } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";
import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";

import { RowEnd } from "~/resources/components/row-end";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

/** The part of the row carrying this marker. */
function part(name: string): HTMLElement {
	return mounted!.container.querySelector(`[data-settings-section-part="${name}"]`)!;
}

/** Inset of a row from its card's edge. */
const INSET = 16;

/** Mounts a row in a card `width` pixels wide and returns how far its button is from the edge. */
function buttonInset(width: number, help: string | null): number {
	mounted = render(
		<div style={{ inlineSize: `${width}px` }}>
			<SettingsSection.Card>
				<SettingsSection.Row layout="action">
					<SettingsSection.Media>
						<span style={{ inlineSize: "40px", blockSize: "40px" }} />
					</SettingsSection.Media>
					<SettingsSection.Label>Uptime</SettingsSection.Label>
					{help && <SettingsSection.Help>{help}</SettingsSection.Help>}
					<RowEnd date="Authorized September 14, 2026">
						<Button size="sm">Revoke access</Button>
					</RowEnd>
				</SettingsSection.Row>
			</SettingsSection.Card>
		</div>,
	);
	let row = mounted.container.querySelector('[data-slot="settings-row"]')!;
	let button = mounted.container.querySelector("button")!;
	return Math.round(row.getBoundingClientRect().right - button.getBoundingClientRect().right);
}

test.each([
	[300, null],
	[300, "Watches your sites."],
	[342, null],
	[800, null],
])("ends the control at the inset of a card %ipx wide, described as %s", (width, help) => {
	expect(buttonInset(width, help)).toBe(INSET);
	expect(part("control").scrollWidth).toBeLessThanOrEqual(part("control").clientWidth);
});
