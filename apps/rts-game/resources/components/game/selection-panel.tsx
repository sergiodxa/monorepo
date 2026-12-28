/**
 * What is picked: one thing with everything about it and what it is making, or a picture of each.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props } from "remix/component";

import { css, on } from "remix/component";

import type { Portrait, Subject } from "~/app/services/play/hud";
import type { Play } from "~/app/services/play/play";

import { lifeColor } from "~/app/services/play/scene";

import { Picture } from "./picture";

/** What a caller adds to a button. */
type ButtonMix = Props<"button">["mix"];

namespace SelectionPanel {
	export interface Props {
		play: Play;
	}
}

/** Renders the panel, with a hint when nothing is picked. */
export function SelectionPanel(handle: Handle<SelectionPanel.Props>) {
	return () => {
		let { play } = handle.props;
		let { group, queue, subject } = play.hud;
		if (subject === null && group.length === 0) {
			return (
				<p mix={css({ margin: "auto", padding: "8px", textAlign: "center", opacity: "0.55" })}>
					{play.words.nothing}
				</p>
			);
		}
		return (
			<div
				mix={css({
					minInlineSize: "0",
					flex: "0 1 620px",
					display: "grid",
					alignContent: "start",
					gap: "8px",
				})}
			>
				{subject === null ? null : <About subject={subject} />}
				{group.length === 0 ? null : (
					<ul
						mix={css({
							display: "flex",
							flexWrap: "wrap",
							gap: "4px",
							margin: "0",
							padding: "0",
							listStyle: "none",
							maxBlockSize: "138px",
							overflow: "auto",
						})}
					>
						{group.map((item) => (
							<PortraitButton
								key={item.id}
								item={item}
								verb={play.words.select}
								mix={on("click", () => {
									let entity = play.world.entities.get(item.id);
									if (entity !== undefined) play.selection.pick([entity]);
									play.refresh();
								})}
							/>
						))}
					</ul>
				)}
				{queue.length === 0 ? null : (
					<ul
						mix={css({
							display: "flex",
							flexWrap: "wrap",
							gap: "4px",
							margin: "0",
							padding: "0",
							listStyle: "none",
							maxBlockSize: "138px",
							overflow: "auto",
						})}
					>
						{queue.map((item) => (
							<PortraitButton
								key={item.id}
								item={item}
								verb={play.words.cancel}
								mix={on("click", () => play.cancelAt(item.id))}
							/>
						))}
					</ul>
				)}
			</div>
		);
	};
}

namespace About {
	export interface Props {
		subject: Subject;
	}
}

/** Renders everything about one thing. */
function About(handle: Handle<About.Props>) {
	return () => {
		let { about, color, facts, gauges, icon, name, owner, warning } = handle.props.subject;
		return (
			<div mix={css({ display: "grid", gridTemplateColumns: "86px 1fr", gap: "12px" })}>
				<div
					style={{ borderColor: color }}
					mix={css({
						inlineSize: "82px",
						blockSize: "82px",
						borderRadius: "6px",
						border: "2px solid",
						background: "rgb(0 0 0 / 0.22)",
					})}
				>
					<Picture icon={icon} name={name} />
				</div>
				<div mix={css({ minInlineSize: "0", display: "grid", gap: "4px" })}>
					<span>
						<strong mix={css({ fontSize: "16px" })}>{name}</strong>
						{owner === null ? null : <span mix={css({ opacity: "0.7" })}> · {owner}</span>}
					</span>
					{gauges.map(({ kind, most, name: gauge, now }) => (
						<div key={kind} mix={css({ display: "flex", gap: "8px", alignItems: "center" })}>
							<div
								role="meter"
								aria-label={gauge}
								aria-valuenow={now}
								aria-valuemin={0}
								aria-valuemax={most}
								mix={css({
									flex: "1",
									blockSize: "7px",
									borderRadius: "4px",
									overflow: "hidden",
									background: "rgb(0 0 0 / 0.45)",
								})}
							>
								<div
									style={{
										inlineSize: `${(now / most) * 100}%`,
										background: gaugeColor(kind, now / most),
									}}
									mix={css({ blockSize: "100%" })}
								/>
							</div>
							<small mix={css({ minInlineSize: "72px", fontVariantNumeric: "tabular-nums" })}>
								{now}/{most}
							</small>
						</div>
					))}
					{facts.length === 0 ? null : (
						<span
							mix={css({ display: "flex", flexWrap: "wrap", gap: "2px 14px", fontSize: "13px" })}
						>
							{facts.map(({ name: fact, value }) => (
								<span key={fact}>
									<span mix={css({ opacity: "0.7" })}>{fact}</span> {value}
								</span>
							))}
						</span>
					)}
					{warning === null ? null : <span mix={css({ color: "#ffb35c" })}>{warning}</span>}
					<small mix={css({ opacity: "0.7" })}>{about}</small>
				</div>
			</div>
		);
	};
}

/** The color of a gauge. */
function gaugeColor(kind: Subject["gauges"][number]["kind"], share: number): string {
	if (kind === "life") return lifeColor(share);
	return kind === "shield" ? "#6fd6f2" : "#ffffff";
}

namespace PortraitButton {
	export interface Props {
		item: Portrait;
		/** What pressing it does, for who cannot see it. */
		verb: string;
		mix: ButtonMix;
	}
}

/** Renders one of a row, with a bar for its life or for how far along it is. */
function PortraitButton(handle: Handle<PortraitButton.Props>) {
	return () => {
		let { item, mix, verb } = handle.props;
		return (
			<li>
				<button
					type="button"
					aria-label={`${verb}: ${item.name}`}
					title={item.name}
					mix={[
						css({
							inlineSize: "40px",
							blockSize: "44px",
							padding: "0",
							border: "0",
							borderRadius: "4px",
							overflow: "hidden",
							display: "grid",
							gridTemplateRows: "1fr 4px",
							background: "rgb(0 0 0 / 0.28)",
							cursor: "pointer",
						}),
						mix,
					]}
				>
					<span mix={css({ display: "block", blockSize: "40px" })}>
						<Picture icon={item.icon} name={item.name} />
					</span>
					<span style={{ inlineSize: `${item.share * 100}%`, background: lifeColor(item.share) }} />
				</button>
			</li>
		);
	};
}
