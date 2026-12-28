/**
 * The options of a kind of building, in a row over the bar. Choosing one closes the row and leaves it in the
 * hand. Each monster can be pinned to the bar from here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { attrs, css, on, ref } from "remix/component";

import type { SpeciesId } from "~/app/services/game/types";
import type { Play } from "~/app/services/play/play";
import type { Category, ToolId } from "~/app/services/play/tools";

import { NUMBERED, optionsOf, orderOf, rowIdOf } from "~/app/services/play/tools";

import { PinButton } from "./pin-button";
import { Sign } from "./sign";
import { ToolButton } from "./tool-button";

namespace BuildRow {
	export interface Props {
		play: Play;
		category: Category;
	}
}

/** Renders the row, closed until its button or its key opens it. */
export function BuildRow(handle: Handle<BuildRow.Props>) {
	let row: HTMLElement | null = null;
	let pointed: ToolId | null = null;
	/** The monster that waits for the player to say whose place it takes. */
	let waiting: SpeciesId | null = null;

	/** Says which option is explained. */
	function point(tool: ToolId, isPointed: boolean): void {
		if (!isPointed && pointed !== tool) return;
		pointed = isPointed ? tool : null;
		void handle.update();
	}

	/** Pins a monster or takes it off, and asks whose place it takes when there is none free. */
	function pin(species: SpeciesId): void {
		let { play } = handle.props;
		if (play.favorites.has(species)) play.favorites.unpin(species);
		else if (!play.favorites.pin(species)) waiting = species;
		play.refresh();
	}

	return () => {
		let { category, play } = handle.props;
		let { art, favorites, simulation, words, world } = play;
		let told = pointed === null ? words.rows[category] : words.tools[pointed];
		return (
			<div
				id={rowIdOf(category)}
				role="group"
				aria-label={words.rows[category].name}
				mix={[
					attrs({ popover: "auto" }),
					css({
						position: "fixed",
						inset: "auto 0 calc(max(10px, env(safe-area-inset-bottom)) + 94px)",
						boxSizing: "border-box",
						inlineSize: "fit-content",
						maxInlineSize: "min(760px, calc(100vw - 20px))",
						maxBlockSize: "min(calc(100dvh - 180px), max(340px, 50dvh))",
						margin: "0 auto",
						padding: "8px 6px 6px",
						border: "1px solid var(--line)",
						borderRadius: "12px",
						background: "#15111f",
						color: "var(--ink)",
						pointerEvents: "auto",
						flexDirection: "column",
						gap: "6px",
						"&:popover-open": { display: "flex" },
					}),
					ref((node: HTMLDivElement) => {
						row = node;
					}),
					on("beforetoggle", (event) => {
						let isOpen = event.newState === "open";
						pointed = null;
						waiting = null;
						handle.props.play.turnRow(category, isOpen);
					}),
				]}
			>
				{waiting === null ? (
					<p
						role="status"
						mix={css({
							flex: "none",
							margin: "0",
							padding: "0 8px",
							textAlign: "center",
							color: "var(--faint)",
							"& strong": { color: "var(--ink)" },
						})}
					>
						<strong>{told.name}</strong> · {told.about}
					</p>
				) : (
					<Replace
						play={play}
						species={waiting}
						choose={(place) => {
							if (waiting === null) return;
							let leaving = favorites.places[place];
							if (leaving) favorites.unpin(leaving);
							favorites.pin(waiting, place);
							waiting = null;
							play.refresh();
						}}
						cancel={() => {
							waiting = null;
							void handle.update();
						}}
					/>
				)}
				<div
					mix={css({
						display: "flex",
						flexWrap: "wrap",
						alignSelf: "center",
						gap: "3px",
						minBlockSize: "0",
						overflowY: "auto",
						overscrollBehavior: "contain",
					})}
				>
					{optionsOf(category).map((tool, index) => {
						let order = orderOf(tool, world.entrance);
						let cost = Math.round(simulation.cost(order));
						let { name } = words.tools[tool];
						return (
							<div key={tool} mix={css({ display: "grid", gridTemplateRows: "1fr auto" })}>
								<ToolButton
									art={art}
									sign={tool}
									name={name}
									label={`${name}, ${cost} ${words.ether.toLowerCase()}`}
									hotkey={index < NUMBERED ? String(index + 1) : undefined}
									cost={cost}
									isDear={cost > world.ether}
									isOn={play.tool === tool}
									press={() => {
										row?.hidePopover();
										play.take(tool);
									}}
									point={(isPointed) => point(tool, isPointed)}
								/>
								{order.do === "summon" ? (
									<PinButton
										isPinned={favorites.has(order.species)}
										label={
											favorites.has(order.species)
												? words.favorites.unpin(name)
												: words.favorites.pin(name)
										}
										press={() => pin(order.species)}
									/>
								) : null}
							</div>
						);
					})}
				</div>
			</div>
		);
	};
}

namespace Replace {
	export interface Props {
		play: Play;
		/** The monster that needs a place. */
		species: SpeciesId;
		choose: (place: number) => void;
		cancel: () => void;
	}
}

/** Renders the question of which favorite leaves its place, with the ones on the bar as answers. */
function Replace(handle: Handle<Replace.Props>) {
	return () => {
		let { cancel, choose, play, species } = handle.props;
		let { art, favorites, words } = play;
		return (
			<div
				role="group"
				aria-label={words.favorites.replace(words.tools[species].name)}
				mix={css({
					flex: "none",
					display: "flex",
					flexWrap: "wrap",
					alignItems: "center",
					justifyContent: "center",
					gap: "6px",
					padding: "0 8px",
					"& button": {
						display: "flex",
						alignItems: "center",
						gap: "6px",
						minBlockSize: "44px",
						padding: "4px 12px 4px 8px",
						border: "1px solid var(--line)",
						borderRadius: "8px",
						background: "rgb(255 255 255 / 0.05)",
						"&:hover": { background: "rgb(255 255 255 / 0.12)" },
					},
				})}
			>
				<p role="status" mix={css({ flex: "1 0 100%", margin: "0", textAlign: "center" })}>
					{words.favorites.replace(words.tools[species].name)}
				</p>
				{favorites.places.map((pinned, place) =>
					pinned === null ? null : (
						<button key={pinned} type="button" mix={on("click", () => choose(place))}>
							<Sign art={art} id={pinned} />
							{words.tools[pinned].name}
						</button>
					),
				)}
				<button type="button" mix={on("click", () => cancel())}>
					{words.cancel}
				</button>
			</div>
		);
	};
}
