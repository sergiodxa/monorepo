/**
 * Sends the kudos form by reloading only its frame, filling or emptying the heart the moment it
 * is tapped. Holding the button grows the heart from its center while small ones pop out and
 * linger around it: a flourish on the same single kudos, so holding never inflates the count.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { clientEntry, ref } from "remix/component";

/** How long a press takes to give kudos, in milliseconds, just past the stylesheet's 850ms fill. */
const HOLD_MS = 900;

/** A press past this, in milliseconds, is a hold, which only ever gives kudos. */
const TAP_MS = 300;

/** How often a held button lets another small heart out, in milliseconds. */
const POP_EVERY_MS = 110;

/** The small hearts a filled heart lets out at once, on top of the steady ones. */
const FULL_POPS = 8;

/** Small hearts on screen at a time, however long the button is held. */
const MAX_HEARTS = 40;

/** A random number from `min` up to `max`. */
function between(min: number, max: number): number {
	return min + Math.random() * (max - min);
}

/** The layer over the page that small hearts float in, there only while any do. */
function heartLayer(): Element {
	let layer = document.querySelector(".kudos-hearts");
	if (layer === null) {
		layer = document.createElement("div");
		layer.className = "kudos-hearts";
		layer.setAttribute("aria-hidden", "true");
		document.body.appendChild(layer);
	}
	return layer;
}

/**
 * Pops a small copy of `heart` out to a spot near it, where it sways for a second or two and
 * fades; a reader who asked for less motion sees the heart fill alone.
 */
function popHeart(heart: Element) {
	if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
	let layer = heartLayer();
	if (layer.childElementCount >= MAX_HEARTS) return;
	let box = heart.getBoundingClientRect();
	let piece = document.createElement("span");
	piece.style.left = `${box.left + box.width / 2}px`;
	piece.style.top = `${box.top + box.height / 2}px`;
	piece.appendChild(heart.querySelector("svg")!.cloneNode(true));
	layer.appendChild(piece);

	let angle = between(0, Math.PI * 2);
	let x = Math.cos(angle) * between(50, 120);
	let y = Math.sin(angle) * between(35, 80) - 20;
	let size = between(0.5, 1.1);
	let tilt = between(-20, 20);
	let sway = between(6, 12) * (Math.random() < 0.5 ? -1 : 1);
	let at = (dx: number, dy: number, scale: number, turn: number) =>
		`translate(-50%, -50%) translate(${x + dx}px, ${y + dy}px) rotate(${turn}deg) scale(${scale})`;
	let flight = piece.animate(
		[
			{ transform: "translate(-50%, -50%) scale(0)", opacity: 1, easing: "ease-out" },
			{ transform: at(0, 0, size * 1.25, tilt), opacity: 1, offset: 0.14, easing: "ease-in-out" },
			{ transform: at(0, 0, size, tilt), opacity: 1, offset: 0.22, easing: "ease-in-out" },
			{ transform: at(sway, -6, size, -tilt), opacity: 1, offset: 0.5, easing: "ease-in-out" },
			{ transform: at(-sway, -12, size, tilt), opacity: 1, offset: 0.78, easing: "ease-in" },
			{ transform: at(0, -26, size * 0.6, 0), opacity: 0 },
		],
		{ duration: between(1400, 2400), fill: "both" },
	);
	void Promise.allSettled([flight.finished]).then(() => {
		piece.remove();
		if (layer.childElementCount === 0) layer.remove();
	});
}

/**
 * Follows presses on the form's button, telling a tap from a hold: small hearts come out for as
 * long as it is held, and `give` runs once it is held until full on a chapter without the
 * reader's kudos. Scrolling away from a press cancels it.
 */
function watchHolds(form: HTMLFormElement, signal: AbortSignal, give: () => void) {
	let timer = 0;
	let pressedAt = 0;
	let swallowClick = false;
	let given = () => new FormData(form).get("kudos") === "remove";
	let pop = () => {
		let heart = form.querySelector(".kudos-heart");
		if (heart) popHeart(heart);
	};
	let letGo = () => {
		clearInterval(timer);
		form.removeAttribute("data-holding");
	};

	form.addEventListener(
		"pointerdown",
		(event) => {
			let onButton = event.target instanceof Element && event.target.closest("button");
			if (!onButton || !event.isPrimary || event.button !== 0) return;
			letGo();
			swallowClick = false;
			pressedAt = performance.now();
			form.setAttribute("data-holding", "");
			let full = false;
			timer = window.setInterval(() => {
				let held = performance.now() - pressedAt;
				if (held > TAP_MS) pop();
				if (full || held < HOLD_MS) return;
				full = true;
				swallowClick = true;
				for (let count = 0; count < FULL_POPS; count++) pop();
				if (!given()) give();
			}, POP_EVERY_MS);
		},
		{ signal },
	);
	form.addEventListener(
		"pointerup",
		() => {
			if (performance.now() - pressedAt > TAP_MS && given()) swallowClick = true;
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
	signal.addEventListener("abort", letGo);
}

/**
 * Takes over the submit of the form it sits in. A tap while one is on its way is ignored, and a
 * failed send puts the heart back as it was.
 */
export const KudosFormFrame = clientEntry(import.meta.url, function KudosFormFrame(handle: Handle) {
	let sending = false;

	/** Sends `form` through the frame, its heart already showing the state asked for. */
	async function send(form: HTMLFormElement) {
		if (sending) return;
		sending = true;
		let body = new FormData(form);
		let button = form.querySelector("button");
		let before = button?.getAttribute("aria-pressed") ?? "false";
		button?.setAttribute("aria-pressed", body.get("kudos") === "give" ? "true" : "false");
		try {
			await handle.frame.reload({ src: form.action, method: "post", body });
		} catch {
			button?.setAttribute("aria-pressed", before);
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
						void send(form);
					},
					{ signal },
				);
				watchHolds(form, signal, () => void send(form));
			})}
		/>
	);
});
