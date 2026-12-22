/**
 * Facts and totals in a real browser: a total reads apart from the lines it sums, larger, in ink
 * and tinted by direction, with room above it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { css } from "remix/component";
import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { Facts, Total } from "./facts";
import { hudTheme } from "./hud";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

describe("Total", () => {
	test("stands apart from the lines it sums", () => {
		result = render(
			<div mix={[hudTheme(), css({ inlineSize: "22rem" })]}>
				<Facts facts={[["Mantenimiento", "−$ 6.280"]]} />
				<Total label="Salió" value="−$ 89.802" tone="out" />
				<Facts facts={[["Sueldos", "−$ 34.500"]]} />
			</div>,
		);
		let line = result.container.querySelector("dd")!;
		let total = result.container.querySelector<HTMLElement>("[data-total=out]")!;
		let figure = total.lastElementChild!;

		expect(parseFloat(getComputedStyle(figure).fontSize)).toBeGreaterThan(
			parseFloat(getComputedStyle(line).fontSize),
		);
		expect(Number(getComputedStyle(figure).fontWeight)).toBeGreaterThan(
			Number(getComputedStyle(line).fontWeight),
		);
		expect(getComputedStyle(figure).color).toBe("rgb(179, 38, 30)");
		expect(parseFloat(getComputedStyle(total).marginTop)).toBeGreaterThan(0);
	});
});
