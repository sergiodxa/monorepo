/**
 * Holds the small scenes of the feature pages to lining up in a browser that lays them out, so
 * a drawing of the app reads as the app and not as a sketch of it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { createTranslator } from "@sdxc/i18n";
import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";

import { bindFigures } from "~/resources/components/marketing/landing-translate";
import { NotifyScene } from "~/resources/components/marketing/scenes";
import en from "~/resources/locales/en";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

/** English copy, built here because the app's translator also wires the server logger. */
const translate = createTranslator({
	resources: { en },
	supportedLanguages: ["en"],
	fallbackLanguage: "en",
});

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

test("ends the drawn notification's time where the times under it end", () => {
	mounted = render(
		<div style="inline-size: 420px">
			<NotifyScene t={bindFigures(translate("en").t, {})} framed={false} />
		</div>,
	);
	let ends = ["07:02", "22:00 – 07:00"].map((time) => {
		let element = [...(mounted?.container.querySelectorAll("span") ?? [])].find(
			(span) => span.textContent === time,
		);
		return element?.getBoundingClientRect().right ?? Number.NaN;
	});

	expect(ends[0]).toBeCloseTo(ends[1] ?? 0, 0);
});
