/**
 * Sends the kudos form by reloading only its frame, filling or emptying the heart the moment it
 * is tapped. Holding the button instead fills the heart slowly until it bursts into small ones:
 * a flourish on the same single kudos, so a held button never inflates the count.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { clientEntry, ref } from "remix/component";

/** How long a press takes to burst, in milliseconds, just past the stylesheet's 850ms fill. */
const HOLD_MS = 900;

/** A press past this, in milliseconds, is a hold, which only ever gives kudos. */
const TAP_MS = 300;

/** The small hearts a full heart bursts into. */
const BURST_HEARTS = 12;

/**
 * Sends copies of `heart` flying up from it, in a layer of their own over the page that goes
 * away with the last one; a reader who asked for less motion sees the filled heart alone.
 */
function burst(heart: Element) {
	if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
	let box = heart.getBoundingClientRect();
	let layer = document.createElement("div");
	layer.className = "kudos-burst";
	layer.setAttribute("aria-hidden", "true");
	layer.style.color = getComputedStyle(heart).color;
	layer.style.left = `${box.left + box.width / 2}px`;
	layer.style.top = `${box.top + box.height / 2}px`;
	let flights = Array.from({ length: BURST_HEARTS }, (_, index) => {
		let piece = document.createElement("span");
		piece.appendChild(heart.querySelector("svg")!.cloneNode(true));
		layer.appendChild(piece);
		let spread = (index / (BURST_HEARTS - 1) - 0.5) * 2;
		let x = spread * 80 + (Math.random() - 0.5) * 24;
		let y = -(60 + Math.random() * 70);
		let scale = 0.55 + Math.random() * 0.6;
		return () =>
			piece.animate(
				[
					{
						transform: "translate(-50%, -50%) scale(0.2)",
						opacity: 1,
						easing: "cubic-bezier(0.2, 0.7, 0.3, 1)",
					},
					{
						transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(${scale})`,
						opacity: 1,
						offset: 0.6,
					},
					{
						transform: `translate(calc(-50% + ${x * 1.15}px), calc(-50% + ${y - 24}px)) scale(${scale}) rotate(${spread * 30}deg)`,
						opacity: 0,
					},
				],
				{
					duration: 900 + Math.random() * 400,
					fill: "both",
				},
			).finished;
	});
	document.body.appendChild(layer);
	void Promise.allSettled(flights.map((fly) => fly())).then(() => layer.remove());
}

/**
 * Takes over the submit of the form it sits in. A tap while one is on its way is ignored, a
 * failed send puts the heart back as it was, and scrolling away from a press cancels it.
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

	/** Follows presses on the form's button, telling a tap from a hold and a full hold. */
	function watchHolds(form: HTMLFormElement, signal: AbortSignal) {
		let timer = 0;
		let pressedAt = 0;
		let swallowClick = false;
		let given = () => new FormData(form).get("kudos") === "remove";
		let letGo = () => {
			clearTimeout(timer);
			form.removeAttribute("data-holding");
		};

		form.addEventListener(
			"pointerdown",
			(event) => {
				let heart = form.querySelector(".kudos-heart");
				let onButton = event.target instanceof Element && event.target.closest("button");
				if (!onButton || !heart || !event.isPrimary || event.button !== 0) return;
				swallowClick = false;
				pressedAt = event.timeStamp;
				form.setAttribute("data-holding", "");
				clearTimeout(timer);
				timer = window.setTimeout(() => {
					letGo();
					swallowClick = true;
					if (!given()) void send(form);
					burst(heart);
				}, HOLD_MS);
			},
			{ signal },
		);
		form.addEventListener(
			"pointerup",
			(event) => {
				if (event.timeStamp - pressedAt > TAP_MS && given()) swallowClick = true;
				letGo();
			},
			{ signal },
		);
		for (let type of ["pointercancel", "pointerleave"] as const)
			form.addEventListener(type, letGo, { signal });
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
				watchHolds(form, signal);
			})}
		/>
	);
});
