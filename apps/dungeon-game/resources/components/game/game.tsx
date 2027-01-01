/**
 * The game on the page: the canvas it is drawn on, the controls of a touch screen, the words over it
 * and every screen it can show. A new screen is a file in `screens` and a line in the list below.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { clientEntry, css, on, ref } from "remix/component";

import type { Screen } from "~/app/services/play/screen";

import { onChange, onClick, onFocus, onInput, onMouseDown } from "~/app/services/play/menu-events";
import { SAFE } from "~/app/services/play/page";
import { Play } from "~/app/services/play/play";
import { EM, FONT_FAMILY, LINE } from "~/resources/art/pixel-font";

import { Captions } from "./captions";
import { DefeatBanner } from "./defeat";
import { ErrandLine } from "./errand";
import { GaugePanel } from "./gauge-panel";
import { MissionLine } from "./mission-line";
import { Notice } from "./notice";
import { px } from "./pixel-icon";
import { AIDS_SCREEN } from "./screens/aids";
import { ARRIVAL_SCREEN } from "./screens/arrival";
import { BARBER_SCREEN } from "./screens/barber";
import { BESTIARY_SCREEN } from "./screens/bestiary";
import { BLESSING_SCREEN } from "./screens/blessing";
import { CHEAT_FORGE_SCREEN } from "./screens/cheat-forge";
import { CHEAT_MARK_SCREEN } from "./screens/cheat-mark";
import { CHEAT_SPELLS_SCREEN } from "./screens/cheat-spells";
import { CHEATS_SCREEN } from "./screens/cheats";
import { CHEST_SCREEN } from "./screens/chest";
import { COLLECTION_SCREEN } from "./screens/collection";
import { COMPANY_SCREEN } from "./screens/company";
import { COUNTER_SCREEN } from "./screens/counter";
import { CREATION_SCREEN } from "./screens/creation";
import { ENCOUNTER_SCREEN } from "./screens/encounter";
import { FEAT_SCREEN } from "./screens/feat";
import { FILES_SCREEN } from "./screens/files";
import { GAMES_SCREEN } from "./screens/games";
import { GATE_SCREEN } from "./screens/gate";
import { GEMS_SCREEN } from "./screens/gems";
import { GIFT_SCREEN } from "./screens/gift";
import { GRIMOIRE_SCREEN } from "./screens/grimoire";
import { GROWTH_SCREEN } from "./screens/growth";
import { INVENTORY_SCREEN } from "./screens/inventory";
import { JOBS_SCREEN } from "./screens/jobs";
import { JOURNAL_SCREEN } from "./screens/journal";
import { LETTERS_SCREEN } from "./screens/letters";
import { LEVEL_SCREEN } from "./screens/level";
import { LIBRARY_SCREEN } from "./screens/library";
import { MAP_SCREEN } from "./screens/map";
import { MEETING_SCREEN } from "./screens/meeting";
import { MEMORIAL_SCREEN } from "./screens/memorial";
import { MISSION_SCREEN } from "./screens/mission";
import { NOTICES_SCREEN } from "./screens/notices";
import { OPTIONS_SCREEN } from "./screens/options";
import { PAUSE_SCREEN } from "./screens/pause";
import { RISE_SCREEN } from "./screens/rise";
import { OVER_SCREEN, RUN_SCREEN } from "./screens/run";
import { SETS_SCREEN } from "./screens/sets";
import { SKILL_SCREEN } from "./screens/skill";
import { SPELLS_SCREEN } from "./screens/spells";
import { START_SCREEN } from "./screens/start";
import { STATUE_SCREEN } from "./screens/statue";
import { STYLES_SCREEN } from "./screens/styles";
import { TITLE_SCREEN } from "./screens/title";
import { TRADE_SCREEN } from "./screens/trade";
import { WELCOME_SCREEN } from "./screens/welcome";
import { Spoken } from "./spoken";
import { TouchControls } from "./touch-controls";

/** Every screen, in the order they can cover each other: one that opens over another goes after it. */
const SCREENS: ReadonlyArray<Screen> = [
	TITLE_SCREEN,
	STYLES_SCREEN,
	PAUSE_SCREEN,
	CHEATS_SCREEN,
	CHEAT_SPELLS_SCREEN,
	CHEAT_FORGE_SCREEN,
	CHEAT_MARK_SCREEN,
	GROWTH_SCREEN,
	INVENTORY_SCREEN,
	SETS_SCREEN,
	MAP_SCREEN,
	OPTIONS_SCREEN,
	AIDS_SCREEN,
	FILES_SCREEN,
	GAMES_SCREEN,
	SPELLS_SCREEN,
	JOBS_SCREEN,
	JOURNAL_SCREEN,
	BESTIARY_SCREEN,
	OVER_SCREEN,
	ENCOUNTER_SCREEN,
	TRADE_SCREEN,
	CHEST_SCREEN,
	LIBRARY_SCREEN,
	COLLECTION_SCREEN,
	ARRIVAL_SCREEN,
	MEMORIAL_SCREEN,
	COMPANY_SCREEN,
	NOTICES_SCREEN,
	GIFT_SCREEN,
	WELCOME_SCREEN,
	MEETING_SCREEN,
	GEMS_SCREEN,
	STATUE_SCREEN,
	MISSION_SCREEN,
	FEAT_SCREEN,
	RISE_SCREEN,
	LEVEL_SCREEN,
	SKILL_SCREEN,
	GATE_SCREEN,
	GRIMOIRE_SCREEN,
	COUNTER_SCREEN,
	LETTERS_SCREEN,
	BLESSING_SCREEN,
	START_SCREEN,
	CREATION_SCREEN,
	BARBER_SCREEN,
	RUN_SCREEN,
];

namespace Game {
	export interface Props {
		title: string;
		[key: string]: string;
	}
}

/** Renders the game and runs it once the page is in a browser. */
export const Game = clientEntry(import.meta.url, function Game(handle: Handle<Game.Props>) {
	let play = new Play(handle, SCREENS);
	let { input, overlay, stage } = play;

	return () => {
		let { hasFont, status, t } = play;
		let { covered, device, mission, panel } = overlay.shown;
		return (
			<div
				mix={[
					css({
						position: "fixed",
						inset: "0",
						overflow: "hidden",
						background: "#06050f",
						color: "#f0ecff",
						fontFamily: `"${FONT_FAMILY}", monospace`,
						fontSize: px(EM),
						lineHeight: px(LINE.above + LINE.below),
						fontSynthesis: "none",
						textShadow: `${px(1)} ${px(1)} 0 #0a0818`,
						userSelect: "none",
						WebkitUserSelect: "none",
						WebkitTouchCallout: "none",
						WebkitTapHighlightColor: "transparent",
						touchAction: "pan-y",
					}),
					ref((node: HTMLDivElement, signal) => {
						stage.root = node;
						let observer = new ResizeObserver(() => {
							input.touch.clear();
							play.fit();
						});
						observer.observe(node);
						signal.addEventListener("abort", () => observer.disconnect());
					}),
					on("change", (event) => onChange(event, play)),
					on("input", (event) => onInput(event, play), true),
					on("click", (event) => onClick(event, play)),
					on("mousedown", (event) => onMouseDown(event, play)),
					on("focusin", (event) => onFocus(event, play)),
				]}
			>
				<h1
					mix={css({
						position: "absolute",
						inlineSize: "1px",
						blockSize: "1px",
						overflow: "hidden",
						clipPath: "inset(50%)",
					})}
				>
					{handle.props.title}
				</h1>
				<div
					data-stage
					style={{
						insetBlockEnd: panel === 0 ? "0" : `calc(${panel}px + ${SAFE.bottom})`,
						"--home": panel === 0 ? SAFE.bottom : "0px",
					}}
					mix={css({
						position: "absolute",
						insetBlockStart: SAFE.top,
						insetInline: `${SAFE.left} ${SAFE.right}`,
						overflow: "hidden",
					})}
				>
					<canvas
						role="img"
						aria-label="Dungeon"
						mix={[
							css({ display: "block", imageRendering: "pixelated" }),
							ref((node: HTMLCanvasElement) => {
								let status = node.parentElement?.querySelector<HTMLCanvasElement>("[data-status]");
								if (status) void play.start(node, status);
							}),
						]}
					/>
					<canvas
						data-status
						aria-hidden="true"
						mix={css({ position: "absolute", inset: "0 auto auto 0", imageRendering: "pixelated" })}
					/>
				</div>
				<TouchControls
					pad={input.touch}
					pause={t("menu.title")}
					isTouch={device === "touch"}
					onReady={(show) => (stage.showTouch = show)}
				/>
				<div
					role="status"
					hidden={!hasFont}
					mix={css({
						position: "absolute",
						insetInline: "0",
						insetBlockStart: "round(24%, 1px)",
						pointerEvents: "none",
					})}
				>
					{status === "playing" ? null : (
						<Notice>
							{status === "loading" ? t("loading") : null}
							{status === "failed" ? t("failed") : null}
						</Notice>
					)}
				</div>
				<Spoken>
					<ErrandLine t={t} errand={overlay.shown.errand} />
					{mission === null || status !== "playing" ? null : (
						<MissionLine covered={covered}>{mission}</MissionLine>
					)}
					<Captions play={play} />
				</Spoken>
				<DefeatBanner play={play} />
				<GaugePanel play={play} covered={covered} />
				{SCREENS.map(({ id, View }) => (
					<View key={id} id={id} play={play} />
				))}
			</div>
		);
	};
});
