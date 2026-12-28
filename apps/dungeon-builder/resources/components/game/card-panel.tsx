/**
 * The panel of whatever was clicked: what it is, how it is doing, and what can be done with it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css, on } from "remix/component";

import type { Play } from "~/app/services/play/play";
import type { Action } from "~/app/services/play/selection";
import type { IconId } from "~/resources/art/types";

import { Sign } from "./sign";

namespace CardPanel {
	export interface Props {
		play: Play;
	}
}

/** What each thing that can be done shows. */
const SIGNS: Record<Action["id"], IconId> = { store: "chest", melt: "ether", remove: "remove" };

/** Renders the panel, or nothing when nothing is selected. */
export function CardPanel(handle: Handle<CardPanel.Props>) {
	return () => {
		let { play } = handle.props;
		let { art, card, words } = play;
		if (card === null) return null;
		let { about, actions, doing, facts, health, kind, leads, progress, sign, title } = card;
		return (
			<section
				aria-label={title}
				mix={css({
					position: "relative",
					inlineSize: "min(260px, 60vw)",
					boxSizing: "border-box",
					display: "grid",
					gap: "8px",
					padding: "12px 14px",
					border: "1px solid var(--line)",
					borderRadius: "10px",
					background: "var(--panel)",
					pointerEvents: "auto",
					"& p": { margin: "0" },
				})}
			>
				<button
					type="button"
					aria-label={words.close}
					mix={[
						css({
							position: "absolute",
							insetBlockStart: "6px",
							insetInlineEnd: "6px",
							inlineSize: "28px",
							blockSize: "28px",
							"@media (pointer: coarse)": { inlineSize: "44px", blockSize: "44px" },
							border: "0",
							borderRadius: "6px",
							background: "transparent",
							color: "var(--faint)",
							"&:hover": { color: "var(--ink)" },
						}),
						on("click", () => {
							play.selected = null;
							play.refresh();
						}),
					]}
				>
					✕
				</button>
				<header
					mix={css({
						display: "flex",
						alignItems: "center",
						gap: "10px",
						paddingInlineEnd: "26px",
					})}
				>
					<Sign art={art} id={sign} scale={3} />
					<div>
						<h2 mix={css({ margin: "0", fontSize: "16px" })}>
							{title}
							{kind === null ? null : (
								<span mix={css({ fontWeight: "400", color: "var(--faint)" })}> · {kind}</span>
							)}
						</h2>
						{doing === null ? null : <p>{doing}</p>}
					</div>
				</header>
				{progress === null ? null : (
					<div
						aria-hidden="true"
						mix={css({
							blockSize: "5px",
							borderRadius: "3px",
							overflow: "hidden",
							background: "rgb(255 255 255 / 0.12)",
						})}
					>
						<div
							style={{ inlineSize: `${progress * 100}%` }}
							mix={css({ blockSize: "100%", background: "#9ff08a" })}
						/>
					</div>
				)}
				{health === null ? null : (
					<HealthBar name={words.facts.health} now={health.now} most={health.most} />
				)}
				{facts.length === 0 ? null : (
					<dl
						mix={css({
							display: "grid",
							gridTemplateColumns: "1fr auto",
							gap: "2px 12px",
							margin: "0",
							"& dt": { color: "var(--faint)" },
							"& dd": { margin: "0", textAlign: "end", fontVariantNumeric: "tabular-nums" },
						})}
					>
						{facts.flatMap(({ name, value }) => [
							<dt key={`${name} name`}>{name}</dt>,
							<dd key={`${name} value`}>{value}</dd>,
						])}
					</dl>
				)}
				{about === null ? null : (
					<p mix={css({ fontSize: "13px", color: "var(--faint)" })}>{about}</p>
				)}
				{leads === null ? null : (
					<button
						type="button"
						mix={[
							css({
								display: "flex",
								alignItems: "center",
								gap: "8px",
								padding: "4px 10px 4px 6px",
								textAlign: "start",
								"@media (pointer: coarse)": { minBlockSize: "44px" },
								border: "1px solid var(--line)",
								borderRadius: "8px",
								background: "rgb(255 255 255 / 0.05)",
								"&:hover": { background: "rgb(255 255 255 / 0.12)" },
							}),
							on("click", () => play.goTo(leads.at)),
						]}
					>
						<Sign art={art} id="floors" />
						{words.floors.goTo(leads.number)}
					</button>
				)}
				{actions.map(({ gives, id, name, order, refusal }) => (
					<button
						key={id}
						type="button"
						disabled={refusal !== null}
						title={refusal === null ? undefined : words.refusals[refusal]}
						mix={[
							css({
								display: "flex",
								alignItems: "center",
								gap: "8px",
								padding: "4px 10px 4px 6px",
								textAlign: "start",
								"@media (pointer: coarse)": { minBlockSize: "44px" },
								border: "1px solid var(--line)",
								borderRadius: "8px",
								background: "rgb(255 255 255 / 0.05)",
								"&:hover": { background: "rgb(255 255 255 / 0.12)" },
								"&:disabled": { opacity: "0.45", cursor: "not-allowed" },
							}),
							on("click", () => {
								play.give(order);
								play.refresh();
							}),
						]}
					>
						<Sign art={art} id={SIGNS[id]} />
						<span mix={css({ flex: "1" })}>{name}</span>
						{gives === 0 ? null : <span mix={css({ color: "var(--ether)" })}>+{gives}</span>}
					</button>
				))}
			</section>
		);
	};
}

namespace HealthBar {
	export interface Props {
		name: string;
		now: number;
		most: number;
	}
}

/** Renders how much health is left, as a bar with its numbers. */
function HealthBar(handle: Handle<HealthBar.Props>) {
	return () => {
		let { most, name, now } = handle.props;
		let left = Math.max(0, Math.ceil(now));
		return (
			<div
				role="meter"
				aria-label={name}
				aria-valuemin={0}
				aria-valuemax={Math.round(most)}
				aria-valuenow={left}
				mix={css({ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px" })}
			>
				<span
					mix={css({
						flex: "1",
						blockSize: "7px",
						borderRadius: "4px",
						overflow: "hidden",
						background: "rgb(255 255 255 / 0.12)",
					})}
				>
					<span
						style={{ inlineSize: `${Math.min(1, left / Math.max(1, most)) * 100}%` }}
						mix={css({ display: "block", blockSize: "100%", background: "#e8705c" })}
					/>
				</span>
				<span mix={css({ fontVariantNumeric: "tabular-nums" })}>
					{left} / {Math.round(most)}
				</span>
			</div>
		);
	};
}
