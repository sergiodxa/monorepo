/**
 * Tests that a sentence saying when something last happened reads well in Spanish both with a
 * relative time and with a calendar date, which are the two forms a page fills it with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { shortDate } from "~/app/http/controllers/timeline-entries";
import { STORY_INTL_ES } from "~/app/test/stories";
import { minutesAgo, STORY_NOW } from "~/app/test/story-clock";

/** Six minutes ago and five weeks ago, as a Spanish page dates them. */
const RECENT = shortDate(minutesAgo(6), "es", STORY_NOW);
const OLDER = shortDate(minutesAgo(35 * 24 * 60), "es", STORY_NOW);

test.each([
	"feeds.show.checked",
	"settings.lastRefreshed",
	"notifications.devices.delivered",
] as const)("puts either kind of date after %s without an article", (key) => {
	expect(RECENT).toBe("hace 6 minutos");
	expect(STORY_INTL_ES.t(key, { date: RECENT })).not.toContain("el hace");
	expect(STORY_INTL_ES.t(key, { date: OLDER })).toContain(OLDER);
});
