/**
 * The choice of a way to fight, one style at a time: the scene of the god who gives it, and beside it the
 * name of the style, what a playthrough begins with and what makes it different. All of it fits in a page.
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

import { FIGHTING_STYLES, STYLE_ORDER } from "~/app/services/game/fighting-styles";
import { GIFTS, GOD_BRANCHES } from "~/app/services/game/gifts";
import { GOD_ATTRIBUTES, hardStartOf } from "~/app/services/game/gods";
import { iconFor, itemName } from "~/app/services/play/items";
import { spellName } from "~/app/services/play/magic-texts";
import { NARROW, SAFE, SIDEWAYS } from "~/app/services/play/page";
import { SPELL_ICONS } from "~/resources/art/spells/looks/index";

import { RISE, RISE_PAINT } from "./attribute-letters";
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
					minBlockSize: "max(var(--finger, 0px), var(--pixel) * 60)",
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

namespace Start {
	export interface Props {
		icon: Drawing;
		children: RemixNode;
	}
}

/** One of the things the style begins with. */
function Start(handle: Handle<Start.Props>) {
	return () => {
		let { children, icon } = handle.props;
		return (
			<li mix={css({ display: "flex", alignItems: "center", gap: px(6) })}>
				<span
					mix={css({
						flex: "none",
						padding: px(1),
						background: INK.well,
						outline: `${px(1)} solid ${INK.seam}`,
					})}
				>
					<PixelIcon grid={icon.grid} palette={icon.palette} />
				</span>
				<span mix={css({ color: "#ffffff" })}>{children}</span>
			</li>
		);
	};
}

namespace StyleMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		/** The god whose style is on the page. */
		god: GodId;
		artwork: Artwork | null;
		pictures: HeroPictures | null;
	}
}

/** Shows a style. The page answers its intents: the two sides of the row, the choice and the way out. */
export function StyleMenu(handle: Handle<StyleMenu.Props>) {
	/** Where a finger landed, until it lifts. */
	let landed: { x: number; y: number } | null = null;

	return () => {
		let { artwork, god, id, pictures, t } = handle.props;
		let { left, right, spells } = GIFTS[god];
		let hard = hardStartOf(god);
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-about`} covers>
				<div
					mix={[
						css({
							position: "relative",
							boxSizing: "border-box",
							display: "grid",
							gridTemplateColumns: `minmax(0, 1fr) ${px(224)}`,
							alignItems: "center",
							inlineSize: "100vw",
							blockSize: `calc(100dvh - ${SAFE.top} - ${SAFE.bottom})`,
							paddingInline: `${SAFE.left} calc(${SAFE.right} + ${px(6)})`,
							overflow: "hidden",
							[SIDEWAYS]: { gridTemplateColumns: `minmax(0, 1fr) ${px(286)}` },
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
					<div
						data-scene
						mix={css({
							position: "relative",
							alignSelf: "stretch",
							display: "flex",
							justifyContent: "space-between",
						})}
					>
						<Beside intent="style-last" label={t("fighting.last")} by={-1} />
						<Beside intent="style-next" label={t("fighting.next")} by={1} />
					</div>
					<div mix={css({ position: "relative", [NARROW]: { marginInline: px(2) } })}>
						<Panel>
							<div aria-live="polite">
								<p
									mix={css({
										display: "flex",
										justifyContent: "space-between",
										margin: "0",
										color: INK.quiet,
									})}
								>
									<span>{t(`fighting.ranges.${FIGHTING_STYLES[god]}`)}</span>
									<span>
										{t("fighting.place", {
											at: STYLE_ORDER.indexOf(god) + 1,
											count: STYLE_ORDER.length,
										})}
									</span>
								</p>
								<h2
									id={`${id}-title`}
									mix={css({
										margin: `${px(1)} 0 0`,
										color: INK.gold,
										fontSize: "2em",
										fontWeight: "inherit",
										lineHeight: px(20),
										whiteSpace: "nowrap",
										[SIDEWAYS]: { marginBlockStart: "0" },
									})}
								>
									{t(`fighting.names.${god}`)}
								</h2>
								<div id={`${id}-about`}>
									<p mix={css({ margin: "0" })}>
										{t("fighting.gift", { god: t(`gods.${god}.name`) })}
									</p>
									<ul
										mix={css({
											display: "grid",
											gap: px(3),
											margin: `${px(5)} 0`,
											padding: "0",
											listStyle: "none",
											[SIDEWAYS]: { marginBlock: px(3), gridTemplateColumns: "auto auto" },
										})}
									>
										{[right, left].map((item) =>
											item === null ? null : (
												<Start key={item.id} icon={iconFor(item)}>
													{itemName(t, item)}
												</Start>
											),
										)}
										{spells.map((spell) => (
											<Start key={spell} icon={SPELL_ICONS[spell]}>
												{spellName(t, spell)}
											</Start>
										))}
									</ul>
									<p mix={css({ margin: "0" })}>{t(`gods.${god}.blessing`)}</p>
									<dl
										mix={css({
											display: "grid",
											gridTemplateColumns: "auto 1fr",
											columnGap: px(6),
											margin: `${px(5)} 0`,
											[SIDEWAYS]: { marginBlock: px(2) },
										})}
									>
										<dt mix={css({ color: INK.quiet })}>{t("fighting.magic")}</dt>
										<dd mix={css({ margin: "0" })}>{t(`magic.elements.${GOD_BRANCHES[god]}`)}</dd>
										<dt mix={css({ color: INK.quiet })}>{t("gods.grows")}</dt>
										<dd
											mix={css({
												display: "flex",
												alignItems: "center",
												gap: px(4),
												margin: "0",
												color: INK.rise,
											})}
										>
											{t(`attributes.${GOD_ATTRIBUTES[god]}`)}
											<PixelIcon grid={RISE} palette={RISE_PAINT} />
										</dd>
									</dl>
									{hard === null ? null : (
										<p
											mix={css({
												margin: `0 0 ${px(5)}`,
												color: INK.gold,
												[SIDEWAYS]: { marginBlockEnd: px(2) },
											})}
										>
											{t(`gods.hard.${hard}`)}
										</p>
									)}
								</div>
							</div>
							<div mix={css({ "--columns": "1fr 1fr" })}>
								<Menu>
									<Choice intent="style-ask" autofocus>
										{t("fighting.choose")}
									</Choice>
									<Choice intent="style-leave">{t("fighting.leave")}</Choice>
								</Menu>
							</div>
						</Panel>
					</div>
				</div>
			</GameDialog>
		);
	};
}
