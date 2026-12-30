/**
 * The choice of a god, one at a time: the scene with their statue and the character, and beside it the name,
 * the gear, the branch of magic and how hard the start is, each as a drawing with a word or two.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { css, on } from "remix/component";

import type { GodId } from "~/app/services/game/types";
import type { Artwork, HeroPictures } from "~/resources/art/artwork";
import type { Drawing } from "~/resources/art/item";
import type { Grid } from "~/resources/art/sprite";

import { GIFTS, GOD_BRANCHES } from "~/app/services/game/gifts";
import { START_LEVELS } from "~/app/services/game/gods";
import { iconFor, pieceName } from "~/app/services/play/items";
import { NARROW, SAFE, SIDEWAYS } from "~/app/services/play/page";
import { BRANCH_EMBLEMS } from "~/resources/art/spells/emblems";
import { BRANCH_LOOKS } from "~/resources/art/spells/looks/index";
import { START_LEVEL_ICONS } from "~/resources/art/start-level";

import { GameDialog } from "./game-dialog";
import { Choice, Menu } from "./menu";
import { INK, Panel } from "./panel";
import { PixelIcon, px } from "./pixel-icon";
import { StyleScene } from "./style-scene";

/** The arrow to the next style; the one to the last style is the same one turned around. */
const ARROW: Grid = [
	"oooo.......",
	"owwoo......",
	"owggoo.....",
	"oowggoo....",
	".oowggoo...",
	"..oowggoo..",
	"...oowggoo.",
	"....oowggo.",
	"...oodggoo.",
	"..oodggoo..",
	".oodggoo...",
	"oodggoo....",
	"odggoo.....",
	"oddoo......",
	"oooo.......",
];

/** The colors of the arrow. */
const ARROW_PAINT = { o: "#0a0818", w: "#fff4b8", g: "#ffdf6a", d: "#c08838" };

/** How far a finger has to go to count as a swipe, in CSS pixels. */
const SWIPE = 36;

namespace Beside {
	export interface Props {
		intent: string;
		label: string;
		/** The side it goes to. */
		by: 1 | -1;
	}
}

/** The button to one side of the row. The arrows, the shoulder buttons and the keys of the hands press it too. */
function Beside(handle: Handle<Beside.Props>) {
	return () => {
		let { by, intent, label } = handle.props;
		return (
			<button
				type="button"
				name="intent"
				value={intent}
				tabindex={-1}
				aria-label={label}
				data-beside={by}
				data-hand={by === 1 ? "right" : "left"}
				style={{ scale: by === 1 ? undefined : "-1 1" }}
				mix={css({
					display: "grid",
					placeItems: "center",
					alignSelf: "center",
					minInlineSize: "max(var(--finger, 0px), var(--pixel) * 27)",
					minBlockSize: "max(var(--finger, 0px), var(--pixel) * 27)",
					margin: "0",
					padding: "0",
					border: "0",
					background: "none",
					cursor: "pointer",
					"@media (hover: hover)": { "&:hover": { translate: `0 ${px(-1)}` } },
					"&:active": { translate: `0 ${px(1)}` },
				})}
			>
				<PixelIcon grid={ARROW} palette={ARROW_PAINT} />
			</button>
		);
	};
}

/** The mark that leaves the choice. */
const CROSS: Grid = [
	"ooo...ooo",
	"owwo.owwo",
	"ogwwowwgo",
	".oggwwgo.",
	"..owwgo..",
	".owwggwo.",
	"owwgoggwo",
	"oggo.oggo",
	"ooo...ooo",
];

namespace Gift {
	export interface Props {
		icon: Drawing;
		/** What the row tells of, for a screen reader, where the drawing alone says it. */
		about?: string;
		/** Whether the drawing is a thing the character holds, which goes in a sunken place. */
		isHeld?: boolean;
		color?: string;
		children: RemixNode;
	}
}

/** How tall a row is, around a drawing of sixteen pixels. */
const ROW = 18;

/** The most rows a god takes. Every one leaves room for them, so the arrows stay under the finger. */
const ROWS = 4;

/** One row: a drawing and its name. */
function Gift(handle: Handle<Gift.Props>) {
	return () => {
		let { about, children, color = "#ffffff", icon, isHeld = false } = handle.props;
		return (
			<li
				style={{ color }}
				mix={css({ display: "flex", alignItems: "center", gap: px(7), whiteSpace: "nowrap" })}
			>
				<span
					style={isHeld ? { background: INK.well, outline: `${px(1)} solid ${INK.seam}` } : {}}
					mix={css({ flex: "none", padding: px(1) })}
				>
					<PixelIcon grid={icon.grid} palette={icon.palette} label={about} />
				</span>
				<span mix={css({ textShadow: `${px(1)} ${px(1)} 0 ${INK.seam}` })}>{children}</span>
			</li>
		);
	};
}

namespace StyleMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		/** The god on the page. */
		god: GodId;
		artwork: Artwork | null;
		pictures: HeroPictures | null;
		/** Whether chance can choose instead of the player. */
		hasChance?: boolean;
	}
}

/** Shows a god. The page answers its intents: the two sides of the row, the choice and the way out. */
export function StyleMenu(handle: Handle<StyleMenu.Props>) {
	/** Where a finger landed, until it lifts. */
	let landed: { x: number; y: number } | null = null;

	return () => {
		let { artwork, god, hasChance = false, id, pictures, t } = handle.props;
		let { left, right } = GIFTS[god];
		let branch = GOD_BRANCHES[god];
		let level = START_LEVELS[god];
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-about`} covers>
				<div
					mix={[
						css({
							position: "relative",
							boxSizing: "border-box",
							display: "grid",
							gridTemplateColumns: `minmax(0, 1fr) ${px(172)}`,
							alignItems: "center",
							inlineSize: "100vw",
							blockSize: `calc(100dvh - ${SAFE.top} - ${SAFE.bottom})`,
							paddingInline: `${SAFE.left} calc(${SAFE.right} + ${px(10)})`,
							overflow: "hidden",
							[SIDEWAYS]: { gridTemplateColumns: `minmax(0, 1fr) ${px(192)}` },
							[NARROW]: {
								gridTemplateColumns: "minmax(0, 1fr)",
								gridTemplateRows: "minmax(0, 1fr) auto",
								paddingInline: `${SAFE.left} ${SAFE.right}`,
							},
						}),
						on("pointerdown", ({ clientX, clientY, pointerType }) => {
							landed = pointerType === "mouse" ? null : { x: clientX, y: clientY };
						}),
						on("pointercancel", () => {
							landed = null;
						}),
						on("pointerup", ({ clientX, clientY, currentTarget }) => {
							if (landed === null) return;
							let [across, down] = [clientX - landed.x, clientY - landed.y];
							landed = null;
							if (Math.abs(across) < SWIPE || Math.abs(across) < Math.abs(down)) return;
							let side = across < 0 ? 1 : -1;
							currentTarget
								.querySelector<HTMLButtonElement>(`button[data-beside="${side}"]`)
								?.click();
						}),
					]}
				>
					<StyleScene god={god} artwork={artwork} pictures={pictures} />
					<div data-scene mix={css({ alignSelf: "stretch" })} />
					<div
						mix={css({
							position: "relative",
							display: "grid",
							justifyItems: "center",
							gap: px(8),
							[SIDEWAYS]: { gap: px(4) },
							[NARROW]: { gap: px(6), paddingBlockEnd: px(8) },
						})}
					>
						<div
							mix={css({
								display: "flex",
								justifyContent: "space-between",
								alignItems: "center",
								inlineSize: "100%",
							})}
						>
							<Beside intent="style-last" label={t("fighting.last")} by={-1} />
							<h2
								id={`${id}-title`}
								aria-live="polite"
								mix={css({
									margin: "0",
									color: INK.gold,
									fontSize: "2em",
									fontWeight: "inherit",
									lineHeight: px(24),
									textShadow: `${px(1)} ${px(1)} 0 ${INK.seam}`,
									whiteSpace: "nowrap",
								})}
							>
								{t(`gods.${god}.name`)}
							</h2>
							<Beside intent="style-next" label={t("fighting.next")} by={1} />
						</div>
						<ul
							id={`${id}-about`}
							mix={css({
								display: "grid",
								alignContent: "start",
								gap: px(4),
								minBlockSize: `calc(${px(ROW)} * ${ROWS} + ${px(4)} * ${ROWS - 1})`,
								margin: "0",
								padding: "0",
								listStyle: "none",
							})}
						>
							{[right, left].map((item) =>
								item === null ? null : (
									<Gift key={item.id} icon={iconFor(item)} isHeld>
										{pieceName(t, item, null)}
									</Gift>
								),
							)}
							<Gift
								icon={BRANCH_EMBLEMS[branch]}
								about={t("fighting.magic")}
								color={BRANCH_LOOKS[branch].aim}
							>
								{t(`magic.elements.${branch}`)}
							</Gift>
							<Gift icon={START_LEVEL_ICONS[level]} about={t("fighting.start")}>
								{t(`fighting.levels.${level}`)}
							</Gift>
						</ul>
						<Panel snug>
							<Menu>
								<Choice intent="style-ask" autofocus>
									{t("fighting.choose")}
								</Choice>
								{hasChance ? <Choice intent="style-chance">{t("fighting.chance")}</Choice> : null}
							</Menu>
						</Panel>
					</div>
					<button
						type="button"
						name="intent"
						value="style-leave"
						aria-label={t("fighting.leave")}
						mix={css({
							position: "absolute",
							insetBlockStart: px(2),
							insetInlineStart: `calc(${SAFE.left} + ${px(2)})`,
							display: "grid",
							placeItems: "center",
							minInlineSize: "max(var(--finger, 0px), var(--pixel) * 21)",
							minBlockSize: "max(var(--finger, 0px), var(--pixel) * 21)",
							margin: "0",
							padding: "0",
							border: "0",
							background: "none",
							cursor: "pointer",
							"&:focus": { outline: "none", background: INK.row },
						})}
					>
						<PixelIcon grid={CROSS} palette={ARROW_PAINT} />
					</button>
				</div>
			</GameDialog>
		);
	};
}
