/**
 * The build bar: a fixed set of buttons, however much there is to build. Traps, rooms and monsters open their
 * options in a row over it, and the player's favorite monsters are always at hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

import type { Play } from "~/app/services/play/play";
import type { ToolId } from "~/app/services/play/tools";

import {
	CATEGORIES,
	categoryOf,
	FAVORITE_KEYS,
	FIXED,
	orderOf,
	ROW_KEYS,
	rowIdOf,
} from "~/app/services/play/tools";

import { BuildRow } from "./build-row";
import { ToolButton } from "./tool-button";

namespace Palette {
	export interface Props {
		play: Play;
	}
}

/** What a button says of itself. */
interface Told {
	name: string;
	about: string;
}

/** Renders the bar, its rows, and what the button under the pointer is for. */
export function Palette(handle: Handle<Palette.Props>) {
	let pointed: Told | null = null;

	/** Answers the function that says which button is explained. */
	function pointAt(told: Told): (isPointed: boolean) => void {
		return (isPointed) => {
			if (!isPointed && pointed?.name !== told.name) return;
			pointed = isPointed ? told : null;
			void handle.update();
		};
	}

	/** Draws the button of a tool that is always on the bar. */
	function toolProps(tool: ToolId, hotkey: string) {
		let { play } = handle.props;
		let { art, simulation, words, world } = play;
		let told = words.tools[tool];
		let cost = Math.round(simulation.cost(orderOf(tool, world.entrance)));
		return {
			art,
			sign: tool,
			label: cost > 0 ? `${told.name}, ${cost} ${words.ether.toLowerCase()}` : told.name,
			hotkey,
			cost,
			isDear: cost > world.ether,
			isOn: play.tool === tool,
			press: () => play.hold(tool),
			point: pointAt(told),
		};
	}

	return () => {
		let { play } = handle.props;
		let { art, favorites, row, tool, words } = play;
		let held = tool === null ? null : categoryOf(tool);
		let told = pointed ?? (tool === null ? null : words.tools[tool]);
		return (
			<div mix={css({ display: "grid", gap: "6px", justifyItems: "center" })}>
				{told === null || row !== null ? null : (
					<p
						role="status"
						mix={css({
							margin: "0",
							padding: "5px 12px",
							border: "1px solid var(--line)",
							borderRadius: "8px",
							background: "var(--panel)",
							textAlign: "center",
							color: "var(--faint)",
							"& strong": { color: "var(--ink)" },
						})}
					>
						<strong>{told.name}</strong> · {told.about}
					</p>
				)}
				<div
					role="toolbar"
					aria-label={words.palette}
					mix={css({
						display: "flex",
						gap: "11px",
						maxInlineSize: "100%",
						boxSizing: "border-box",
						overflowX: "auto",
						padding: "4px",
						border: "1px solid var(--line)",
						borderRadius: "12px",
						background: "var(--panel)",
						pointerEvents: "auto",
					})}
				>
					<Group>
						<ToolButton {...toolProps("dig", FIXED.dig)} />
						<ToolButton {...toolProps("fill", FIXED.fill)} />
					</Group>
					<Group>
						{CATEGORIES.map((category) => {
							let { name } = words.rows[category];
							let inHand = held === category ? tool : null;
							return (
								<ToolButton
									key={category}
									art={art}
									sign={inHand ?? category}
									label={inHand === null ? name : `${name}: ${words.tools[inHand].name}`}
									hotkey={ROW_KEYS[category]}
									isOn={inHand !== null}
									opens={rowIdOf(category)}
									point={pointAt(words.rows[category])}
								/>
							);
						})}
					</Group>
					<Group>
						{favorites.places.map((species, place) => {
							let hotkey = FAVORITE_KEYS[place]!;
							if (species !== null) {
								return <ToolButton key={place} {...toolProps(species, hotkey)} />;
							}
							return (
								<ToolButton
									key={`free-${place}`}
									art={art}
									sign={null}
									label={words.favorites.empty.name}
									hotkey={hotkey}
									opens={rowIdOf("monsters")}
									point={pointAt(words.favorites.empty)}
								/>
							);
						})}
					</Group>
					<Group>
						<ToolButton {...toolProps("remove", FIXED.remove)} />
					</Group>
				</div>
				{CATEGORIES.map((category) => (
					<BuildRow key={category} play={play} category={category} />
				))}
			</div>
		);
	};
}

namespace Group {
	export interface Props {
		children: RemixNode;
	}
}

/** Renders buttons that go together, set apart from the others. */
function Group(handle: Handle<Group.Props>) {
	return () => (
		<div mix={css({ display: "flex", flex: "none", gap: "3px" })}>{handle.props.children}</div>
	);
}
