/**
 * The controls on a touch screen, over the game or below it: the stick appears where the left thumb
 * lands, and the buttons wait for the right one. They redraw apart from the page, only when a button
 * looks different, while the stick follows the thumb on every frame.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css, on, ref } from "remix/component";

import type { SpellView } from "~/app/services/play/magic-view";
import type { Spot, TouchControl, TouchPad } from "~/app/services/play/touch";
import type { HandView, ShowTouch, TouchScene, TouchView } from "~/app/services/play/touch-view";
import type { Drawing } from "~/resources/art/item";
import type { TouchState } from "~/resources/art/touch";

import { drawingFor } from "~/app/services/play/items";
import { SAFE } from "~/app/services/play/page";
import { CONTROL_SIZES, SPELL_CONTROLS, EDGE, layTouch } from "~/app/services/play/touch";
import { SEND_BADGE } from "~/resources/art/allies/look";
import { fistIcon } from "~/resources/art/gear";
import { EM } from "~/resources/art/pixel-font";
import { SPELL_ICONS } from "~/resources/art/spells/looks/index";
import {
	beltButton,
	COUNT_PLACE,
	heldIcon,
	STICK_SIZES,
	stickKnob,
	stickRing,
	TOUCH_ICONS,
	touchButton,
} from "~/resources/art/touch";

import { PixelIcon, px } from "./pixel-icon";

/** The status before the game shows any. */
const NO_STATUS = { height: 0, belt: { left: 0, top: 0, right: 0, bottom: 0 }, map: null };

/** The stick, drawn once walking and once running. */
const STICKS = [false, true].map((running) => ({
	running,
	ring: stickRing(running),
	knob: stickKnob(running),
}));

/** Draws the button of a spell, whose ring follows its chant or its wait. An arrow tells it sends an ally. */
function spellButton({ ready, ring, sends, spell }: SpellView, isHeld: boolean): Drawing {
	let state: TouchState = ready ? "rest" : "off";
	if (isHeld && ready) state = "pressed";
	return touchButton({
		size: "medium",
		state,
		charge: ring,
		icon: SPELL_ICONS[spell],
		...(sends ? { badge: SEND_BADGE } : {}),
	});
}

/** The drawing of what a hand holds. */
function handIcon(hand: HandView, skin: TouchView["skin"]): Drawing {
	if (hand.type === "fist") return fistIcon(skin);
	if (hand.type === "shield") return drawingFor({ type: "shield" }, hand.material);
	if (hand.type === "focus") {
		return drawingFor({ type: "focus", focus: hand.focus }, hand.material);
	}
	let { material, weapon } = hand;
	let icon = drawingFor({ type: "weapon", weapon }, material);
	return heldIcon(icon, weapon === "long-sword");
}

/** How the button of a hand is: off with an object for spells, which works without pressing anything. */
function stateOf(hand: HandView, state: TouchState): TouchState {
	return hand.type === "focus" ? "off" : state;
}

/** How a button is drawn. What cannot be used now is there, but off. */
function drawButton(name: TouchControl, view: TouchView, isHeld: boolean): Drawing {
	let spell = view.spells[SPELL_CONTROLS.findIndex((one) => one === name)] ?? null;
	if (spell !== null) return spellButton(spell, isHeld);
	let state: TouchState = isHeld ? "pressed" : "rest";
	let size = CONTROL_SIZES[name];
	switch (name) {
		case "attack": {
			let { charge, right, skin } = view;
			if (right === null) return touchButton({ size, state: "off", icon: TOUCH_ICONS.attack });
			return touchButton({
				size,
				state: stateOf(right, state),
				charge,
				icon: handIcon(right, skin),
			});
		}
		case "block": {
			let { left, skin } = view;
			if (left === null) return touchButton({ size, state: "off", icon: TOUCH_ICONS.block });
			return touchButton({ size, state: stateOf(left, state), icon: handIcon(left, skin) });
		}
		case "dodge":
			return touchButton({ size, state, icon: TOUCH_ICONS[view.use] });
		case "item":
			return beltButton(view.item, view.count === 0 ? "off" : state);
		case "swap":
		case "pause":
			return touchButton({ size, state, icon: TOUCH_ICONS[name] });
		default:
			return touchButton({ size, state: "off" });
	}
}

namespace RoundButton {
	export interface Props {
		spot: Spot;
		drawing: Drawing;
		/** How many are left of what it uses. */
		count?: number;
	}
}

/** A button in its place, with the number of what it uses. */
function RoundButton(handle: Handle<RoundButton.Props>) {
	return () => {
		let { count, drawing, spot } = handle.props;
		return (
			<div
				style={{ left: `${spot.x - spot.radius}px`, top: `${spot.y - spot.radius}px` }}
				mix={css({ position: "absolute" })}
			>
				<PixelIcon grid={drawing.grid} palette={drawing.palette} />
				{count === undefined ? null : (
					<span
						mix={css({
							position: "absolute",
							insetInlineStart: px(COUNT_PLACE.x),
							insetBlockStart: px(COUNT_PLACE.y),
							inlineSize: px(COUNT_PLACE.width),
							lineHeight: px(COUNT_PLACE.height),
							textAlign: "center",
							textShadow: "none",
							color: count === 0 ? "#8c84a8" : "#ffffff",
						})}
					>
						{count}
					</span>
				)}
			</div>
		);
	};
}

namespace TouchControls {
	export interface Props {
		/** Where the fingers are kept. */
		pad: TouchPad;
		/** What the pause says to a screen reader. */
		pause: string;
		/** Whether a finger is what plays now. Until it is, the first touch only brings the buttons. */
		isTouch: boolean;
		/** Receives the function that shows each frame. */
		onReady: (show: ShowTouch) => void;
	}
}

/** Covers the safe part of the page, listens to every finger on it and shows the controls. */
export function TouchControls(handle: Handle<TouchControls.Props>) {
	let area: HTMLElement | null = null;
	let ring: HTMLElement | null = null;
	let knob: HTMLElement | null = null;
	let size = { width: 0, height: 0 };
	let scene: TouchScene = { view: null, upright: false, status: NO_STATUS };
	let layout = layTouch({ ...size, upright: false, peaceful: true, status: NO_STATUS });
	/** What the buttons looked like when they were last drawn. */
	let drawn = "";

	/** Puts the stick under the thumb. Held upright it waits in its place, and sideways it goes away. */
	function moveStick(): void {
		if (ring === null || knob === null) return;
		let { stick } = handle.props.pad;
		let waits = stick === null && scene.upright;
		let origin = stick?.origin ?? layout.rest;
		let at = stick?.at ?? layout.rest;
		for (let [node, place, wide] of [
			[ring, origin, STICK_SIZES.ring],
			[knob, at, STICK_SIZES.knob],
		] as const) {
			let half = (wide * layout.pixel) / 2;
			node.style.translate = `${Math.round(place.x - half)}px ${Math.round(place.y - half)}px`;
			node.style.visibility = stick === null && !waits ? "hidden" : "visible";
			node.style.opacity = waits ? "0.55" : "1";
			node.dataset["running"] = String(stick?.running ?? false);
		}
	}

	/** Shows a frame, laying the controls out again when something moved them. */
	function show(next: TouchScene): void {
		scene = next;
		let { isTouch, pad } = handle.props;
		let { status, upright, view } = scene;
		let held = view === null || !isTouch ? "" : [...pad.held].join();
		let look = JSON.stringify([size, isTouch, scene, held]);
		if (look !== drawn) {
			drawn = look;
			layout = layTouch({
				...size,
				upright,
				status,
				peaceful: view?.peaceful ?? true,
				hasBow: view?.hasBow,
				spells: view?.spells.map((spell) => spell !== null),
			});
			pad.arrange(layout);
			void handle.update();
		}
		moveStick();
	}

	/** Whether an event is of a finger, or of a pen, which plays as one. */
	function isFinger({ pointerType }: PointerEvent): boolean {
		return pointerType === "touch" || pointerType === "pen";
	}

	/** Where a finger is inside of the area. */
	function placeOf({ clientX, clientY }: PointerEvent) {
		let box = area?.getBoundingClientRect();
		return { x: clientX - (box?.left ?? 0), y: clientY - (box?.top ?? 0) };
	}

	/** Whether a touch is a swipe from a side of the screen, which belongs to the browser. */
	function startsAtEdge({ changedTouches }: TouchEvent): boolean {
		let box = area?.getBoundingClientRect();
		if (box === undefined) return false;
		return [...changedTouches].some(
			({ clientX }) => clientX < box.left + EDGE || clientX > box.right - EDGE,
		);
	}

	/** Takes a finger that lands, once the controls are on the screen. */
	function press(event: PointerEvent): void {
		let { isTouch, pad } = handle.props;
		if (isFinger(event) && isTouch && scene.view !== null)
			pad.press(event.pointerId, placeOf(event));
	}

	return () => {
		let { isTouch, onReady, pad, pause } = handle.props;
		let { view } = scene;
		onReady(show);
		let held = pad.held;
		return (
			<div
				data-touch
				mix={[
					css({
						position: "absolute",
						insetBlock: `${SAFE.top} ${SAFE.bottom}`,
						insetInline: `${SAFE.left} ${SAFE.right}`,
						touchAction: "none",
					}),
					ref((node: HTMLElement, signal) => {
						area = node;
						let observer = new ResizeObserver(() => {
							size = { width: node.clientWidth, height: node.clientHeight };
							pad.clear();
						});
						observer.observe(node);
						signal.addEventListener("abort", () => observer.disconnect());
						let hold = (event: TouchEvent) => {
							if (event.cancelable && !startsAtEdge(event)) event.preventDefault();
						};
						node.addEventListener("touchstart", hold, { signal, passive: false });
						node.addEventListener("touchmove", hold, { signal, passive: false });
					}),
					on("pointerdown", (event) => press(event)),
					on("pointermove", (event) => pad.move(event.pointerId, placeOf(event))),
					on("pointerup", (event) => pad.lift(event.pointerId)),
					on("pointercancel", (event) => pad.lift(event.pointerId)),
					on("lostpointercapture", (event) => pad.lift(event.pointerId)),
					on("contextmenu", (event) => event.preventDefault()),
				]}
			>
				<div
					hidden={!isTouch || view === null}
					style={{ "--pixel": `${layout.pixel}px` }}
					mix={css({ fontSize: px(EM), pointerEvents: "none" })}
				>
					<div
						aria-hidden="true"
						mix={[
							css({
								position: "absolute",
								"&[data-running=true] > :first-child, &[data-running=false] > :last-child": {
									display: "none",
								},
							}),
							ref((node: HTMLElement) => (ring = node)),
						]}
					>
						{STICKS.map((stick) => (
							<PixelIcon
								key={String(stick.running)}
								grid={stick.ring.grid}
								palette={stick.ring.palette}
							/>
						))}
					</div>
					<div
						aria-hidden="true"
						mix={[
							css({
								position: "absolute",
								"&[data-running=true] > :first-child, &[data-running=false] > :last-child": {
									display: "none",
								},
							}),
							ref((node: HTMLElement) => (knob = node)),
						]}
					>
						{STICKS.map((stick) => (
							<PixelIcon
								key={String(stick.running)}
								grid={stick.knob.grid}
								palette={stick.knob.palette}
							/>
						))}
					</div>
					{view === null
						? null
						: [...layout.buttons].map(([name, spot]) => {
								let drawing = drawButton(name, view, held.has(name));
								let button = (
									<RoundButton
										spot={spot}
										drawing={drawing}
										count={name === "item" ? view.count : undefined}
									/>
								);
								return name === "pause" ? (
									<button
										key={name}
										type="button"
										name="intent"
										value="pause"
										aria-label={pause}
										data-control={name}
										mix={css({
											margin: "0",
											padding: "0",
											border: "0",
											background: "none",
											font: "inherit",
										})}
									>
										{button}
									</button>
								) : (
									<div key={name} data-control={name} aria-hidden="true">
										{button}
									</div>
								);
							})}
				</div>
			</div>
		);
	};
}
