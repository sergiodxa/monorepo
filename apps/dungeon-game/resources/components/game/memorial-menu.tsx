/**
 * The memorial on the wall of the church: everyone who had only one life and lost it in this browser, from
 * the last one, and all that is remembered of the one the pointer is on. A grave from before
 * the memorial says only what it knows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Departed } from "~/app/services/game/world/memorial";
import type { Arms, HeroPictures } from "~/resources/art/artwork";

import { blowText } from "~/app/services/play/memorial-words";
import { atMost, NARROW, SAFE, SIDEWAYS } from "~/app/services/play/page";

import { Figure } from "./figure";
import { GameDialog } from "./game-dialog";
import { Choice, Menu, Pointer } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { PixelIcon, px } from "./pixel-icon";

/** What the window takes besides the names: its frame and its title, and on a narrow page all the rest. */
const AROUND = { wide: 40, narrow: 172 } as const;

/** A headstone, for somebody whose look nobody kept. */
const STONE = {
	grid: [
		"...ooooooo...",
		"..olllllllo..",
		".olmmmmmmmdo.",
		".olmmdddmmdo.",
		".olmmmmmmmdo.",
		".olmdddddmdo.",
		".olmmmmmmmdo.",
		".olmmdddmmdo.",
		".olmmmmmmmdo.",
		".olmmmmmmmdo.",
		"ooooooooooooo",
		"oggggggggggdo",
		"ooooooooooooo",
	],
	palette: { o: "#0a0818", l: "#aeb4d8", m: "#7c84b4", d: "#4c5488", g: "#3c5c48" },
} as const;

/** The name of the god somebody prayed to, or that they had none. */
function godName(t: I18n["t"], { god }: Departed): string {
	return god === null ? t("games.godless") : t(`gods.${god}.name`);
}

namespace Name {
	export interface Props {
		t: I18n["t"];
		departed: Departed;
		autofocus: boolean;
	}
}

/** One of the names, with enough to tell it from the others. The pointer on it is what chooses it. */
function Name(handle: Handle<Name.Props>) {
	return () => {
		let { autofocus, departed, t } = handle.props;
		let { day, floor, level, run } = departed;
		return (
			<button
				type="button"
				name="departed"
				value={run}
				autofocus={autofocus}
				mix={css({
					display: "flex",
					alignItems: "center",
					minBlockSize: "var(--finger, 0px)",
					margin: "0",
					padding: `${px(2)} ${px(4)}`,
					border: "0",
					background: "none",
					color: INK.text,
					textAlign: "start",
					cursor: "pointer",
					"&:focus": { outline: "none", color: "#ffffff", background: INK.row },
					"&:focus > [data-pointer]": { visibility: "visible" },
				})}
			>
				<Pointer />
				<span mix={css({ flex: "1", minInlineSize: "0" })}>
					<span mix={css({ display: "flex", justifyContent: "space-between", gap: px(8) })}>
						<span>{t("story.memorial.floor", { floor })}</span>
						{level === null ? null : <span>{t("growth.level", { level })}</span>}
					</span>
					<span
						mix={css({
							display: "flex",
							justifyContent: "space-between",
							gap: px(8),
							color: INK.quiet,
						})}
					>
						<span>{godName(t, departed)}</span>
						<span>{t("games.day", { day })}</span>
					</span>
				</span>
			</button>
		);
	};
}

namespace Fact {
	export interface Props {
		name: string;
		children: string;
	}
}

/** One thing remembered of somebody. */
function Fact(handle: Handle<Fact.Props>) {
	return () => (
		<div mix={css({ display: "flex", flexWrap: "wrap", columnGap: px(6) })}>
			<dt mix={css({ color: INK.quiet })}>{handle.props.name}</dt>
			<dd mix={css({ margin: "0" })}>{handle.props.children}</dd>
		</div>
	);
}

namespace Life {
	export interface Props {
		t: I18n["t"];
		departed: Departed;
		pictures: HeroPictures | null;
		arms: Arms | null;
	}
}

/** Somebody as they were when they fell, and what is known of their life. */
function Life(handle: Handle<Life.Props>) {
	return () => {
		let { arms, departed, pictures, t } = handle.props;
		let { blow, day, deepest, floor, gear, level, look, seed } = departed;
		return (
			<div
				mix={css({
					display: "flex",
					gap: px(8),
					"--figure-scale": "1.5",
					[NARROW]: { "--figure-scale": "1" },
					[SIDEWAYS]: { "--figure-scale": "1" },
				})}
			>
				<div
					mix={css({
						display: "grid",
						placeContent: "center",
						flex: "none",
						alignSelf: "start",
						inlineSize: `calc(${px(40)} * var(--figure-scale))`,
						blockSize: `calc(${px(56)} * var(--figure-scale))`,
						background: INK.well,
						outline: `${px(1)} solid ${INK.seam}`,
					})}
				>
					{look === null ? (
						<span
							mix={css({ scale: "2", [NARROW]: { scale: "1.5" }, [SIDEWAYS]: { scale: "1.5" } })}
						>
							<PixelIcon grid={STONE.grid} palette={STONE.palette} />
						</span>
					) : (
						pictures !== null && (
							<Figure
								pictures={pictures}
								held={arms !== null && gear !== null ? { arms, gear } : undefined}
								scale={1}
							/>
						)
					)}
				</div>
				<div mix={css({ flex: "1", minInlineSize: "0" })}>
					<h3 mix={css({ margin: "0", font: "inherit", color: INK.gold })}>
						{level === null ? t("story.memorial.grave") : t("growth.level", { level })}
					</h3>
					<dl mix={css({ margin: `${px(3)} 0 0` })}>
						<Fact name={t("story.memorial.god")}>{godName(t, departed)}</Fact>
						{deepest === null ? null : (
							<Fact name={t("story.memorial.reached")}>{`${deepest}`}</Fact>
						)}
						<Fact name={t("story.memorial.fell")}>{`${floor}`}</Fact>
						<Fact name={t("story.memorial.lived")}>{`${day}`}</Fact>
						{blow === null ? null : (
							<Fact name={t("story.memorial.blow")}>{blowText(t, blow)}</Fact>
						)}
						<Fact name={t("story.memorial.dungeon")}>{`${seed}`}</Fact>
					</dl>
					{look === null ? (
						<p mix={css({ margin: `${px(4)} 0 0`, color: INK.quiet })}>{t("story.memorial.old")}</p>
					) : null}
				</div>
			</div>
		);
	};
}

namespace MemorialMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		/** Everyone remembered, from the last one who fell. */
		entries: ReadonlyArray<Departed>;
		/** Whoever the pointer was on last. */
		chosen: Departed | null;
		/** The drawings of the one chosen, or null while they are drawn. */
		pictures: HeroPictures | null;
		arms: Arms | null;
	}
}

/**
 * Shows the names beside the life of one of them, or under it on a narrow page. The page answers the pointer
 * moving to a name, and `back` steps away from the wall.
 */
export function MemorialMenu(handle: Handle<MemorialMenu.Props>) {
	return () => {
		let { arms, chosen, entries, id, pictures, t } = handle.props;
		let isEmpty = entries.length === 0;
		let page = `100dvh - ${SAFE.top} - ${SAFE.bottom}`;
		return (
			<GameDialog
				id={id}
				labelledby={`${id}-title`}
				describedby={isEmpty ? `${id}-note` : undefined}
			>
				<Panel>
					<div
						mix={css({ inlineSize: atMost(290), [NARROW]: { inlineSize: atMost(206) } })}
						style={isEmpty ? { inlineSize: atMost(212) } : {}}
					>
						<Heading id={`${id}-title`}>{t("story.memorial.title")}</Heading>
						{isEmpty ? (
							<>
								<p id={`${id}-note`} mix={css({ margin: `${px(5)} 0 ${px(7)}` })}>
									{t("story.memorial.empty")}
								</p>
								<Menu>
									<Choice intent="back" autofocus>
										{t("story.memorial.back")}
									</Choice>
								</Menu>
							</>
						) : (
							<div
								data-grid
								mix={css({
									display: "grid",
									gridTemplateColumns: `${px(122)} minmax(0, 1fr)`,
									gridTemplateRows: "minmax(0, 1fr) auto",
									columnGap: px(10),
									marginBlockStart: px(5),
									[NARROW]: { gridTemplateColumns: "minmax(0, 1fr)", gridTemplateRows: "none" },
								})}
							>
								<div
									mix={css({
										gridRow: "1 / span 2",
										blockSize: `min(${px(160)}, calc(${page} - ${px(AROUND.wide)}))`,
										marginInlineStart: px(-4),
										overflowY: "auto",
										overscrollBehavior: "contain",
										touchAction: "pan-y",
										scrollbarWidth: "none",
										[NARROW]: {
											gridRow: "2",
											blockSize: `min(${px(130)}, calc(${page} - ${px(AROUND.narrow)} - var(--finger, 0px)))`,
											marginInlineEnd: px(-4),
										},
									})}
								>
									<Menu>
										{entries.map((departed, index) => (
											<Name key={departed.run} t={t} departed={departed} autofocus={index === 0} />
										))}
									</Menu>
								</div>
								<div
									aria-live="polite"
									mix={css({
										[NARROW]: { gridRow: "1", minBlockSize: px(98), marginBlockEnd: px(5) },
									})}
								>
									{chosen === null ? null : (
										<Life t={t} departed={chosen} pictures={pictures} arms={arms} />
									)}
								</div>
								<div mix={css({ marginInline: px(-4) })}>
									<Menu>
										<Choice intent="back">{t("story.memorial.back")}</Choice>
									</Menu>
								</div>
							</div>
						)}
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
