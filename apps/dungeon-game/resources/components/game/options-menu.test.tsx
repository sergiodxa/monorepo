/**
 * The options offer to still the gamepad only while one that can shake is connected, with the choice
 * in use picked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { expect, test } from "vitest";

import { translatorFor } from "~/app/services/play/language";
import { DEFAULT_OPTIONS } from "~/app/services/play/options";

import { OptionsMenu } from "./options-menu";

/** The options in Spanish as the page gets them, and which choice of each row is picked. */
async function open(vibration: boolean | null): Promise<{ html: string; picked: string[] }> {
	let html = await renderToString(
		<OptionsMenu
			id="options"
			t={translatorFor("es")}
			device="gamepad"
			options={DEFAULT_OPTIONS}
			language="es"
			vibration={vibration}
			fullScreenWay={null}
			isFullScreen={false}
			isRefused={false}
			installId="install"
		/>,
	);
	let radios = html.match(/<input[^>]*type="radio"[^>]*>/g) ?? [];
	let picked = radios
		.filter((radio) => /\schecked/.test(radio))
		.map((radio) => `${/name="(\w+)"/.exec(radio)?.[1]}=${/value="(\w+)"/.exec(radio)?.[1]}`);
	return { html, picked };
}

test("says nothing of the shaking without a gamepad that can", async () => {
	let { html, picked } = await open(null);

	expect(html).not.toContain("Vibración");
	expect(picked).toEqual(["language=es"]);
});

test.each([
	[true, "vibration=on"],
	[false, "vibration=off"],
])("shows it after the music, with %s picked", async (vibration, choice) => {
	let { html, picked } = await open(vibration);

	expect(html.indexOf("Música")).toBeLessThan(html.indexOf("Vibración"));
	expect(picked).toEqual([choice, "language=es"]);
});
