/**
 * Checks the colour and edge tokens a landing page reads, in a real browser with the theme
 * loaded: text on brand and inverse bands, muted copy, surfaces under a scoped palette in
 * dark, eyebrow pills, band padding and the edge an inset band's copy starts on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";

import { render } from "@remix-run/component/test";
import { afterEach, beforeEach, describe, expect, test } from "vitest";

import { Button } from "../components/button.js";
import { landingCtaChrome, themeScope } from "../styles/landing.js";
import { Eyebrow } from "../utils/eyebrow.js";

import { AccentText } from "./accent-text.js";
import { CodeStage } from "./code-stage.js";
import { LandingHeader } from "./landing-header.js";
import { LandingHero } from "./landing-hero.js";
import { LandingSection } from "./landing-section.js";
import { ProductFrame } from "./product-frame.js";

import "../reset.css";
import "../theme.css";

/** Lightness of each palette step, shared by every ramp below. */
const LIGHTNESS = {
	50: 0.985,
	100: 0.965,
	200: 0.915,
	300: 0.84,
	400: 0.73,
	500: 0.62,
	600: 0.52,
	700: 0.42,
	800: 0.32,
	900: 0.235,
	950: 0.155,
} as const;

/** Hosts mounted by a test, removed after it so layout never leaks between cases. */
let hosts: HTMLElement[] = [];

/** The page's own palette: a cool neutral and a green brand, as an app's stylesheet sets. */
const PAGE_PALETTE = { ...ramp("neutral", 275, 0.012), ...ramp("brand", 168, 0.12) };

beforeEach(() => {
	for (let [name, value] of Object.entries(PAGE_PALETTE)) {
		document.documentElement.style.setProperty(name, value);
	}
});

afterEach(() => {
	for (let host of hosts) host.remove();
	hosts = [];
	for (let name of Object.keys(PAGE_PALETTE)) document.documentElement.style.removeProperty(name);
});

/** Palette declarations for a ramp of `tone` at `hue` and `chroma`. */
function ramp(tone: string, hue: number, chroma: number): Record<string, string> {
	return Object.fromEntries(
		Object.entries(LIGHTNESS).map(([step, l]) => [
			`--ui-color-${tone}-${step}`,
			`oklch(${l} ${chroma} ${hue})`,
		]),
	);
}

/**
 * Mounts `node` in a column `width` pixels wide, forced into dark when `scheme` asks.
 */
function mount(node: RemixNode, width = 720, scheme: "light" | "dark" = "light"): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	if (scheme === "dark") host.className = "dark";
	document.body.appendChild(host);
	hosts.push(host);
	return render(node, { container: host }).container;
}

/** The sRGB channels a CSS color paints as, read back from a one-pixel canvas. */
function rgb(color: string): [number, number, number, number] {
	let canvas = document.createElement("canvas");
	canvas.width = 1;
	canvas.height = 1;
	let context = canvas.getContext("2d")!;
	context.fillStyle = color;
	context.fillRect(0, 0, 1, 1);
	let [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
	return [r!, g!, b!, a!];
}

/** `color` composited over the opaque `backdrop`, as the eye sees text with alpha. */
function over(color: string, backdrop: string): [number, number, number] {
	let [r, g, b, a] = rgb(color);
	let [br, bg, bb] = rgb(backdrop);
	let alpha = a / 255;
	return [r * alpha + br * (1 - alpha), g * alpha + bg * (1 - alpha), b * alpha + bb * (1 - alpha)];
}

/** WCAG relative luminance of an sRGB color. */
function luminance([r, g, b]: [number, number, number]): number {
	let [lr, lg, lb] = [r, g, b].map((channel) => {
		let c = channel / 255;
		return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * lr! + 0.7152 * lg! + 0.0722 * lb!;
}

/** WCAG contrast of `text` (alpha composited) on the opaque `backdrop`. */
function contrast(text: string, backdrop: string): number {
	let [r, g, b] = rgb(backdrop);
	let a = luminance(over(text, backdrop));
	let z = luminance([r, g, b]);
	return (Math.max(a, z) + 0.05) / (Math.min(a, z) + 0.05);
}

/** A band with an eyebrow, title and lead, as a closing or feature band composes them. */
function band(tone: LandingSection.Tone): RemixNode {
	return (
		<LandingSection tone={tone}>
			<LandingHeader>
				<LandingHeader.Eyebrow>Ready when you are</LandingHeader.Eyebrow>
				<LandingHeader.Title>Ship usage pricing</LandingHeader.Title>
				<LandingHeader.Description>Send your first event today.</LandingHeader.Description>
			</LandingHeader>
		</LandingSection>
	);
}

describe("band tokens", () => {
	for (let scheme of ["light", "dark"] as const) {
		test(`a brand band's lead and eyebrow read at 4.5:1 in ${scheme}`, () => {
			let root = mount(band("brand"), 720, scheme);
			let section = root.querySelector("section")!;
			let fill = getComputedStyle(section).backgroundColor;
			let lead = root.querySelector("header p")!;
			let label = root.querySelector("header span[data-variant]")!;

			expect(contrast(getComputedStyle(lead).color, fill)).toBeGreaterThanOrEqual(4.5);
			expect(contrast(getComputedStyle(label).color, fill)).toBeGreaterThanOrEqual(4.5);
		});
	}

	test("an inverse band's lead and eyebrow read at 4.5:1, over a page's brand eyebrow", () => {
		let root = mount(
			<div style={{ "--ui-landing-eyebrow-color": "var(--ui-color-brand-600)" }}>
				{band("inverse")}
			</div>,
		);
		let fill = getComputedStyle(root.querySelector("section")!).backgroundColor;

		for (let text of root.querySelectorAll("header p, header span[data-variant]")) {
			expect(contrast(getComputedStyle(text).color, fill)).toBeGreaterThanOrEqual(4.5);
		}
	});

	test("muted copy reads at 4.5:1 on a tinted band and stays quieter than body copy", () => {
		let root = mount(
			<div style={{ backgroundColor: "var(--ui-color-neutral-100)" }}>
				<p style={{ color: "var(--ui-neutral-fg-muted)" }}>Muted</p>
				<p style={{ color: "var(--ui-neutral-fg)" }}>Body</p>
			</div>,
		);
		let [muted, body] = [...root.querySelectorAll("p")].map((p) => getComputedStyle(p).color);

		let tint = getComputedStyle(root.firstElementChild!).backgroundColor;

		expect(contrast(muted!, tint)).toBeGreaterThanOrEqual(4.5);
		expect(contrast(muted!, tint)).toBeLessThan(contrast(body!, tint));
	});

	test("themeScope gives raised surfaces and hairlines the scoped palette's hue in dark", () => {
		let warm = ramp("neutral", 55, 0.012);
		let root = mount(
			<div style={warm} mix={[themeScope()]}>
				<div data-cell style={{ backgroundColor: "var(--ui-surface-raised)" }} />
				<div
					data-expected
					style={{
						backgroundColor: `color-mix(in oklch, ${warm["--ui-color-neutral-950"]}, ${warm["--ui-color-neutral-900"]})`,
					}}
				/>
			</div>,
			720,
			"dark",
		);

		expect(getComputedStyle(root.querySelector("[data-cell]")!).backgroundColor).toBe(
			getComputedStyle(root.querySelector("[data-expected]")!).backgroundColor,
		);
	});

	test("a numbered eyebrow draws its index at full ink", () => {
		let root = mount(
			<Eyebrow variant="numbered" index="02">
				Platform
			</Eyebrow>,
		);
		let index = root.querySelector('[data-slot="eyebrow-index"]')!;

		expect(getComputedStyle(index).opacity).toBe("1");
		expect(getComputedStyle(index).color).toBe(getComputedStyle(index.parentElement!).color);
	});

	test("a pill eyebrow that wraps rounds its corners at 1rem instead of a lozenge", () => {
		let root = mount(
			<Eyebrow variant="quiet">Status pages now support custom domains for every plan</Eyebrow>,
			200,
		);
		let pill = root.querySelector("span[data-variant]")!;

		expect(pill.getBoundingClientRect().height).toBeGreaterThan(32);
		expect(getComputedStyle(pill).borderTopLeftRadius).toBe("16px");
	});

	test("band padding lands on whole pixels", () => {
		for (let width of [375, 768, 1111]) {
			let root = mount(band("plain"), width);
			let padding = Number.parseFloat(getComputedStyle(root.querySelector("section")!).paddingTop);

			expect(Number.isInteger(padding)).toBe(true);
		}
	});

	test("an inset band's copy starts on the same edge as a plain band's", () => {
		for (let width of [375, 768, 1440]) {
			let root = mount(
				<>
					{band("plain")}
					<LandingSection tone="tinted" inset>
						<LandingHeader>
							<LandingHeader.Title>Inset</LandingHeader.Title>
						</LandingHeader>
					</LandingSection>
				</>,
				width,
			);
			let [plain, inset] = [...root.querySelectorAll("h2")].map(
				(title) => title.getBoundingClientRect().left,
			);

			expect({ width, inset }).toEqual({ width, inset: expect.closeTo(plain!, 0) });
		}
	});

	test("an inset band frames the content measure instead of the viewport", () => {
		let root = mount(
			<LandingSection tone="tinted" inset>
				<LandingHeader>
					<LandingHeader.Title>Inset</LandingHeader.Title>
				</LandingHeader>
			</LandingSection>,
			1440,
		);
		let section = root.querySelector("section")!.getBoundingClientRect();

		expect(section.width).toBeLessThanOrEqual(80 * 16);
		expect(section.left - root.getBoundingClientRect().left).toBeCloseTo(
			root.getBoundingClientRect().right - section.right,
			0,
		);
	});

	test("landing CTA chrome keeps the button's own height when no CTA height is set", () => {
		let root = mount(<Button mix={[landingCtaChrome()]}>Start</Button>);

		expect(root.querySelector("button")!.getBoundingClientRect().height).toBe(40);
	});

	test("landing CTA chrome animates only colour and shadow", () => {
		let root = mount(<Button mix={[landingCtaChrome()]}>Start</Button>);

		expect(getComputedStyle(root.querySelector("button")!).transitionProperty).toBe(
			"background-color, box-shadow, color",
		);
	});

	test("the hero lead sets 16–18px on a phone and 20px wide", () => {
		let sizes = [375, 1440].map((width) => {
			let root = mount(
				<LandingHero>
					<LandingHero.Header>
						<LandingHeader.Title>Uptime</LandingHeader.Title>
						<LandingHeader.Description>Know before your users do.</LandingHeader.Description>
					</LandingHero.Header>
				</LandingHero>,
				width,
			);
			let lead = getComputedStyle(root.querySelector("p")!);
			return [Number.parseFloat(lead.fontSize), Number.parseFloat(lead.lineHeight)];
		});

		expect(sizes[0]![0]).toBeGreaterThanOrEqual(16);
		expect(sizes[0]![0]).toBeLessThanOrEqual(18);
		expect(sizes[0]![1]).toBeLessThanOrEqual(28);
		expect(sizes[1]![0]).toBeCloseTo(20, 0);
	});

	test("a page restyles CTAs, eyebrows, tints, frames and accents through tokens", () => {
		let root = mount(
			<div
				style={{
					"--ui-landing-cta-height": "48px",
					"--ui-landing-eyebrow-transform": "none",
					"--ui-landing-eyebrow-tracking": "0",
					"--ui-landing-eyebrow-font": "serif",
					"--ui-landing-band-tint": "rgb(250, 240, 220)",
					"--ui-landing-band-glow": "none",
					"--ui-landing-radius-frame": "2px",
					"--ui-landing-accent-color": "rgb(200, 0, 0)",
				}}
			>
				<Button mix={[landingCtaChrome()]}>Start</Button>
				<LandingSection tone="tinted">
					<LandingHeader>
						<LandingHeader.Eyebrow>Platform</LandingHeader.Eyebrow>
						<LandingHeader.Title>
							Know <AccentText>first</AccentText>
						</LandingHeader.Title>
					</LandingHeader>
				</LandingSection>
				<ProductFrame>
					<ProductFrame.Chrome>
						<ProductFrame.Title>App</ProductFrame.Title>
					</ProductFrame.Chrome>
					<ProductFrame.Body>
						<div>Shot</div>
					</ProductFrame.Body>
				</ProductFrame>
				<CodeStage variant="slab">
					<CodeStage.Body>let a = 1</CodeStage.Body>
				</CodeStage>
			</div>,
		);
		let label = getComputedStyle(root.querySelector("header span[data-variant]")!);
		let band = getComputedStyle(root.querySelector("section")!);

		expect(root.querySelector("button")!.getBoundingClientRect().height).toBe(48);
		expect(label.textTransform).toBe("none");
		expect(label.letterSpacing).toBe("normal");
		expect(label.fontFamily).toBe("serif");
		expect(band.backgroundColor).toBe("rgb(250, 240, 220)");
		expect(band.backgroundImage).toBe("none");
		expect(getComputedStyle(root.querySelector('[data-slot="accent-text"]')!).color).toBe(
			"rgb(200, 0, 0)",
		);
		expect(
			getComputedStyle(root.querySelector('[data-slot="product-frame"]')!).borderTopLeftRadius,
		).toBe("2px");
		expect(
			getComputedStyle(root.querySelector('[data-slot="code-stage"]')!).borderTopLeftRadius,
		).toBe("2px");
	});
});
