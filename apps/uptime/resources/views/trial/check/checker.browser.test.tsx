/**
 * Lays the free check's result out in a real browser at a phone's width, where the promises
 * beside the address form wrap and their marks have to keep their size.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";

import TrialChecker from "~/resources/views/trial/check/checker";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

/** Answers every key with a sentence that wraps, as the longest promise does on a phone. */
const T = (() =>
	"We keep checking this address, exactly as you gave it, and nothing else on the site") as unknown as Translate;

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

describe("trial checker", () => {
	test("keeps every promise's check mark at its size when the promise wraps", () => {
		mounted = render(
			<div style={{ inlineSize: "390px" }}>
				<TrialChecker
					view={{
						probe: {
							url: "https://shop.example.com/",
							status: "up",
							responseStatus: 200,
							responseTimeMs: 184,
							location: null,
							checkedAt: Date.parse("2026-12-10T15:30:00Z"),
						},
					}}
					honeypot={{ tokenField: "token", token: "test", trapField: "trap" }}
					turnstileSiteKey={null}
					t={T}
					locale="en"
				/>
			</div>,
		);

		let marks = [...mounted.$$("li > svg")].map((mark) => mark.getBoundingClientRect().width);

		expect(marks).toEqual([16, 16, 16, 16]);
	});
});
