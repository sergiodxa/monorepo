/**
 * Holds a device's row to a phone's width: an address too long for its line breaks between its
 * groups and stays inside the card.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { SettingsSection } from "@sdxc/ui/app";
import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";

import { SessionItem } from "~/resources/components/session-item";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

/** The part of the row carrying this marker. */
function part(name: string): HTMLElement {
	return mounted!.container.querySelector(`[data-settings-section-part="${name}"]`)!;
}

/** An address with every group written out, the longest a session shows. */
const ADDRESS = "2001:0db8:85a3:08d3:1319:8a2e:0370:7348";

test.each([280, 340])("keeps a long address inside a card %ipx wide", (width) => {
	mounted = render(
		<div style={{ inlineSize: `${width}px` }}>
			<SettingsSection.Card role="list">
				<SessionItem
					session={{
						deviceType: "mobile",
						name: "Safari on iOS",
						facts: ["Reader", ADDRESS],
						active: "Active 3 hours ago",
						isStale: false,
					}}
					labels={{
						stale: "Inactive",
						device: { desktop: "Desktop", mobile: "Phone", tablet: "Tablet", unknown: "Unknown" },
					}}
				/>
			</SettingsSection.Card>
		</div>,
	);
	let help = part("help");

	expect(help.textContent).toMatch(new RegExp(`^Reader\\s·\\s${ADDRESS}$`));
	expect(help.getBoundingClientRect().right).toBeLessThanOrEqual(
		part("control").getBoundingClientRect().right,
	);

	/** Each group sits on one line, so its text has a single box. */
	for (let node of help.childNodes) {
		if (!(node instanceof Text) || !node.data.trim()) continue;
		let range = document.createRange();
		let start = node.data.lastIndexOf(" ") + 1;
		range.setStart(node, start);
		range.setEnd(node, node.data.length);
		expect(range.getClientRects().length).toBe(1);
	}
});
