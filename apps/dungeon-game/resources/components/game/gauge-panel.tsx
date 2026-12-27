/**
 * How well the game runs, in a few lines at the left under everything else the page shows there. Only
 * whoever entered its code sees it, and it renders apart from the page, a few times a second.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Play } from "~/app/services/play/play";

import { NARROW, SAFE } from "~/app/services/play/page";
import { STUDIO } from "~/app/services/play/render/studio";
import { EM, LINE } from "~/resources/art/pixel-font";

import { INK } from "./panel";
import { px } from "./pixel-icon";

/** The CSS pixels the pause button takes at the left of a screen held sideways. */
const PAUSE = 64;

/**
 * The pixels of the menus that stay free under the status, for what is still to be done and, on a phone
 * held upright, for the life of a boss.
 */
const FREE = { wide: 24, narrow: 42 } as const;

/** How large its letters are beside those of the menus, so it covers little of a phone. */
const SMALL = 0.6;

/** The lines of the panel, from what matters most to what only tells two reports apart. */
function linesOf({ engine, settings, stage, t, version }: Play): string[] {
	if (settings.gauge === null) return [];
	let { late, parts, rate, work } = settings.gauge.read();
	let { height, width } = stage.pixels;
	let { floor, place, room } = engine;
	return [
		t("gauge.rate", { rate: Math.round(rate) }),
		t("gauge.work", { average: work.average.toFixed(1), worst: work.worst.toFixed(1) }),
		t("gauge.parts", {
			engine: parts.engine.toFixed(1),
			drawing: parts.drawing.toFixed(1),
			rest: parts.rest.toFixed(1),
		}),
		t("gauge.late", { count: late.count, longest: Math.round(late.longest) }),
		place === "floor" ? t("gauge.place", { floor, foes: room.foes.length }) : t("gauge.outside"),
		t("gauge.sheets", { count: STUDIO.pending }),
		t("gauge.canvas", {
			width: String(width),
			height: String(height),
			density: String(Number(window.devicePixelRatio.toFixed(2))),
		}),
		version.name === null ? t("gauge.unnamed") : t("gauge.version", { name: version.name }),
	];
}

namespace GaugePanel {
	export interface Props {
		play: Play;
		/** Whether the buttons lie over the game, with the one that pauses right under the status. */
		covered: boolean;
	}
}

/** Shows the panel while it is on. A finger goes through it to the controls. */
export function GaugePanel(handle: Handle<GaugePanel.Props>) {
	return () => {
		let { covered, play } = handle.props;
		let { gauge } = play.settings;
		if (gauge === null) return null;
		gauge.onReading = () => void handle.update();
		return (
			<div
				data-gauge
				aria-hidden="true"
				style={{ insetInlineStart: `calc(${SAFE.left} + ${covered ? PAUSE : 0}px + ${px(2)})` }}
				mix={css({
					"--small": `max(1px, round(var(--pixel) * ${SMALL}, 1px))`,
					position: "absolute",
					insetBlockStart: `calc(${SAFE.top} + var(--status, 0px) + ${px(FREE.wide)})`,
					[NARROW]: {
						insetBlockStart: `calc(${SAFE.top} + var(--status, 0px) + ${px(FREE.narrow)})`,
					},
					contain: "content",
					pointerEvents: "none",
				})}
			>
				<ul
					mix={css({
						"--pixel": "var(--small)",
						margin: "0",
						padding: `${px(2)} ${px(4)}`,
						fontSize: px(EM),
						lineHeight: px(LINE.above + LINE.below),
						listStyle: "none",
						textShadow: `${px(1)} ${px(1)} 0 ${INK.seam}`,
						background: "rgb(20 24 68 / 72%)",
						whiteSpace: "nowrap",
					})}
				>
					{linesOf(play).map((line, index) => (
						<li key={index}>{line}</li>
					))}
				</ul>
			</div>
		);
	};
}
