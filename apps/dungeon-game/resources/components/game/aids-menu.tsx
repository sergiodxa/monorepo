/**
 * The window of the aids, opened from the options: what makes the game easier for whoever wants it, off
 * until then, with a line that says what each one does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Aids } from "~/app/services/game/engine";
import type { WarningColor, WordSize } from "~/app/services/play/options";

import { WARNING_COLORS, WORD_SIZES } from "~/app/services/play/options";
import { atMost, SIDEWAYS } from "~/app/services/play/page";

import { ChoiceRow } from "./choice-row";
import { GameDialog } from "./game-dialog";
import { Choice, Menu, POINTER_WIDTH } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";

/** How wide the names of the aids are. */
const NAMES = 116;

namespace AidsMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		aids: Aids;
		words: WordSize;
		colors: WarningColor;
	}
}

/** Shows the window. The page listens to the changes of its rows as to any other option. */
export function AidsMenu(handle: Handle<AidsMenu.Props>) {
	return () => {
		let { aids, colors, id, t, words } = handle.props;
		return (
			<GameDialog id={id} labelledby={`${id}-title`}>
				<Panel>
					<div mix={css({ inlineSize: atMost(206), [SIDEWAYS]: { inlineSize: atMost(400) } })}>
						<Heading id={`${id}-title`}>{t("aids.title")}</Heading>
						<div
							mix={css({
								marginBlock: `${px(3)} ${px(5)}`,
								marginInline: px(4),
								[SIDEWAYS]: { display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: px(14) },
							})}
						>
							{(["warnings", "fires"] as const).map((name) => (
								<div key={name} mix={css({ marginBlockEnd: px(4) })}>
									<ChoiceRow
										name={name}
										label={t(`aids.${name}`)}
										width={NAMES}
										value={aids[name] ? "on" : "off"}
										choices={[
											{ value: "on", text: t("options.on") },
											{ value: "off", text: t("options.off") },
										]}
									/>
									<p mix={css({ margin: `0 0 0 ${px(POINTER_WIDTH)}`, color: INK.quiet })}>
										{t(`aids.about.${name}`)}
									</p>
								</div>
							))}
							{[
								{ name: "words" as const, value: words, all: WORD_SIZES },
								{ name: "colors" as const, value: colors, all: WARNING_COLORS },
							].map(({ all, name, value }) => (
								<div key={name} mix={css({ marginBlockEnd: px(4) })}>
									<ChoiceRow
										name={name}
										label={t(`aids.${name}`)}
										value={value}
										choices={all.map((one) => ({ value: one, text: t(`aids.choices.${one}`) }))}
									/>
									<p mix={css({ margin: `0 0 0 ${px(POINTER_WIDTH)}`, color: INK.quiet })}>
										{t(`aids.about.${name}`)}
									</p>
								</div>
							))}
						</div>
						<Menu>
							<Choice closes={id}>{t("options.back")}</Choice>
						</Menu>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
