/**
 * Sends the kudos form by reloading only its frame, filling or emptying the heart the moment it
 * is tapped. Holding the button grows the heart from its center while small ones pop out and
 * linger around it, each one more kudos on the count, until the reader has given all they can
 * and the heart bursts into confetti.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { confetti } from "@sdxc/confetti";
import { clientEntry, ref } from "remix/component";

import { READER_KUDOS_MAX } from "~/config/kudos";

/** A press past this, in milliseconds, is a hold, which only ever gives kudos. */
const TAP_MS = 300;

/** How often a held button gives one more kudos and lets its small heart out, in milliseconds. */
const POP_EVERY_MS = 150;

/** The small hearts a tap lets out, so a single kudos gets its moment too. */
const TAP_POPS = 3;

/** Small hearts on screen at a time, however long the button is held. */
const MAX_HEARTS = 40;

/** A random number from `min` up to `max`. */
function between(min: number, max: number): number {
	return min + Math.random() * (max - min);
}

/**
 * The layer small hearts float in, there only while any do. It sits in the kudos section, past
 * the frame, so hearts scroll with the button and outlive the frame's reload.
 */
function heartLayer(section: Element): Element {
	let layer = section.querySelector(".kudos-hearts");
	if (layer === null) {
		layer = document.createElement("div");
		layer.className = "kudos-hearts";
		layer.setAttribute("aria-hidden", "true");
		section.appendChild(layer);
	}
	return layer;
}

/**
 * Pops a small copy of `heart` out to a spot near it, where it sways for a second or two and
 * fades; a reader who asked for less motion sees the heart fill alone. Every keyframe lists the
 * same transform functions, which Safari needs to move a heart that also fades.
 */
function popHeart(heart: Element) {
	if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
	let section = heart.closest(".chapter-kudos");
	if (section === null) return;
	let layer = heartLayer(section);
	if (layer.childElementCount >= MAX_HEARTS) return;
	let box = heart.getBoundingClientRect();
	let origin = layer.getBoundingClientRect();
	let piece = document.createElement("span");
	piece.style.left = `${box.left - origin.left + box.width / 2}px`;
	piece.style.top = `${box.top - origin.top + box.height / 2}px`;
	piece.appendChild(heart.querySelector("svg")!.cloneNode(true));
	layer.appendChild(piece);

	let angle = between(0, Math.PI * 2);
	let x = Math.cos(angle) * between(50, 120);
	let y = Math.sin(angle) * between(35, 80) - 20;
	let size = between(0.5, 1.1);
	let tilt = between(-20, 20);
	let sway = between(6, 12) * (Math.random() < 0.5 ? -1 : 1);
	let at = (left: number, top: number, scale: number, turn: number) =>
		`translate(-50%, -50%) translate(${left}px, ${top}px) rotate(${turn}deg) scale(${scale})`;
	let flight = piece.animate(
		[
			{ transform: at(0, 0, 0, 0), opacity: 1, easing: "ease-out" },
			{ transform: at(x, y, size * 1.25, tilt), opacity: 1, offset: 0.14, easing: "ease-in-out" },
			{ transform: at(x, y, size, tilt), opacity: 1, offset: 0.22, easing: "ease-in-out" },
			{
				transform: at(x + sway, y - 6, size, -tilt),
				opacity: 1,
				offset: 0.5,
				easing: "ease-in-out",
			},
			{ transform: at(x - sway, y - 12, size, tilt), opacity: 1, offset: 0.78, easing: "ease-in" },
			{ transform: at(x, y - 26, size * 0.6, 0), opacity: 0 },
		],
		{ duration: between(1400, 2400), fill: "both" },
	);
	void Promise.allSettled([flight.finished]).then(() => {
		piece.remove();
		if (layer.childElementCount === 0) layer.remove();
	});
}

/** Lets `count` small hearts out of the form's own heart. */
function popHearts(form: HTMLFormElement, count: number) {
	let heart = form.querySelector(".kudos-heart");
	if (heart === null) return;
	for (let popped = 0; popped < count; popped++) popHeart(heart);
}

/**
 * Bursts the form's heart into confetti of its own color, for the moment the reader has given
 * every kudos they can.
 */
function celebrate(form: HTMLFormElement) {
	let heart = form.querySelector(".kudos-heart");
	if (heart === null) return;
	void confetti({ from: heart, shapes: "heart", colors: getComputedStyle(heart).color });
}

/** The reader's own kudos and the chapter's, as the server last rendered them. */
function kudosIn(form: HTMLFormElement): { given: number; count: number } {
	return { given: Number(form.dataset.given), count: Number(form.dataset.count) };
}

/** Shows the button as it will be once the reader's own kudos are `given`. */
function showGiven(form: HTMLFormElement, given: number) {
	let now = kudosIn(form);
	let count = now.count - now.given + given;
	form.querySelector("button")?.setAttribute("aria-pressed", given > 0 ? "true" : "false");
	let label = form.querySelector(".kudos-count");
	if (label) label.textContent = count > 0 ? count.toLocaleString("en") : "";
}

/** What a form's holds need from the island that sends it. */
interface HoldHost {
	/** Whether a send is on its way, whose answer a new hold waits for. */
	sending: () => boolean;
	/** Sends the total the reader's own kudos reached. */
	give: (total: number) => void;
}

/**
 * Follows presses on the form's button, telling a tap from a hold. A hold adds a kudos with
 * every small heart and sends them together when it ends, whether the reader lets go, slides
 * off, scrolls away, or runs out of kudos to give.
 */
function watchHolds(form: HTMLFormElement, signal: AbortSignal, host: HoldHost) {
	let timer = 0;
	let pressedAt = 0;
	let reached = 0;
	let swallowClick = false;
	let stop = () => {
		clearInterval(timer);
		form.removeAttribute("data-holding");
	};
	let sendReached = () => {
		if (reached === 0) return;
		swallowClick = true;
		host.give(reached);
		reached = 0;
	};
	let letGo = () => {
		stop();
		sendReached();
	};

	form.addEventListener(
		"pointerdown",
		(event) => {
			let onButton = event.target instanceof Element && event.target.closest("button");
			if (!onButton || !event.isPrimary || event.button !== 0) return;
			letGo();
			swallowClick = false;
			pressedAt = performance.now();
			if (host.sending()) return;
			form.setAttribute("data-holding", "");
			let { given } = kudosIn(form);
			timer = window.setInterval(() => {
				if (performance.now() - pressedAt <= TAP_MS) return;
				popHearts(form, 1);
				if (given >= READER_KUDOS_MAX) return;
				given += 1;
				reached = given;
				showGiven(form, given);
				if (given < READER_KUDOS_MAX) return;
				celebrate(form);
				sendReached();
			}, POP_EVERY_MS);
		},
		{ signal },
	);
	form.addEventListener(
		"pointerup",
		() => {
			let held = performance.now() - pressedAt > TAP_MS;
			if (held && kudosIn(form).given > 0) swallowClick = true;
			letGo();
		},
		{ signal },
	);
	for (let type of ["pointercancel", "pointerleave"] as const) {
		form.addEventListener(type, letGo, { signal });
	}
	form.addEventListener(
		"contextmenu",
		(event) => {
			if (form.hasAttribute("data-holding")) event.preventDefault();
		},
		{ signal },
	);
	form.addEventListener(
		"click",
		(event) => {
			if (swallowClick && event.detail > 0) event.preventDefault();
			swallowClick = false;
		},
		{ signal, capture: true },
	);
	signal.addEventListener("abort", stop);
}

/**
 * Takes over the submit of the form it sits in. A tap while one is on its way is ignored, and a
 * failed send puts the heart and the count back as they were.
 */
export const KudosFormFrame = clientEntry(import.meta.url, function KudosFormFrame(handle: Handle) {
	let sending = false;

	/** Sends the reader's kudos through the frame, the button already showing them. */
	async function send(form: HTMLFormElement, total: number) {
		if (sending) return;
		sending = true;
		let body = new FormData();
		body.set("kudos", total > 0 ? "give" : "remove");
		if (total > 0) body.set("total", String(total));
		let before = kudosIn(form).given;
		showGiven(form, total);
		try {
			await handle.frame.reload({ src: form.action, method: "post", body });
		} catch {
			showGiven(form, before);
		} finally {
			sending = false;
		}
	}

	return () => (
		<span
			hidden
			mix={ref((node, signal) => {
				let form = node.closest("form");
				if (form === null) return;
				form.addEventListener(
					"submit",
					(event) => {
						event.preventDefault();
						if (sending) return;
						let giving = kudosIn(form).given === 0;
						if (giving) popHearts(form, TAP_POPS);
						void send(form, giving ? 1 : 0);
					},
					{ signal },
				);
				watchHolds(form, signal, {
					sending: () => sending,
					give: (total) => void send(form, total),
				});
			})}
		/>
	);
});
