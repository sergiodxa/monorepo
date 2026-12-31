/**
 * The options of a character's look, each as a drawing: the ones of a part of a new character, where moving
 * tries them on and pressing keeps one, and the colors armor can be painted in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Bitmap } from "@sdxc/pixel-art/bitmap";
import type { Handle } from "remix/component";

import { css, on, ref } from "remix/component";

import type { Dye, Look } from "~/app/services/game/look";
import type { LookPart } from "~/app/services/play/look-parts";
import type { Outfit } from "~/resources/art/hero";

import {
	BEARDS,
	DYES,
	EYES,
	FACES,
	HAIR_COLORS,
	HAIRSTYLES,
	MARKS,
	showsStreak,
	SKINS,
} from "~/app/services/game/look";
import { isSameLook, pickLook } from "~/app/services/play/look-parts";
import { NARROW, SIDEWAYS } from "~/app/services/play/page";
import { DYE_TONES, heroPoses, SWATCHES } from "~/resources/art/hero";
import { KEEPER } from "~/resources/art/keeper";
import { KEPT } from "~/resources/art/menus/kept";

import { Check } from "./check";
import { Choice, Pointer, POINTER_WIDTH } from "./menu";
import { INK } from "./panel";
import { PixelIcon, px } from "./pixel-icon";

namespace Swatch {
	export interface Props {
		color: string;
		/** The second color of a pair, on the right. */
		detail?: string | undefined;
	}
}

/** One color, or two side by side, over all of the place it is in. */
function Swatch(handle: Handle<Swatch.Props>) {
	return () => {
		let { color, detail } = handle.props;
		return (
			<span
				style={{ background: color }}
				mix={css({ display: "flex", flex: "1", justifyContent: "end", alignSelf: "stretch" })}
			>
				{detail === undefined ? null : (
					<span style={{ background: detail }} mix={css({ inlineSize: "37.5%" })} />
				)}
			</span>
		);
	};
}

/** The colors of a dye: its cloth, and its detail when it is a pair. */
function dyeColors(dye: Dye): Swatch.Props {
	let { detail, tones } = DYE_TONES[dye];
	return { color: tones[1], detail: detail?.[0] };
}

namespace PaintChoice {
	export interface Props {
		label: string;
		value: Dye | null;
		t: I18n["t"];
	}
}

/**
 * The colors armor can be painted in, the same ones the clothes come in. They are native radio buttons
 * called `paint`, whose change event bubbles with the color picked.
 */
export function PaintChoice(handle: Handle<PaintChoice.Props>) {
	return () => {
		let { label, t, value } = handle.props;
		return (
			<fieldset
				aria-label={label}
				mix={css({
					minInlineSize: "0",
					margin: "0",
					padding: `${px(1)} ${px(4)} ${px(3)}`,
					border: "0",
					color: INK.quiet,
					"&:focus-within": { color: "#ffffff", background: INK.row },
					"&:focus-within [data-pointer]": { visibility: "visible" },
					[NARROW]: { paddingBlockEnd: px(1) },
					[SIDEWAYS]: { paddingBlock: `0 ${px(1)}` },
				})}
			>
				<div aria-hidden="true" mix={css({ display: "flex" })}>
					<Pointer />
					<span mix={css({ flex: "1" })}>{label}</span>
					<span mix={css({ color: INK.gold })}>
						{value === null ? null : t(`look.dyes.${value}`)}
					</span>
				</div>
				<div
					mix={css({
						display: "flex",
						flexWrap: "wrap",
						gap: px(2),
						marginBlockStart: px(1),
						marginInlineStart: px(POINTER_WIDTH),
					})}
				>
					{DYES.map((dye) => (
						<label
							key={dye}
							title={t(`look.dyes.${dye}`)}
							mix={css({
								position: "relative",
								display: "flex",
								inlineSize: `max(${px(8)}, var(--swatch, 0px))`,
								blockSize: `max(${px(8)}, var(--swatch, 0px))`,
								cursor: "pointer",
								outline: `${px(1)} solid ${INK.seam}`,
								"&:has(:checked)": { outlineColor: "#ffffff", zIndex: "1" },
							})}
						>
							<input
								type="radio"
								name="paint"
								value={dye}
								checked={dye === value}
								aria-label={t(`look.dyes.${dye}`)}
								mix={css({
									position: "absolute",
									inset: px(-1),
									inlineSize: `calc(100% + ${px(2)})`,
									blockSize: `calc(100% + ${px(2)})`,
									margin: "0",
									opacity: "0",
									cursor: "pointer",
								})}
							/>
							<Swatch {...dyeColors(dye)} />
						</label>
					))}
				</div>
			</fieldset>
		);
	};
}

/** What the head of each hairstyle is drawn wearing, the same clothes as the game's start. */
const OUTFIT: Outfit = { head: null, body: "leather", feet: "leather" };

/** The size of the drawing of a head, in the pixels of the finest art. */
const HEAD = { width: 32, height: 26 } as const;

/** The first row drawn of a head whose beard matters more than the top of its hair. */
const LOW = 3;

namespace Head {
	export interface Props {
		look: Look;
		/** Whether it shows the chin and what hangs from it, instead of the top of the hair. */
		isLow?: boolean;
	}
}

/** The first row of a figure with something in it, which is the top of its hair. */
function topOf(figure: Bitmap): number {
	for (let y = 0; y < figure.height; y++) {
		for (let x = 0; x < figure.width; x++) if (figure.get(x, y) !== null) return y;
	}
	return 0;
}

/** The head of a character, in the colors picked so far. */
function Head(handle: Handle<Head.Props>) {
	let canvas: HTMLCanvasElement | null = null;
	/** The look on the canvas, since drawing it again would only take time from the frame. */
	let drawn: Look | null = null;

	/** Draws it from the same bitmap the game walks around with. */
	function paint(): void {
		let context = canvas?.getContext("2d");
		if (context === undefined || context === null) return;
		let { isLow = false, look } = handle.props;
		let figure = heroPoses(look, OUTFIT).walk.down[0]!;
		let size = HEAD.width / figure.width;
		let first = isLow ? LOW : topOf(figure);
		context.clearRect(0, 0, HEAD.width, HEAD.height);
		for (let y = first; y < figure.height; y++) {
			for (let x = 0; x < figure.width; x++) {
				let color = figure.get(x, y);
				if (color === null) continue;
				context.fillStyle = figure.colors[color]!;
				context.fillRect(x * size, (y - first) * size, size, size);
			}
		}
	}

	return () => {
		handle.queueTask(() => {
			let { look } = handle.props;
			if (drawn !== null && isSameLook(drawn, look)) return;
			drawn = look;
			paint();
		});
		return (
			<canvas
				width={HEAD.width}
				height={HEAD.height}
				aria-hidden="true"
				mix={[
					css({
						display: "block",
						inlineSize: "100%",
						aspectRatio: `${HEAD.width} / ${HEAD.height}`,
						imageRendering: "pixelated",
					}),
					ref((node: HTMLCanvasElement) => {
						canvas = node;
						KEEPER.view(node, paint);
					}),
				]}
			/>
		);
	};
}

/** The values each part offers, in the order they are shown. */
const VALUES = {
	hair: HAIRSTYLES,
	hairColor: HAIR_COLORS,
	skin: SKINS,
	face: FACES,
	eyes: EYES,
	beard: BEARDS,
	mark: MARKS,
	cloth: DYES,
} as const satisfies Record<LookPart, ReadonlyArray<string>>;

/** What a player reads for each value of a part. */
const NAMES = {
	hair: "look.hairstyles",
	hairColor: "look.hairColors",
	skin: "look.skins",
	face: "look.faces",
	eyes: "look.eyeColors",
	beard: "look.beards",
	mark: "look.marks",
	cloth: "look.dyes",
} as const satisfies Record<LookPart, string>;

/** The name of what a look has in a part. */
export function optionName(t: I18n["t"], look: Look, part: LookPart): string {
	return t(`${NAMES[part]}.${look[part]}` as "look.hairstyles.tousled");
}

/** The colors a look has in a part, or null for a part that is not about color. */
function colorsOf(look: Look, part: LookPart): Swatch.Props | null {
	if (part === "hairColor") return { color: SWATCHES.hairColor(look.hairColor) };
	if (part === "skin") return { color: SWATCHES.skin(look.skin) };
	if (part === "eyes") return { color: SWATCHES.eyes(look.eyes) };
	return part === "cloth" ? dyeColors(look.cloth) : null;
}

namespace PartSwatch {
	export interface Props {
		look: Look;
		part: LookPart;
	}
}

/** The color a look has in a part, for the end of its row. The parts without a color show nothing. */
export function PartSwatch(handle: Handle<PartSwatch.Props>) {
	return () => {
		let colors = colorsOf(handle.props.look, handle.props.part);
		if (colors === null) return null;
		return (
			<span
				mix={css({
					display: "flex",
					flex: "none",
					inlineSize: px(15),
					blockSize: px(8),
					marginInlineStart: "auto",
					outline: `${px(1)} solid ${INK.seam}`,
				})}
			>
				<Swatch {...colors} />
			</span>
		);
	};
}

/**
 * How wide an option is, in steps of the 16 pixels of a figure so each one of a head is whole. Under a finger
 * every one is more than what it needs.
 */
const OPTION_WIDTH = { wide: `round(down, ${px(27)}, 16px)`, phone: "64px", low: "48px" } as const;

/** The styles of the shortest phones held sideways, where smaller options save a row. */
const SHORT = "@media (width >= 500px) and (height < 360px)";

/** What the button of an option says to the page, which reads the part and the value from it. */
export const KEEP_INTENT = "look-keep";

/** What the button that goes back to the list says to the page. */
export const LIST_INTENT = "look-list";

namespace Options {
	export interface Props {
		/** The look the player keeps, which every option is drawn with. */
		look: Look;
		part: LookPart;
		/** Whether the pointer is here, which lets the keyboard in on the option in use. */
		isOpen: boolean;
		t: I18n["t"];
	}
}

/** Every option of a part. The focus only tries one on, and pressing it is what checks it. */
function Options(handle: Handle<Options.Props>) {
	return () => {
		let { isOpen, look, part, t } = handle.props;
		return (
			<div
				role="radiogroup"
				aria-label={t(`look.${part}`)}
				mix={css({
					display: "grid",
					gridTemplateColumns: "repeat(auto-fill, var(--option))",
					gap: px(4),
					padding: px(1),
					"--option": OPTION_WIDTH.wide,
					[NARROW]: { "--option": OPTION_WIDTH.phone, gap: px(2) },
					[SIDEWAYS]: { "--option": OPTION_WIDTH.phone, gap: px(2) },
					[SHORT]: { "--option": OPTION_WIDTH.low },
				})}
			>
				{VALUES[part].map((value) => {
					let worn = pickLook(look, part, value);
					let colors = colorsOf(worn, part);
					let isKept = look[part] === value;
					let name = optionName(t, worn, part);
					return (
						<button
							key={value}
							type="button"
							role="radio"
							name="intent"
							value={KEEP_INTENT}
							data-part={part}
							data-value={value}
							aria-checked={isKept ? "true" : "false"}
							aria-label={name}
							title={name}
							tabindex={isOpen && isKept ? 0 : -1}
							mix={css({
								position: "relative",
								display: "flex",
								alignItems: "center",
								minBlockSize: `max(${px(15)}, var(--finger, 0px))`,
								margin: "0",
								padding: "0",
								border: "0",
								background: INK.window,
								cursor: "pointer",
								outline: `${px(1)} solid ${INK.seam}`,
								"&:focus": { outlineColor: "#ffffff", zIndex: "1" },
							})}
						>
							{colors === null ? (
								<Head look={worn} isLow={part !== "hair"} />
							) : (
								<Swatch {...colors} />
							)}
							{isKept ? (
								<span
									mix={css({
										position: "absolute",
										insetInlineEnd: "0",
										insetBlockEnd: "0",
										background: INK.seam,
									})}
								>
									<PixelIcon bitmap={KEPT} />
								</span>
							) : null}
						</button>
					);
				})}
			</div>
		);
	};
}

/** What is on or off in a look, any of it with any other. */
function Extras(handle: Handle<{ look: Look; t: I18n["t"] }>) {
	return () => {
		let { look, t } = handle.props;
		let hasStreak = showsStreak(look);
		return (
			<div
				mix={css({
					marginBlockStart: px(4),
					"& [data-pointer]": { display: "none" },
					"& label": { minInlineSize: "var(--finger, 0px)" },
					[SIDEWAYS]: { display: "flex", flexWrap: "wrap", marginBlockStart: px(2) },
				})}
			>
				<Check name="earrings" isOn={look.earrings}>
					{t("look.earrings")}
				</Check>
				<Check name="pointedEars" isOn={look.pointedEars}>
					{t("look.pointedEars")}
				</Check>
				<Check name="streak" isOn={look.streak && hasStreak} isIdle={!hasStreak}>
					{t(hasStreak ? "look.streak" : "look.noStreak")}
				</Check>
			</div>
		);
	};
}

namespace LookOptions {
	export interface Props extends Options.Props {
		id: string;
		/** The look with the option under the frame in it, or null while it is on none. */
		tried: Look | null;
	}
}

/** Moves the frame to the option a mouse is over, once the pointer is here. */
function follow(event: PointerEvent): void {
	if (event.pointerType !== "mouse" || !(event.target instanceof Element)) return;
	let option = event.target.closest<HTMLElement>("[data-part]");
	if (option !== document.activeElement) option?.focus();
}

/** Takes the frame back to the option in use when the mouse leaves, so nothing is left tried on. */
function settle({ currentTarget, pointerType }: PointerEvent): void {
	if (pointerType !== "mouse" || !(currentTarget instanceof Element)) return;
	if (document.activeElement?.closest("[data-part]") === null) return;
	currentTarget.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
}

/**
 * Shows the options of a part, with the name of the one under the frame. They are dimmed until the pointer
 * is among them. On a phone they take the place of the list, with a button that brings it back.
 */
export function LookOptions(handle: Handle<LookOptions.Props>) {
	return () => {
		let { id, isOpen, look, part, t, tried } = handle.props;
		return (
			<div
				id={id}
				data-grid
				data-resting={isOpen ? undefined : ""}
				style={{
					outlineColor: isOpen ? "#fff4b8" : INK.seam,
					color: isOpen ? "#ffffff" : INK.quiet,
				}}
				mix={[
					css({
						boxSizing: "border-box",
						blockSize: "100%",
						padding: `${px(4)} ${px(5)}`,
						background: INK.well,
						outlineStyle: "solid",
						outlineWidth: px(1),
						[NARROW]: { padding: px(2) },
						[SIDEWAYS]: { padding: px(2) },
					}),
					on<HTMLDivElement, "pointermove">("pointermove", (event) => {
						if (handle.props.isOpen) follow(event);
					}),
					on<HTMLDivElement, "pointerleave">("pointerleave", (event) => {
						if (handle.props.isOpen) settle(event);
					}),
				]}
			>
				<div
					mix={css({
						display: "flex",
						flexWrap: "wrap",
						alignItems: "center",
						columnGap: px(8),
						marginBlockEnd: px(3),
						[SIDEWAYS]: { marginBlockEnd: px(1) },
					})}
				>
					<div
						mix={css({
							display: "none",
							"& [data-pointer]": { visibility: "visible" },
							"& [data-pointer] > svg": { scale: "-1 1" },
							[NARROW]: { display: "block", inlineSize: "100%" },
							[SIDEWAYS]: { display: "block" },
						})}
					>
						<Choice intent={LIST_INTENT}>{t("create.list")}</Choice>
					</div>
					<span aria-hidden="true">{t(`look.${part}`)}</span>
					<span aria-hidden="true" mix={css({ marginInlineStart: "auto", color: INK.gold })}>
						{optionName(t, tried ?? look, part)}
					</span>
				</div>
				<div style={{ opacity: isOpen ? 1 : 0.6 }}>
					<Options key={part} look={look} part={part} isOpen={isOpen} t={t} />
					{part === "mark" ? <Extras look={look} t={t} /> : null}
				</div>
			</div>
		);
	};
}
