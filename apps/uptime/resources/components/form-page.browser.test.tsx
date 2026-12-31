/**
 * Lays a settings page out in a real browser: a card reaches past its column to line its copy up
 * with the heading, and stays inside the page whatever width the column takes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";
import { page } from "vitest/browser";

import { mountStory } from "~/app/test/mount-story";
import FormPage from "~/resources/components/form-page";
import SettingsSection from "~/resources/components/settings-section";

test.each(["full", "640px"] as const)(
	"keeps the cards of a %s column inside the page",
	async (maxWidth) => {
		await page.viewport(1280, 800);
		let host = mountStory(
			<FormPage maxWidth={maxWidth}>
				<SettingsSection title="Resolving now">
					<SettingsSection.Card>
						<SettingsSection.Body>Records</SettingsSection.Body>
					</SettingsSection.Card>
				</SettingsSection>
			</FormPage>,
			600,
		);

		let edges = host.getBoundingClientRect();
		let card = host.querySelector("section > div:last-child")!.getBoundingClientRect();
		expect(card.left).toBeGreaterThanOrEqual(edges.left);
		expect(card.right).toBeLessThanOrEqual(edges.right);
	},
);
