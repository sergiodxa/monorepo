/**
 * Live preview for `SpecimenTray`: five keys on felt, each drawn at its real length against
 * a tray scaled to 100 mm, the long one spanning two compartments, and one key over a `Ruler`
 * at the same scale.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { Ruler, SpecimenTray } from "@sdxc/ui/personal/specimen-tray";

/** The source the page shows, matching the markup below. */
const CODE = `import { Ruler, SpecimenTray } from "@sdxc/ui/personal";

<SpecimenTray scale={100} aria-label="Orphan keys">
	{keys.map((key) => (
		<SpecimenTray.Compartment size={key.length}>
			<a href={key.href}>
				<SpecimenTray.Specimen>
					<KeyDrawing key={key} />
				</SpecimenTray.Specimen>
				<span>{key.name} · {key.length} mm</span>
			</a>
		</SpecimenTray.Compartment>
	))}
</SpecimenTray>

<div style="inline-size: 20rem">
	<KeyDrawing key={ferryKey} />
	<Ruler length={64} aria-label="64 millimetres" />
</div>`;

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

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div
			mix={[
				raw({
					display: "grid",
					gap: "2rem",
					inlineSize: "100%",
					maxInlineSize: "52rem",
					paddingBlock: "1.5rem",
				}),
			]}
		>
			<SpecimenTray scale={100} aria-label="Orphan keys">
				{KEYS.map((key) => (
					<SpecimenTray.Compartment size={key.length}>
						<a
							href={`/examples/keys/${key.length}`}
							mix={[raw({ display: "grid", gap: "0.75rem" })]}
						>
							<SpecimenTray.Specimen>
								<KeyDrawing />
							</SpecimenTray.Specimen>
							<span mix={[raw({ fontSize: "0.75rem", fontFamily: "ui-monospace, monospace" })]}>
								{key.name} · {key.length} mm
							</span>
						</a>
					</SpecimenTray.Compartment>
				))}
			</SpecimenTray>
			<div mix={[raw({ inlineSize: "min(100%, 20rem)" })]}>
				<KeyDrawing />
				<Ruler length={64} aria-label="64 millimetres" />
			</div>
		</div>
	),
};
