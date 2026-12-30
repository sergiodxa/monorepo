/**
 * The Guild's counter the first time: the clerk writes the character down, and hands over the basic
 * bag, the potions and a first job that is already accepted.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Welcome } from "~/app/services/game/beginning";
import type { FoeSpecies, JobGoal } from "~/app/services/game/types";
import type { Screen, ScreenProps } from "~/app/services/play/screen";
import type { Drawing } from "~/resources/art/item";

import { BAGS } from "~/app/services/game/balance";
import { atMost, SIDEWAYS } from "~/app/services/play/page";
import { JOB_ICONS, jobName } from "~/app/services/play/trade-offers";
import { faceOf } from "~/resources/art/faces";
import { drawingOf } from "~/resources/art/icons";
import { LOOT_ICONS } from "~/resources/art/loot-icons";
import { TOUCH_ICONS } from "~/resources/art/touch";

import { FACE_ROOM, Speaking } from "../face";
import { GameDialog } from "../game-dialog";
import { Given, GIVEN_STEP } from "../given";
import { Token } from "../item-icon";
import { LateChoice } from "../late-choice";
import { Heading, INK, Panel } from "../panel";
import { px } from "../pixel-icon";

/** The key of the character's home, as tall and wide as the other icons. */
const HOME_KEY: Drawing = {
	palette: { o: "#241410", y: "#ffd35a", w: "#fff6cc", d: "#c08030" },
	grid: [
		"................",
		"..ooooo.........",
		".owyyyyo........",
		"owyooodyo.......",
		"oyo...oyo.......",
		"oyo...oyo.......",
		"oyyooodyo.......",
		".oyyyydyyo......",
		"..oooooyydo.....",
		".......oyydo....",
		"........oyydo...",
		".........oyydo..",
		"........oydyydo.",
		".........oo.odyo",
		".............oo.",
		"................",
	],
};

/** The dialog of the welcome. */
const WELCOME_ID = "welcome-window";

/** What shows beside the first job: the foe it asks for, or the drawing of its kind. */
function pictureOf(goal: JobGoal): Drawing | FoeSpecies {
	if (goal.kind === "hunt") return goal.species;
	return goal.kind === "depth" ? TOUCH_ICONS.down : drawingOf(JOB_ICONS[goal.kind], null);
}

namespace WelcomeWindow {
	export interface Props {
		id: string;
		t: I18n["t"];
		welcome: Welcome;
	}
}

/** Shows what the Guild gives, in the words of its clerk. */
export function WelcomeWindow(handle: Handle<WelcomeWindow.Props>) {
	return () => {
		let { id, t, welcome } = handle.props;
		let { isBelow = false, job, potions } = welcome;
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-says ${id}-about`}>
				<Panel voice="guild">
					<div
						mix={css({
							inlineSize: atMost(236 + FACE_ROOM),
							[SIDEWAYS]: { inlineSize: atMost(330 + FACE_ROOM) },
						})}
					>
						<Speaking face={faceOf("keeper-guild")}>
							<Heading id={`${id}-title`}>{t("trade.keepers.guild.name")}</Heading>
							<p id={`${id}-says`} mix={css({ margin: `${px(3)} 0 0` })}>
								{t(isBelow ? "beginning.below.writes" : "beginning.welcome.writes")}
							</p>
						</Speaking>
						<div id={`${id}-about`}>
							<ul
								mix={css({
									display: "grid",
									gap: px(5),
									margin: `${px(6)} 0`,
									padding: "0",
									listStyle: "none",
									[SIDEWAYS]: {
										gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
										marginBlock: px(4),
									},
								})}
							>
								<Given icon={LOOT_ICONS["bag-basic"]} name={t("trade.bags.basic")} order={0}>
									{t("beginning.welcome.bag", { count: BAGS.basic.slots })}
								</Given>
								{potions === 0 ? null : (
									<Given
										icon={drawingOf("potion", null)}
										name={t("beginning.welcome.potions", { count: potions })}
										order={1}
									>
										{t("beginning.welcome.belt")}
									</Given>
								)}
								<Given icon={pictureOf(job.goal)} name={jobName(t, job.goal)} order={2} isWide>
									<span mix={css({ display: "flex", flexWrap: "wrap", columnGap: px(8) })}>
										<span mix={css({ display: "flex", alignItems: "center", gap: px(4) })}>
											<Token of="coin" label={t("trade.coins")} />
											{job.pay}
										</span>
										<span>{t("jobs.due", { day: job.due })}</span>
									</span>
								</Given>
								<Given icon={HOME_KEY} name={t("beginning.welcome.key")} order={3} isWide>
									{t(isBelow ? "beginning.below.home" : "beginning.welcome.home")}
								</Given>
							</ul>
							<p mix={css({ margin: `0 0 ${px(5)}`, color: INK.gold })}>
								{t(isBelow ? "beginning.below.job" : "beginning.welcome.job")}
							</p>
						</div>
						<LateChoice wait={5 * GIVEN_STEP}>{t("beginning.welcome.leave")}</LateChoice>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}

/** Shows the welcome, until the character leaves the counter. */
export function WelcomeView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { welcome } = play.engine;
		return welcome === null ? null : <WelcomeWindow id={id} t={play.t} welcome={welcome} />;
	};
}

/** The welcome of the Guild. */
export const WELCOME_SCREEN: Screen = {
	id: WELCOME_ID,
	View: WelcomeView,
	isCalled: ({ engine }) => engine.welcome !== null,
	left: (play) => {
		play.engine.closeWelcome();
		void play.update();
	},
};
