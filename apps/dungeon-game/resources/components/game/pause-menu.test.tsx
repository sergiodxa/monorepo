/**
 * The pause offers to save by hand, and says how it went where a screen reader hears it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { expect, test } from "vitest";

import type { Saved } from "~/app/services/play/saving";

import { translatorFor } from "~/app/services/play/language";
import { readyProgress } from "~/app/test/game";

import { PauseMenu } from "./pause-menu";

/** The menu as the page gets it, in Spanish. */
function pauseWith(saved: Saved | null): Promise<string> {
	return renderToString(
		<PauseMenu
			id="pause"
			t={translatorFor("es")}
			progress={readyProgress()}
			isTouch={false}
			muted={false}
			pictures={null}
			growthId="growth"
			optionsId="options"
			jobsId="jobs"
			journalId="journal"
			hasMap
			saved={saved}
			leaveId={null}
		/>,
	);
}

test.each([
	[null, ""],
	["done", "Partida guardada."],
	["fight", "Terminá la pelea."],
	["busy", "Esperá un momento."],
	["failed", "El navegador no dejó."],
] as const)("after a save that went %j it says %j", async (saved, words) => {
	let html = await pauseWith(saved);

	expect(html).toMatch(/<button[^>]*value="save"/);
	expect(html.match(/<p role="status"[^>]*>([^<]*)</)?.[1]).toBe(words);
});
