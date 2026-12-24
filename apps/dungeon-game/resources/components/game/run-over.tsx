/**
 * The end of a playthrough with only one life: how deep it got, and the number of the dungeon, which is
 * the way back to the grave.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Ending } from "~/app/services/play/run";

import { atMost } from "~/app/services/play/page";

import { GameDialog } from "./game-dialog";
import { Choice, Menu } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";

namespace RunOver {
	export interface Props {
		id: string;
		t: I18n["t"];
		ending: Ending;
	}
}

/** Shows the end. The page answers the `again` intent, and any other choice goes to the title. */
export function RunOver(handle: Handle<RunOver.Props>) {
	return () => {
		let { ending, id, t } = handle.props;
		let { day, floor, hasGrave, seed } = ending;
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-note`} covers>
				<Panel>
					<div mix={css({ inlineSize: atMost(236) })}>
						<Heading id={`${id}-title`}>{t("world.over.title")}</Heading>
						<div id={`${id}-note`}>
							<p mix={css({ margin: `${px(4)} 0 0` })}>
								{t("story.hardcore.over", { floor, day })}
							</p>
							{hasGrave ? (
								<p mix={css({ margin: `${px(6)} 0 0`, color: INK.quiet })}>
									{t("story.hardcore.overNote")}
								</p>
							) : null}
							<p mix={css({ margin: `${px(6)} 0 ${px(8)}`, color: INK.gold })}>
								{t("world.over.dungeon", { number: `${seed}` })}
							</p>
						</div>
						<Menu>
							<Choice intent="back" autofocus>
								{t("world.over.leave")}
							</Choice>
							<Choice intent="again">{t("story.hardcore.again")}</Choice>
						</Menu>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
