/**
 * The choices of a new character, one line for each, with everything there is to pick in sight. They
 * are native radio buttons, so the keyboard, a gamepad and a screen reader all work the same way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { css, ref } from "remix/component";

import type { Dye, Hairstyle, Look } from "~/app/services/game/look";
import type { Outfit } from "~/resources/art/hero";

import { DYES, EYES, HAIR_COLORS, HAIRSTYLES, SKINS } from "~/app/services/game/look";
import { NARROW, SIDEWAYS } from "~/app/services/play/page";
import { DYE_TONES, heroFrames, heroPalette, SWATCHES } from "~/resources/art/hero";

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
		/** Whether the screen opens with the focus here, on the value picked. */
		autofocus?: boolean;
		/** Whether its name goes beside the list on a phone held sideways. */
		isBeside?: boolean;
	}
}

/** How wide the names are beside their lists, with the pointer. */
const BESIDE = 86;

/** One list of choices. Its change event bubbles with the field's name and the value picked. */
function Choice(handle: Handle<Choice.Props>) {
	return () => {
		let { autofocus = false, isBeside = false, label, name, options, value } = handle.props;
		return (
			<fieldset
				aria-label={label}
				data-beside={isBeside ? "" : undefined}
				mix={css({
					minInlineSize: "0",
					margin: "0",
					padding: `${px(1)} ${px(4)} ${px(3)}`,
					border: "0",
					color: INK.quiet,
					"&:focus-within": { color: "#ffffff", background: INK.row },
					"&:focus-within [data-pointer]": { visibility: "visible" },
					[NARROW]: { paddingBlockEnd: px(1) },
					[SIDEWAYS]: { "&[data-beside]": { display: "flex", paddingBlock: px(1) } },
				})}
			>
				<div
					aria-hidden="true"
					mix={css({
						display: "flex",
						[SIDEWAYS]: {
							"[data-beside] > &": {
								flex: "none",
								flexWrap: "wrap",
								alignContent: "center",
								inlineSize: px(BESIDE),
								"& > [data-pointer]": { blockSize: "0" },
							},
						},
					})}
				>
					<Pointer />
					<span mix={css({ flex: "1" })}>{label}</span>
					<span
						mix={css({
							color: INK.gold,
							[SIDEWAYS]: {
								"[data-beside] &": {
									boxSizing: "border-box",
									inlineSize: "100%",
									paddingInlineStart: px(POINTER_WIDTH),
								},
							},
						})}
					>
						{options.find((option) => option.value === value)?.name}
					</span>
				</div>
				<div
					mix={css({
						display: "flex",
						flexWrap: "wrap",
						gap: px(2),
						marginBlockStart: px(1),
						marginInlineStart: px(POINTER_WIDTH),
						[SIDEWAYS]: { "[data-beside] > &": { flex: "1", alignSelf: "center", margin: "0" } },
					})}
				>
					{options.map((option) => (
						<label
							key={option.value}
							title={option.name}
							mix={css({
								position: "relative",
								alignContent: "center",
								minBlockSize: "var(--swatch, 0px)",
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
								autofocus={autofocus && option.value === value}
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
					blockSize: `max(${px(8)}, var(--swatch, 0px))`,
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

namespace Head {
	export interface Props {
		hair: Hairstyle;
		look: Look;
	}
}

/** The character's head with a hairstyle, in the colors picked so far. */
function Head(handle: Handle<Head.Props>) {
	let canvas: HTMLCanvasElement | null = null;

	/** Draws it from the same grid the game walks around with, from its first row with hair. */
	function paint(): void {
		let context = canvas?.getContext("2d");
		if (context === undefined || context === null) return;
		let look = { ...handle.props.look, hair: handle.props.hair };
		let grid = heroFrames(look, OUTFIT).walk.down[0]!;
		let palette = heroPalette(look, OUTFIT);
		let size = HEAD.width / grid[0]!.length;
		let first = grid.findIndex((row) => /[^.]/.test(row));
		context.clearRect(0, 0, HEAD.width, HEAD.height);
		for (let [y, row] of grid.slice(first).entries()) {
			for (let [x, key] of Array.from(row).entries()) {
				let color = palette[key];
				if (color === undefined) continue;
				context.fillStyle = color;
				context.fillRect(x * size, y * size + 1, size, size);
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
				style={{ inlineSize: px(HEAD.width), blockSize: px(HEAD.height) }}
				mix={[
					css({ display: "block", imageRendering: "pixelated" }),
					ref((node: HTMLCanvasElement) => {
						canvas = node;
						paint();
					}),
				]}
			/>
		);
	};
}

/**
 * The look with one field changed, from the name and value of the radio button picked. The first
 * armor comes painted in the color of the clothes it covers.
 */
export function pickLook(look: Look, name: string, value: string): Look {
	if (!(name in look)) return look;
	let next = { ...look, [name]: value };
	return name === "cloth" ? { ...next, paint: next.cloth } : next;
}

/** The swatch of a dye: its cloth, and its detail when it is a pair. */
function dyeSwatch(dye: Dye): RemixNode {
	let { detail, tones } = DYE_TONES[dye];
	return <Swatch color={tones[1]} detail={detail?.[0]} width={8} />;
}

namespace LookEditor {
	export interface Props {
		look: Look;
		t: I18n["t"];
	}
}

/** Shows every choice. */
export function LookEditor(handle: Handle<LookEditor.Props>) {
	return () => {
		let { look, t } = handle.props;
		return (
			<div mix={css({ display: "grid" })}>
				<Choice
					name="hair"
					isBeside
					autofocus
					label={t("look.hair")}
					value={look.hair}
					options={HAIRSTYLES.map((hair) => ({
						value: hair,
						name: t(`look.hairstyles.${hair}`),
						drawing: <Head hair={hair} look={look} />,
					}))}
				/>
				<Choice
					name="hairColor"
					isBeside
					label={t("look.hairColor")}
					value={look.hairColor}
					options={HAIR_COLORS.map((color) => ({
						value: color,
						name: t(`look.hairColors.${color}`),
						drawing: <Swatch color={SWATCHES.hairColor(color)} width={18} />,
					}))}
				/>
				<Choice
					name="skin"
					isBeside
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
					isBeside
					label={t("look.eyes")}
					value={look.eyes}
					options={EYES.map((eyes) => ({
						value: eyes,
						name: t(`look.eyeColors.${eyes}`),
						drawing: <Swatch color={SWATCHES.eyes(eyes)} width={18} />,
					}))}
				/>
				<Choice
					name="cloth"
					isBeside
					label={t("look.cloth")}
					value={look.cloth}
					options={DYES.map((dye) => ({
						value: dye,
						name: t(`look.dyes.${dye}`),
						drawing: dyeSwatch(dye),
					}))}
				/>
			</div>
		);
	};
}
