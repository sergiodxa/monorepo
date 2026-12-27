/**
 * The choices of a new character, one part of them at a time and everything there is to pick of it in
 * sight. They are native radio buttons and checkboxes, so the keyboard, a gamepad and a screen reader
 * all work the same way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { css, ref } from "remix/component";

import type { Dye, Look } from "~/app/services/game/look";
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
import { NARROW, SIDEWAYS } from "~/app/services/play/page";
import { DYE_TONES, heroFrames, heroPalette, SWATCHES } from "~/resources/art/hero";
import { KEEPER } from "~/resources/art/keeper";

import { Check } from "./check";
import { Pointer, POINTER_WIDTH } from "./menu";
import { INK } from "./panel";
import { px } from "./pixel-icon";

/** One choice of a list: the value kept, its name, and how it is drawn. */
interface Option {
	value: string;
	name: string;
	drawing: RemixNode;
}

namespace Choice {
	export interface Props {
		name: keyof Look;
		label: string;
		options: Option[];
		value: string;
	}
}

/** One list of choices. Its change event bubbles with the field's name and the value picked. */
function Choice(handle: Handle<Choice.Props>) {
	return () => {
		let { label, name, options, value } = handle.props;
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
						{options.find((option) => option.value === value)?.name}
					</span>
				</div>
				<div
					mix={css({
						display: "flex",
						flexWrap: "wrap",
						gap: px(2),
						marginBlockStart: px(1),
						marginInlineStart: `var(--indent, ${px(POINTER_WIDTH)})`,
					})}
				>
					{options.map((option) => (
						<label
							key={option.value}
							title={option.name}
							mix={css({
								position: "relative",
								alignContent: "center",
								minBlockSize: "var(--swatch-tall, var(--swatch, 0px))",
								background: INK.well,
								cursor: "pointer",
								outline: `${px(1)} solid ${INK.seam}`,
								"&:has(:checked)": { outlineColor: "#ffffff", zIndex: "1" },
							})}
						>
							<input
								type="radio"
								name={name}
								value={option.value}
								checked={option.value === value}
								aria-label={option.name}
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
							{option.drawing}
						</label>
					))}
				</div>
			</fieldset>
		);
	};
}

namespace Swatch {
	export interface Props {
		color: string;
		/** The second color of a pair, on the right. */
		detail?: string;
		width: number;
	}
}

/** A block of one color, or of two side by side. */
function Swatch(handle: Handle<Swatch.Props>) {
	return () => {
		let { color, detail, width } = handle.props;
		return (
			<span
				style={{ inlineSize: `max(${px(width)}, var(--swatch, 0px))`, background: color }}
				mix={css({
					display: "flex",
					justifyContent: "end",
					blockSize: `max(${px(8)}, var(--swatch-tall, var(--swatch, 0px)))`,
				})}
			>
				{detail === undefined ? null : (
					<span style={{ background: detail }} mix={css({ inlineSize: "37.5%" })} />
				)}
			</span>
		);
	};
}

namespace PaintChoice {
	export interface Props {
		label: string;
		value: Dye | null;
		t: I18n["t"];
	}
}

/** The colors armor can be painted in, the same ones the clothes come in. */
export function PaintChoice(handle: Handle<PaintChoice.Props>) {
	return () => {
		let { label, t, value } = handle.props;
		return (
			<Choice
				name="paint"
				label={label}
				value={value ?? ""}
				options={DYES.map((dye) => ({
					value: dye,
					name: t(`look.dyes.${dye}`),
					drawing: dyeSwatch(dye),
				}))}
			/>
		);
	};
}

/** What the head of each hairstyle is drawn wearing, the same clothes as the game's start. */
const OUTFIT: Outfit = { head: null, body: "leather", feet: "leather" };

/** The size of the drawing of a head, in the pixels of the finest art. */
const HEAD = { width: 32, height: 26 } as const;

/**
 * How wide it is in a menu, in steps of the 16 pixels of a figure so each one is whole: as much as fits
 * six on a phone held upright and two rows of them on one held sideways, both enough for a finger.
 */
const HEAD_WIDTH = {
	wide: `round(down, ${px(24)}, 16px)`,
	narrow: `round(${px(32)}, 16px)`,
	sideways: "48px",
} as const;

/** The first row drawn of a head whose beard matters more than the top of its hair. */
const LOW = 3;

namespace Head {
	export interface Props {
		look: Look;
		/** Whether it shows the chin and what hangs from it, instead of the top of the hair. */
		isLow?: boolean;
	}
}

/** The head of a character, in the colors picked so far. */
function Head(handle: Handle<Head.Props>) {
	let canvas: HTMLCanvasElement | null = null;

	/** Draws it from the same grid the game walks around with. */
	function paint(): void {
		let context = canvas?.getContext("2d");
		if (context === undefined || context === null) return;
		let { isLow = false, look } = handle.props;
		let grid = heroFrames(look, OUTFIT).walk.down[0]!;
		let palette = heroPalette(look, OUTFIT);
		let size = HEAD.width / grid[0]!.length;
		let first = isLow ? LOW : grid.findIndex((row) => /[^.]/.test(row));
		context.clearRect(0, 0, HEAD.width, HEAD.height);
		for (let [y, row] of grid.slice(first).entries()) {
			for (let [x, key] of Array.from(row).entries()) {
				let color = palette[key];
				if (color === undefined) continue;
				context.fillStyle = color;
				context.fillRect(x * size, y * size, size, size);
			}
		}
	}

	return () => {
		handle.queueTask(paint);
		return (
			<canvas
				width={HEAD.width}
				height={HEAD.height}
				aria-hidden="true"
				mix={[
					css({
						display: "block",
						inlineSize: HEAD_WIDTH.wide,
						aspectRatio: `${HEAD.width} / ${HEAD.height}`,
						imageRendering: "pixelated",
						[NARROW]: { inlineSize: HEAD_WIDTH.narrow },
						[SIDEWAYS]: { inlineSize: HEAD_WIDTH.sideways },
					}),
					ref((node: HTMLCanvasElement) => {
						canvas = node;
						KEEPER.view(node, paint);
						paint();
					}),
				]}
			/>
		);
	};
}

/**
 * The look with one field changed, from the name and value of the control. The first armor comes painted
 * in the color of the clothes it covers.
 */
export function pickLook(look: Look, name: string, value: string | boolean): Look {
	if (!(name in look)) return look;
	let next = { ...look, [name]: value };
	return name === "cloth" ? { ...next, paint: next.cloth } : next;
}

/** The swatch of a dye: its cloth, and its detail when it is a pair. */
function dyeSwatch(dye: Dye, width = 8): RemixNode {
	let { detail, tones } = DYE_TONES[dye];
	return <Swatch color={tones[1]} detail={detail?.[0]} width={width} />;
}

/** The parts the choices are divided in. Each one fits the smallest screen without scrolling. */
export const LOOK_PARTS = ["hair", "face", "details", "cloth"] as const;

/** One of those parts. */
export type LookPart = (typeof LOOK_PARTS)[number];

namespace Part {
	export interface Props {
		look: Look;
		t: I18n["t"];
	}
}

/** The haircut and its color. */
function HairPart(handle: Handle<Part.Props>) {
	return () => {
		let { look, t } = handle.props;
		return (
			<>
				<Choice
					name="hair"
					label={t("look.hair")}
					value={look.hair}
					options={HAIRSTYLES.map((hair) => ({
						value: hair,
						name: t(`look.hairstyles.${hair}`),
						drawing: <Head look={{ ...look, hair }} />,
					}))}
				/>
				<Choice
					name="hairColor"
					label={t("look.hairColor")}
					value={look.hairColor}
					options={HAIR_COLORS.map((color) => ({
						value: color,
						name: t(`look.hairColors.${color}`),
						drawing: <Swatch color={SWATCHES.hairColor(color)} width={14} />,
					}))}
				/>
			</>
		);
	};
}

/** The face, its skin and its eyes. */
function FacePart(handle: Handle<Part.Props>) {
	return () => {
		let { look, t } = handle.props;
		return (
			<>
				<Choice
					name="face"
					label={t("look.face")}
					value={look.face}
					options={FACES.map((face) => ({
						value: face,
						name: t(`look.faces.${face}`),
						drawing: <Head look={{ ...look, face }} isLow />,
					}))}
				/>
				<Choice
					name="skin"
					label={t("look.skin")}
					value={look.skin}
					options={SKINS.map((skin) => ({
						value: skin,
						name: t(`look.skins.${skin}`),
						drawing: <Swatch color={SWATCHES.skin(skin)} width={18} />,
					}))}
				/>
				<Choice
					name="eyes"
					label={t("look.eyes")}
					value={look.eyes}
					options={EYES.map((eyes) => ({
						value: eyes,
						name: t(`look.eyeColors.${eyes}`),
						drawing: <Swatch color={SWATCHES.eyes(eyes)} width={16} />,
					}))}
				/>
			</>
		);
	};
}

/** What goes on the face and on the ears, any of it with any other. */
function DetailsPart(handle: Handle<Part.Props>) {
	return () => {
		let { look, t } = handle.props;
		let hasStreak = showsStreak(look);
		return (
			<>
				<Choice
					name="beard"
					label={t("look.beard")}
					value={look.beard}
					options={BEARDS.map((beard) => ({
						value: beard,
						name: t(`look.beards.${beard}`),
						drawing: <Head look={{ ...look, beard }} isLow />,
					}))}
				/>
				<Choice
					name="mark"
					label={t("look.mark")}
					value={look.mark}
					options={MARKS.map((mark) => ({
						value: mark,
						name: t(`look.marks.${mark}`),
						drawing: <Head look={{ ...look, mark }} isLow />,
					}))}
				/>
				<div mix={css({ [SIDEWAYS]: { display: "flex", flexWrap: "wrap" } })}>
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
			</>
		);
	};
}

/** The colors of the clothes. */
function ClothPart(handle: Handle<Part.Props>) {
	return () => {
		let { look, t } = handle.props;
		return (
			<Choice
				name="cloth"
				label={t("look.cloth")}
				value={look.cloth}
				options={DYES.map((dye) => ({
					value: dye,
					name: t(`look.dyes.${dye}`),
					drawing: dyeSwatch(dye, 26),
				}))}
			/>
		);
	};
}

const PARTS = { hair: HairPart, face: FacePart, details: DetailsPart, cloth: ClothPart } as const;

namespace LookEditor {
	export interface Props extends Part.Props {
		part: LookPart;
	}
}

/** Shows the choices of one part. */
export function LookEditor(handle: Handle<LookEditor.Props>) {
	return () => {
		let { look, part, t } = handle.props;
		let Open = PARTS[part];
		return (
			<div mix={css({ display: "grid", gap: px(2), "--indent": "0" })}>
				<Open key={part} look={look} t={t} />
			</div>
		);
	};
}
