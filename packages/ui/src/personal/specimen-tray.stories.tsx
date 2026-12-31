/**
 * Keys on felt drawn to one scale, the longest taking two compartments, and one of them over a rule
 * at its real length.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { Ruler, SpecimenTray } from "./specimen-tray.js";

/** Five keys and their lengths in millimetres. */
const KEYS = [
	{ name: "Ferry locker", length: 64 },
	{ name: "Piano lid", length: 38 },
	{ name: "Church door", length: 142 },
	{ name: "Post box", length: 52 },
	{ name: "Bicycle lock", length: 45 },
];

/** A plain key, bow at the start, drawn to fill its box. */
function KeyDrawing() {
	return () => (
		<svg viewBox="0 0 100 24" width="100%" aria-hidden="true" style="display:block">
			<circle cx="10" cy="12" r="9" fill="none" stroke="oklch(0.78 0.11 85)" stroke-width="4" />
			<rect x="18" y="10" width="80" height="4" rx="1" fill="oklch(0.78 0.11 85)" />
			<path d="M84 14 V21 H88 V17 H92 V21 H96 V14 Z" fill="oklch(0.78 0.11 85)" />
		</svg>
	);
}

export default {
	tray: () => (
		<SpecimenTray scale={100} aria-label="Orphan keys" mix={css({ maxInlineSize: "52rem" })}>
			{KEYS.map((key) => (
				<SpecimenTray.Compartment key={key.name} size={key.length}>
					<a href={`/keys/${key.length}`} mix={css({ display: "grid", gap: "0.75rem" })}>
						<SpecimenTray.Specimen>
							<KeyDrawing />
						</SpecimenTray.Specimen>
						<span mix={css({ fontSize: "0.75rem", fontFamily: "ui-monospace, monospace" })}>
							{key.name} · {key.length} mm
						</span>
					</a>
				</SpecimenTray.Compartment>
			))}
		</SpecimenTray>
	),
	ruler: () => (
		<div mix={css({ display: "grid", gap: "2.5rem", maxInlineSize: "24rem" })}>
			<div>
				<KeyDrawing />
				<Ruler length={64} aria-label="64 millimetres" />
			</div>
			<Ruler length={48} major={12} mid={6} step={1 / 12} aria-label="4 inches, in twelfths" />
		</div>
	),
} satisfies Stories;
