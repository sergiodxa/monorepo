/**
 * The éter of the core, the number everything in the game is paid with and what adventurers come to drain.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Play } from "~/app/services/play/play";

import { Sign } from "./sign";
import { Unseen } from "./unseen";

namespace EtherGauge {
	export interface Props {
		play: Play;
	}
}

/** Renders the éter against what the core holds, and the ánimas that bring more. */
export function EtherGauge(handle: Handle<EtherGauge.Props>) {
	return () => {
		let { arriving, art, words, world } = handle.props.play;
		let ether = Math.floor(world.ether);
		let share = world.capacity === 0 ? 0 : Math.min(1, world.ether / world.capacity);
		return (
			<div
				mix={css({
					display: "grid",
					gap: "4px",
					justifyItems: "center",
					"@media (max-width: 900px)": { justifyItems: "start" },
				})}
			>
				<div
					role="meter"
					aria-label={words.ether}
					aria-valuemin={0}
					aria-valuemax={world.capacity}
					aria-valuenow={ether}
					title={words.ether}
					mix={css({
						display: "flex",
						alignItems: "center",
						gap: "8px",
						padding: "6px 14px 6px 10px",
						borderRadius: "10px",
						border: "1px solid var(--line)",
						background: "var(--panel)",
						pointerEvents: "auto",
					})}
				>
					<Sign art={art} id="ether" />
					<div
						mix={css({
							display: "grid",
							gap: "4px",
							inlineSize: "190px",
						})}
					>
						<p
							mix={css({
								display: "flex",
								alignItems: "baseline",
								justifyContent: "space-between",
								margin: "0",
								lineHeight: "1",
								fontVariantNumeric: "tabular-nums",
								color: "var(--faint)",
								"& strong": { fontSize: "22px", color: "var(--ether)" },
							})}
						>
							<strong>{ether}</strong>
							{world.capacity}
						</p>
						<div
							mix={css({
								blockSize: "6px",
								borderRadius: "3px",
								overflow: "hidden",
								background: "rgb(127 245 236 / 0.14)",
							})}
						>
							<div
								style={{ inlineSize: `${share * 100}%` }}
								mix={css({ blockSize: "100%", background: "var(--ether)" })}
							/>
						</div>
					</div>
				</div>
				{arriving.souls === 0 ? null : (
					<p
						title={words.arriving(arriving.souls, arriving.ether)}
						mix={css({
							display: "flex",
							alignItems: "center",
							gap: "8px",
							margin: "0",
							padding: "3px 12px",
							borderRadius: "10px",
							background: "var(--panel)",
							pointerEvents: "auto",
							fontVariantNumeric: "tabular-nums",
						})}
					>
						<Sign art={art} id="anima" />
						{arriving.souls > 1 ? <span>×{arriving.souls}</span> : null}
						<strong mix={css({ color: "var(--ether)" })}>+{arriving.ether}</strong>
						<Unseen>{words.arriving(arriving.souls, arriving.ether)}</Unseen>
					</p>
				)}
			</div>
		);
	};
}
