/**
 * What the side has, along the top: its resources and who gathers them, its people, who is idle, the time
 * and the button of the menu, where everything else about the match is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css, on } from "remix/component";

import type { Play } from "~/app/services/play/play";

import { Glyph } from "./glyph";
import { ResourceIcon } from "./resource-icon";

namespace TopBar {
	export interface Props {
		play: Play;
		/** The dialog its button opens. */
		menu: string;
	}
}

/** Renders the bar, with the resources on a line of their own on a narrow page. */
export function TopBar(handle: Handle<TopBar.Props>) {
	return () => {
		let { menu, play } = handle.props;
		let { hud, words } = play;
		let { idle, idleIcon, population, stock, time } = hud;
		return (
			<header
				mix={css({
					position: "relative",
					zIndex: "1",
					display: "flex",
					alignItems: "center",
					gap: "clamp(8px, 2vw, 22px)",
					minBlockSize: "42px",
					"@media (max-width: 640px)": { flexWrap: "wrap", rowGap: "0", paddingBlock: "4px" },
					paddingInline: "12px 6px",
					background:
						"linear-gradient(color-mix(in srgb, var(--panel) 90%, var(--ink)), var(--panel))",
					borderBlockEnd: "2px solid color-mix(in srgb, var(--accent) 45%, var(--panel))",
					boxShadow: "0 2px 10px rgb(0 0 0 / 0.45)",
					fontSize: "15px",
					fontVariantNumeric: "tabular-nums",
					whiteSpace: "nowrap",
					"& button": {
						display: "flex",
						alignItems: "center",
						gap: "6px",
						blockSize: "32px",
						padding: "0 10px",
						border: "0",
						borderRadius: "5px",
						background: "transparent",
						cursor: "pointer",
					},
					"& button:hover": { background: "color-mix(in srgb, var(--ink) 14%, transparent)" },
				})}
			>
				<div
					mix={css({
						display: "flex",
						alignItems: "center",
						gap: "clamp(8px, 2vw, 22px)",
						"@media (max-width: 640px)": { flex: "1 0 100%", justifyContent: "space-between" },
					})}
				>
					{stock.map(({ amount, color, icon, id, name, workers }) => (
						<span
							key={id}
							role="img"
							aria-label={`${name}: ${amount}. ${workers} ${words.workers}`}
							title={`${name} · ${workers} ${words.workers}`}
							mix={css({ display: "flex", alignItems: "center", gap: "6px" })}
						>
							<ResourceIcon color={color} icon={icon} size={34} />
							<strong mix={css({ minInlineSize: "4ch" })}>{amount}</strong>
							<small
								style={{ visibility: workers === 0 ? "hidden" : "visible" }}
								mix={css({
									minInlineSize: "2ch",
									paddingInline: "4px",
									borderRadius: "4px",
									background: "rgb(0 0 0 / 0.35)",
									fontSize: "11px",
									textAlign: "center",
									"@media (max-width: 720px)": { display: "none" },
								})}
							>
								{workers}
							</small>
						</span>
					))}
				</div>
				<span
					role="img"
					aria-label={`${words.population}: ${population.used}/${population.room}`}
					title={words.population}
					style={{ color: population.isFull ? "#ff8a75" : "inherit" }}
					mix={css({ display: "flex", alignItems: "center", gap: "6px" })}
				>
					<Glyph sign="people" size={20} />
					<strong>
						{population.used}/{population.room}
					</strong>
				</span>
				<span
					mix={css({
						marginInlineStart: "auto",
						opacity: "0.75",
					})}
				>
					{time}
				</span>
				{idle === 0 ? null : (
					<button
						type="button"
						aria-label={`${words.idle}: ${idle}`}
						title={words.idle}
						mix={[css({ color: "var(--accent)" }), on("click", () => play.nextIdle())]}
					>
						<ResourceIcon color="var(--accent)" icon={idleIcon} size={34} />
						<strong>{idle}</strong>
					</button>
				)}
				<button type="button" command="show-modal" commandfor={menu} aria-label={words.menu}>
					<Glyph sign="menu" size={22} />
				</button>
			</header>
		);
	};
}
