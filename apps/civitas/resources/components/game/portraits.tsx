/**
 * The advisors' faces: one flat, original drawing per advisor on their area's colour, with the
 * area's drawing as a small badge, so the advisors' window reads as people talking to the player.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

import type { AdvisorId } from "~/app/services/advisors/matters";

import type { ArtName } from "./art";

import { Art, CATEGORY_COLORS } from "./art";

/** Each advisor's area drawing, shown as the badge on their face and the colour behind it. */
export const ADVISOR_ART: Readonly<Record<AdvisorId, ArtName>> = {
	treasury: "debt",
	utilities: "networks",
	streets: "transport",
	services: "services",
	planning: "zones",
	environment: "land",
	politics: "policies",
};

/** Eyes and a small smile, shared by every face; `y` is the eye line. */
function Features(handle: Handle<{ y?: number; brows?: string }>) {
	return () => {
		let { y = 22, brows } = handle.props;
		return (
			<>
				{brows === undefined ? null : (
					<g stroke={brows} stroke-width="1.6" stroke-linecap="round">
						<path d={`M17 ${y - 3.5}h4`} />
						<path d={`M27 ${y - 3.5}h4`} />
					</g>
				)}
				<g fill="#2b2a33">
					<circle cx="19" cy={y} r="1.6" />
					<circle cx="29" cy={y} r="1.6" />
				</g>
				<path
					d={`M20.5 ${y + 6}q3.5 2.6 7 0`}
					stroke="#7a3b2e"
					stroke-width="1.6"
					fill="none"
					stroke-linecap="round"
				/>
			</>
		);
	};
}

/** Shoulders in `shirt`, with a collar in `collar` when given. */
function Shoulders(handle: Handle<{ shirt: string; collar?: string; children?: RemixNode }>) {
	return () => (
		<>
			<path d="M6 48c1-9 8-13 18-13s17 4 18 13Z" fill={handle.props.shirt} />
			{handle.props.collar === undefined ? null : (
				<path d="M19 35.5l5 5 5-5" fill="none" stroke={handle.props.collar} stroke-width="2.4" />
			)}
			{handle.props.children}
		</>
	);
}

/** The drawing of one advisor's face and shoulders on a 48-unit square. */
function face(advisor: AdvisorId): RemixNode {
	switch (advisor) {
		case "treasury":
			return (
				<>
					<Shoulders shirt="#3f4a5e" collar="#f4efe6" />
					<circle cx="24" cy="9" r="5" fill="#6b6f78" />
					<ellipse cx="24" cy="22" rx="10" ry="11.5" fill="#f2c9a5" />
					<path d="M14 21c0-8 4-12 10-12s10 4 10 12c-3-4-6-6-10-6s-7 2-10 6Z" fill="#6b6f78" />
					<Features />
					<g fill="none" stroke="#2b2a33" stroke-width="1.3">
						<circle cx="19" cy="22" r="3.2" />
						<circle cx="29" cy="22" r="3.2" />
						<path d="M22.2 22h3.6" />
					</g>
				</>
			);
		case "utilities":
			return (
				<>
					<Shoulders shirt="#2f6db5" collar="#1f4f88" />
					<ellipse cx="24" cy="23" rx="10" ry="11" fill="#d9a67c" />
					<path d="M12 17c0-7 5-11 12-11s12 4 12 11Z" fill="#f2b705" />
					<rect x="10" y="16" width="28" height="3.5" rx="1.75" fill="#d39b00" />
					<Features y={23} />
					<path d="M18.5 28.5q5.5-2.5 11 0" stroke="#5b3a24" stroke-width="2.6" fill="none" />
				</>
			);
		case "streets":
			return (
				<>
					<Shoulders shirt="#e8590c" collar="#f8d27a" />
					<g fill="#3b2418">
						<circle cx="15" cy="15" r="5" />
						<circle cx="21" cy="10.5" r="5" />
						<circle cx="28" cy="10.5" r="5" />
						<circle cx="33" cy="15" r="5" />
						<circle cx="13.5" cy="22" r="4.5" />
						<circle cx="34.5" cy="22" r="4.5" />
					</g>
					<ellipse cx="24" cy="23" rx="9.5" ry="11" fill="#a86d47" />
					<path d="M15 17c3-3 6-4 9-4s6 1 9 4c-3-1-6-1.5-9-1.5s-6 .5-9 1.5Z" fill="#3b2418" />
					<Features y={23} />
					<g fill="#f2b705">
						<circle cx="14.2" cy="27" r="1.4" />
						<circle cx="33.8" cy="27" r="1.4" />
					</g>
				</>
			);
		case "services":
			return (
				<>
					<Shoulders shirt="#f4f7f8" collar="#14a39a">
						<path
							d="M17 37q0 6 4 7M31 37q0 6-4 7"
							stroke="#5f6b78"
							stroke-width="1.6"
							fill="none"
						/>
					</Shoulders>
					<ellipse cx="24" cy="22" rx="10" ry="11.5" fill="#e8b98f" />
					<path
						d="M14 19c0-7 4-10.5 10-10.5S34 12 34 19c-2-3-5-4.5-10-4.5S16 16 14 19Z"
						fill="#2b2118"
					/>
					<path
						d="M14.5 24c1 8 4.5 10 9.5 10s8.5-2 9.5-10c-2 3-5 4-9.5 4s-7.5-1-9.5-4Z"
						fill="#2b2118"
					/>
					<Features />
					<g fill="none" stroke="#5f6b78" stroke-width="1.2">
						<circle cx="19" cy="22" r="2.8" />
						<circle cx="29" cy="22" r="2.8" />
						<path d="M21.8 22h4.4" />
					</g>
				</>
			);
		case "planning":
			return (
				<>
					<Shoulders shirt="#8b5cf6" collar="#f4efe6" />
					<path d="M12 30V20c0-8 5-12 12-12s12 4 12 12v10Z" fill="#1d1a24" />
					<ellipse cx="24" cy="22" rx="9.5" ry="11" fill="#7a4a30" />
					<path d="M14 20c1-6 5-9 10-9 4 0 7 2 9.5 5-4 0-8-1-11-3-1 3-4 5-8.5 7Z" fill="#1d1a24" />
					<Features />
					<path d="M33.5 12.5l4-5" stroke="#f2b705" stroke-width="2" stroke-linecap="round" />
				</>
			);
		case "environment":
			return (
				<>
					<Shoulders shirt="#4a7a22" collar="#2f5216" />
					<ellipse cx="24" cy="23" rx="10" ry="11" fill="#e0ad82" />
					<path
						d="M14.5 25c1 7 4.5 9.5 9.5 9.5s8.5-2.5 9.5-9.5c-2 2-5 3-9.5 3s-7.5-1-9.5-3Z"
						fill="#8a5a33"
					/>
					<ellipse cx="24" cy="15" rx="17" ry="3.5" fill="#6b4a2b" />
					<path d="M15 15c0-6 4-9 9-9s9 3 9 9Z" fill="#8a6239" />
					<rect x="15" y="12" width="18" height="2.5" fill="#4a7a22" />
					<Features y={23} />
				</>
			);
		case "politics":
			return (
				<>
					<Shoulders shirt="#2b2f3a">
						<path d="M21 35h6l-3 4Z" fill="#f4efe6" />
						<path d="M23 38.5h2l1.5 9.5h-5Z" fill="#c92a2a" />
					</Shoulders>
					<ellipse cx="24" cy="22" rx="10" ry="11.5" fill="#efc29c" />
					<path
						d="M14 22c-.5-5 1-8 3-9.5-.5 3 0 5 .5 6.5-1.5.5-2.5 1.5-3.5 3ZM34 22c.5-5-1-8-3-9.5.5 3 0 5-.5 6.5 1.5.5 2.5 1.5 3.5 3Z"
						fill="#c9c6c0"
					/>
					<Features brows="#9a958d" />
					<path
						d="M16 27.5q1 1.8 2.5 2M32 27.5q-1 1.8-2.5 2"
						stroke="#d9a17a"
						stroke-width="1.2"
						fill="none"
					/>
				</>
			);
	}
}

/**
 * An advisor's face in a circle of their area's colour, `size` pixels across, with their area's
 * drawing on a small tile at the lower right. Dimmed when they have nothing to say.
 */
export function Portrait(handle: Handle<{ advisor: AdvisorId; size: number; quiet?: boolean }>) {
	return () => {
		let { advisor, size, quiet = false } = handle.props;
		let art = ADVISOR_ART[advisor];
		let color = CATEGORY_COLORS[art] ?? { base: "#666", deep: "#333" };
		let badge = Math.max(12, Math.round(size * 0.42));
		return (
			<span
				aria-hidden="true"
				mix={css({
					position: "relative",
					display: "inline-grid",
					flex: "none",
					inlineSize: `${size}px`,
					blockSize: `${size}px`,
					opacity: quiet ? "0.55" : "1",
					filter: quiet ? "saturate(0.35)" : "none",
				})}
			>
				<svg
					viewBox="0 0 48 48"
					width={size}
					height={size}
					focusable="false"
					mix={css({
						borderRadius: "999px",
						background: `radial-gradient(circle at 50% 35%, color-mix(in oklch, ${color.base} 70%, white), ${color.base})`,
						boxShadow: `0 2px 0 ${color.deep}`,
					})}
				>
					<clipPath id={`portrait-${advisor}`}>
						<circle cx="24" cy="24" r="24" />
					</clipPath>
					<g clip-path={`url(#portrait-${advisor})`}>{face(advisor)}</g>
				</svg>
				<span
					mix={css({
						position: "absolute",
						insetInlineEnd: "-3px",
						insetBlockEnd: "-3px",
						display: "grid",
						placeItems: "center",
						inlineSize: `${badge}px`,
						blockSize: `${badge}px`,
						borderRadius: "6px",
						background: `linear-gradient(180deg, ${color.base}, ${color.deep})`,
						boxShadow: "0 0 0 2px var(--hud-panel-flat, #fff)",
					})}
				>
					<Art name={art} size={Math.round(badge * 0.8)} />
				</span>
			</span>
		);
	};
}
