/**
 * The HUD's own illustrated pictures: a flat, coloured drawing for each rail category, tool,
 * road and building, drawn as small SVGs so they stay crisp at any size and in either theme.
 * Every drawing is original to the game and keyed by the ids the catalog and rail already use.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

/** A drawing the HUD can show; building drawings are keyed by catalog id, falling back by category. */
export type ArtName =
	| "inspect"
	| "land"
	| "zones"
	| "transport"
	| "networks"
	| "services"
	| "views"
	| "game"
	| "city"
	| "why"
	| "policies"
	| "debt"
	| "trends"
	| "grade"
	| "demolish"
	| "reservoir"
	| "dredge"
	| "buy-land"
	| "road"
	| "zone:residential"
	| "zone:commercial"
	| "zone:industrial"
	| "zone:mixed"
	| "zone:none"
	| "house"
	| "shop"
	| "factory"
	| "school"
	| "clinic"
	| "generator"
	| "solar"
	| "waterPump"
	| "well"
	| "park"
	| "port"
	| "line:electricity"
	| "line:water"
	| "line:sewer"
	| "line:drain"
	| "people"
	| "coins"
	| "clock"
	| "saved"
	| "saving"
	| "save-failed";

/** The colour each rail category's tile is painted in, so a category reads the same everywhere. */
export const CATEGORY_COLORS: Readonly<Record<string, { base: string; deep: string }>> = {
	inspect: { base: "#5d7396", deep: "#3c4d68" },
	land: { base: "#6faa3a", deep: "#4a7a22" },
	zones: { base: "#8b5cf6", deep: "#6236c9" },
	transport: { base: "#56677d", deep: "#364456" },
	networks: { base: "#f2a516", deep: "#c07a05" },
	services: { base: "#14a39a", deep: "#0b766f" },
	views: { base: "#6d4ad8", deep: "#4a2fa6" },
	game: { base: "#6b7280", deep: "#454b55" },
	city: { base: "#3c6fe0", deep: "#2448a8" },
	why: { base: "#ec4f86", deep: "#b42a5c" },
	policies: { base: "#5b55e0", deep: "#3a35aa" },
	debt: { base: "#27a35a", deep: "#17723c" },
	trends: { base: "#1d97d0", deep: "#126c97" },
};

/** Ink for drawings on a coloured tile: a warm white body and a soft shade for depth. */
const LIGHT = "#fffaf0";
const SHADE = "rgba(0, 0, 0, 0.22)";

/** The shapes of each drawing, on a 48-unit square. */
function shapes(name: ArtName): RemixNode {
	switch (name) {
		case "inspect":
			return (
				<>
					<circle cx="21" cy="21" r="11" fill={LIGHT} />
					<circle cx="21" cy="21" r="7" fill="#9fd3ff" />
					<path
						d="M17 18a5 5 0 0 1 6-3"
						stroke="#fff"
						stroke-width="2.5"
						stroke-linecap="round"
						fill="none"
					/>
					<rect
						x="30"
						y="29"
						width="7"
						height="14"
						rx="3"
						transform="rotate(-45 33.5 36)"
						fill={LIGHT}
					/>
					<rect
						x="30"
						y="35"
						width="7"
						height="8"
						rx="3"
						transform="rotate(-45 33.5 39)"
						fill={SHADE}
					/>
				</>
			);
		case "land":
			return (
				<>
					<path d="M4 38 L17 18 L26 30 L32 22 L44 38 Z" fill={LIGHT} />
					<path d="M17 18 L21 24 L17 26 L13 24 Z" fill="#fff" />
					<path d="M4 38 L44 38 L44 42 L4 42 Z" fill={SHADE} />
					<path d="M32 22 L36 27 L28 27 Z" fill={SHADE} />
				</>
			);
		case "zones":
			return (
				<>
					<rect x="6" y="8" width="16" height="16" rx="3" fill="#7ee08a" />
					<rect x="26" y="8" width="16" height="16" rx="3" fill="#8fb4ff" />
					<rect x="6" y="28" width="16" height="12" rx="3" fill="#ffd66b" />
					<rect x="26" y="28" width="16" height="12" rx="3" fill={LIGHT} />
					<path d="M6 37h36v3a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3Z" fill={SHADE} />
				</>
			);
		case "transport":
		case "road":
			return (
				<>
					<path d="M14 44 L20 4 L28 4 L34 44 Z" fill="#2d3440" />
					<path d="M14 44 L20 4 L21.5 4 L16 44 Z" fill={LIGHT} />
					<path d="M34 44 L28 4 L26.5 4 L32 44 Z" fill={LIGHT} />
					<rect x="22.6" y="7" width="2.8" height="7" rx="1" fill="#ffd23f" />
					<rect x="22.4" y="19" width="3.2" height="8" rx="1" fill="#ffd23f" />
					<rect x="22.2" y="32" width="3.6" height="9" rx="1" fill="#ffd23f" />
				</>
			);
		case "networks":
			return (
				<>
					<path d="M22 4 L10 26 H20 L16 44 L32 18 H22 L28 4 Z" fill={LIGHT} />
					<path d="M16 44 L32 18 H27 Z" fill={SHADE} />
					<path d="M37 24 C41 30 43 33 43 36 a6 6 0 0 1 -12 0 c0 -3 2 -6 6 -12 Z" fill="#7fd0ff" />
					<path
						d="M34 36 a3 3 0 0 0 3 3"
						stroke="#fff"
						stroke-width="2"
						fill="none"
						stroke-linecap="round"
					/>
				</>
			);
		case "services":
			return (
				<>
					<path d="M6 18 L24 6 L42 18 Z" fill={LIGHT} />
					<rect x="8" y="18" width="32" height="4" fill={LIGHT} />
					<rect x="11" y="23" width="5" height="14" fill={LIGHT} />
					<rect x="21.5" y="23" width="5" height="14" fill={LIGHT} />
					<rect x="32" y="23" width="5" height="14" fill={LIGHT} />
					<rect x="6" y="37" width="36" height="5" rx="1" fill={LIGHT} />
					<rect x="6" y="40" width="36" height="2" fill={SHADE} />
					<circle cx="24" cy="13" r="2.5" fill={SHADE} />
				</>
			);
		case "views":
			return (
				<>
					<path d="M24 26 L44 34 L24 42 L4 34 Z" fill={SHADE} />
					<path d="M24 20 L44 28 L24 36 L4 28 Z" fill="#c9b8ff" />
					<path d="M24 8 L44 16 L24 24 L4 16 Z" fill={LIGHT} />
					<path d="M24 12 L34 16 L24 20 L14 16 Z" fill="#9fd3ff" />
				</>
			);
		case "game":
			return (
				<>
					<path
						d="M21 4h6l1 5 4 2 4-3 4 4-3 4 2 4 5 1v6l-5 1-2 4 3 4-4 4-4-3-4 2-1 5h-6l-1-5-4-2-4 3-4-4 3-4-2-4-5-1v-6l5-1 2-4-3-4 4-4 4 3 4-2Z"
						fill={LIGHT}
					/>
					<circle cx="24" cy="24" r="7" fill={SHADE} />
					<circle cx="24" cy="24" r="4" fill={LIGHT} />
				</>
			);
		case "city":
			return (
				<>
					<rect x="5" y="22" width="10" height="20" rx="1" fill={LIGHT} />
					<rect x="17" y="8" width="13" height="34" rx="1" fill={LIGHT} />
					<rect x="32" y="16" width="11" height="26" rx="1" fill={LIGHT} />
					<g fill="#9fd3ff">
						<rect x="20" y="12" width="3" height="3" />
						<rect x="25" y="12" width="3" height="3" />
						<rect x="20" y="18" width="3" height="3" />
						<rect x="25" y="18" width="3" height="3" />
						<rect x="20" y="24" width="3" height="3" />
						<rect x="25" y="24" width="3" height="3" />
						<rect x="35" y="20" width="5" height="3" />
						<rect x="35" y="26" width="5" height="3" />
						<rect x="8" y="26" width="4" height="3" />
					</g>
					<rect x="4" y="40" width="40" height="3" fill={SHADE} />
				</>
			);
		case "why":
			return (
				<>
					<path
						d="M6 9h22a4 4 0 0 1 4 4v11a4 4 0 0 1-4 4H16l-7 6v-6H6a4 4 0 0 1-4-4V13a4 4 0 0 1 4-4Z"
						fill={LIGHT}
					/>
					<g fill="#b42a5c">
						<circle cx="11" cy="18.5" r="2" />
						<circle cx="17" cy="18.5" r="2" />
						<circle cx="23" cy="18.5" r="2" />
					</g>
					<path
						d="M24 21h18a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4h-2v6l-7-6h-9a4 4 0 0 1-4-4v-9a4 4 0 0 1 4-4Z"
						fill="#ffd1e0"
						stroke="#b42a5c"
						stroke-width="2"
					/>
					<path
						d="M29 28h11M29 32.5h7"
						stroke="#b42a5c"
						stroke-width="2.4"
						stroke-linecap="round"
					/>
				</>
			);
		case "policies":
			return (
				<>
					<rect x="9" y="5" width="28" height="38" rx="3" fill={LIGHT} />
					<g fill="#b9b6f5">
						<rect x="14" y="11" width="18" height="3" rx="1.5" />
						<rect x="14" y="17" width="18" height="3" rx="1.5" />
						<rect x="14" y="23" width="12" height="3" rx="1.5" />
					</g>
					<circle cx="33" cy="36" r="8" fill="#ff8a3d" />
					<circle cx="33" cy="36" r="4.5" fill="#ffc28f" />
					<path d="M28 42 l-2 6 4-2 3 3 1-7" fill="#ff8a3d" />
				</>
			);
		case "debt":
			return (
				<>
					<ellipse cx="24" cy="38" rx="15" ry="5" fill={SHADE} />
					<rect x="9" y="28" width="30" height="9" rx="4.5" fill="#ffd23f" />
					<rect x="9" y="19" width="30" height="9" rx="4.5" fill="#ffe27a" />
					<rect x="9" y="10" width="30" height="9" rx="4.5" fill="#fff0b3" />
					<path
						d="M24 11.5v6M21 13h4.5a1.5 1.5 0 0 1 0 3H21"
						stroke="#c07a05"
						stroke-width="1.8"
						fill="none"
					/>
				</>
			);
		case "trends":
			return (
				<>
					<rect x="6" y="30" width="7" height="12" rx="1.5" fill={LIGHT} />
					<rect x="16" y="24" width="7" height="18" rx="1.5" fill={LIGHT} />
					<rect x="26" y="18" width="7" height="24" rx="1.5" fill={LIGHT} />
					<rect x="36" y="10" width="7" height="32" rx="1.5" fill={LIGHT} />
					<path
						d="M6 24 L19 15 L28 18 L42 5"
						stroke="#ffd23f"
						stroke-width="3.5"
						fill="none"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				</>
			);
		case "grade":
			return (
				<>
					<path d="M4 40 L16 22 L24 32 L44 32 L44 40 Z" fill="#c9965c" />
					<path d="M24 32 L44 32 L44 35 L24 35 Z" fill="#a87843" />
					<rect x="26" y="10" width="16" height="10" rx="2" fill="#ffd23f" />
					<rect x="22" y="20" width="22" height="5" rx="1.5" fill="#46505e" />
					<circle cx="27" cy="27" r="3" fill="#2d3440" />
					<circle cx="39" cy="27" r="3" fill="#2d3440" />
					<rect x="29" y="12" width="6" height="5" rx="1" fill="#9fd3ff" />
				</>
			);
		case "dredge":
			return (
				<>
					<rect x="2" y="30" width="44" height="14" rx="4" fill="#4f8fbf" />
					<path
						d="M6 36 Q11 33 16 36 T26 36 T36 36"
						stroke="#bfe0f5"
						stroke-width="2"
						fill="none"
					/>
					<path d="M8 28 L38 28 L34 34 L12 34 Z" fill="#d9822b" />
					<rect x="16" y="20" width="10" height="8" rx="1.5" fill="#f2f2f2" />
					<path d="M26 22 L40 10" stroke="#46505e" stroke-width="3" stroke-linecap="round" />
					<path d="M38 8 L44 8 L44 15 L39 15 Z" fill="#8d8160" />
				</>
			);
		case "reservoir":
			return (
				<>
					<rect x="4" y="12" width="40" height="30" rx="6" fill="#9b8f68" />
					<rect x="9" y="17" width="30" height="20" rx="4" fill="#4f8fbf" />
					<path d="M12 25 Q17 22 22 25 T32 25" stroke="#bfe0f5" stroke-width="2" fill="none" />
					<path d="M14 31 Q19 28 24 31 T34 31" stroke="#bfe0f5" stroke-width="2" fill="none" />
					<path d="M44 20 Q47 27 44 34" stroke="#4f8fbf" stroke-width="3" fill="none" />
				</>
			);
		case "buy-land":
			return (
				<>
					<rect x="5" y="26" width="38" height="16" rx="2" fill="#8cc36a" />
					<path
						d="M5 26 H43 V42 H5 Z"
						fill="none"
						stroke="#fff"
						stroke-width="1.5"
						stroke-dasharray="3 2.5"
					/>
					<rect x="22.5" y="10" width="3" height="24" rx="1" fill="#8a5a32" />
					<rect x="12" y="6" width="24" height="12" rx="2" fill="#ffc94a" />
					<text x="24" y="15.5" text-anchor="middle" font-size="9" font-weight="800" fill="#5b3d00">
						$
					</text>
				</>
			);
		case "demolish":
			return (
				<>
					<path d="M30 4 L30 22" stroke="#46505e" stroke-width="2.5" />
					<circle cx="30" cy="27" r="7" fill="#2d3440" />
					<circle cx="28" cy="25" r="2" fill="#6b7686" />
					<rect x="5" y="22" width="15" height="20" fill="#e07a5f" />
					<path d="M20 22 L14 28 L20 32 Z" fill="#fff" opacity="0.7" />
					<g fill="#fff" opacity="0.8">
						<rect x="8" y="26" width="3" height="3" />
						<rect x="8" y="33" width="3" height="3" />
					</g>
					<circle cx="24" cy="38" r="2" fill="#e07a5f" />
					<circle cx="27" cy="34" r="1.5" fill="#e07a5f" />
					<rect x="4" y="42" width="40" height="2" fill="#a07a52" />
				</>
			);
		case "zone:residential":
			return lot("#2f9e44", "#7ee08a");
		case "zone:commercial":
			return lot("#3b6fd8", "#8fb4ff");
		case "zone:industrial":
			return lot("#c99410", "#ffd66b");
		case "zone:mixed":
			return lot("#159e95", "#7fe3da");
		case "zone:none":
			return (
				<>
					<rect
						x="6"
						y="10"
						width="36"
						height="30"
						rx="4"
						fill="#d9d3c7"
						stroke="#8b8478"
						stroke-width="2"
						stroke-dasharray="4 3"
					/>
					<path
						d="M15 19 L33 33 M33 19 L15 33"
						stroke="#e5484d"
						stroke-width="4"
						stroke-linecap="round"
					/>
				</>
			);
		case "house":
			return (
				<>
					<path d="M6 22 L24 8 L42 22 Z" fill="#e5484d" />
					<rect x="10" y="22" width="28" height="18" fill="#fff1d6" />
					<rect x="20" y="28" width="8" height="12" fill="#8a5a3b" />
					<rect x="13" y="26" width="5" height="5" fill="#7fd0ff" />
					<rect x="30" y="26" width="5" height="5" fill="#7fd0ff" />
					<rect x="31" y="10" width="4" height="8" fill="#a33" />
					<rect x="4" y="40" width="40" height="3" rx="1.5" fill="#6faa3a" />
				</>
			);
		case "shop":
			return (
				<>
					<rect x="8" y="14" width="32" height="27" fill="#fff1d6" />
					<path
						d="M6 14 h36 v6 a4 4 0 0 1 -6 0 a4 4 0 0 1 -6 0 a4 4 0 0 1 -6 0 a4 4 0 0 1 -6 0 a4 4 0 0 1 -6 0 a4 4 0 0 1 -6 0 Z"
						fill="#3b6fd8"
					/>
					<path
						d="M12 14 h6 v6 a3 3 0 0 1 -6 0Z M24 14 h6 v6 a3 3 0 0 1 -6 0Z M36 14 h6 v6 a3 3 0 0 1 -6 0Z"
						fill="#fff"
					/>
					<rect x="12" y="25" width="14" height="10" fill="#7fd0ff" />
					<rect x="29" y="25" width="7" height="16" fill="#5a3d2b" />
					<rect x="4" y="41" width="40" height="3" rx="1.5" fill="#9aa3ad" />
				</>
			);
		case "factory":
			return (
				<>
					<path d="M4 42 V24 L14 18 V24 L24 18 V24 L34 18 V42 Z" fill="#d9a514" />
					<rect x="35" y="8" width="7" height="34" fill="#8b6a12" />
					<circle cx="39" cy="5" r="3" fill="#cfd6dd" />
					<circle cx="43" cy="2" r="2" fill="#cfd6dd" />
					<g fill="#fff3c4">
						<rect x="8" y="30" width="5" height="5" />
						<rect x="17" y="30" width="5" height="5" />
						<rect x="26" y="30" width="5" height="5" />
					</g>
					<rect x="4" y="42" width="40" height="2" fill="#6b5410" />
				</>
			);
		case "school":
			return (
				<>
					<rect x="6" y="20" width="36" height="21" fill="#f2e4ff" />
					<path d="M4 20 L24 9 L44 20 Z" fill="#9c5fd4" />
					<rect x="22" y="2" width="1.5" height="9" fill="#6b3fa0" />
					<path d="M23.5 2 h7 l-2 2.5 2 2.5 h-7 Z" fill="#ff6b6b" />
					<circle cx="24" cy="16" r="2.5" fill="#fff" />
					<rect x="20" y="30" width="8" height="11" fill="#6b3fa0" />
					<g fill="#7fd0ff">
						<rect x="10" y="25" width="6" height="5" />
						<rect x="32" y="25" width="6" height="5" />
						<rect x="10" y="33" width="6" height="5" />
						<rect x="32" y="33" width="6" height="5" />
					</g>
				</>
			);
		case "clinic":
			return (
				<>
					<rect
						x="6"
						y="12"
						width="36"
						height="30"
						rx="2"
						fill="#f4f8fb"
						stroke="#c7d3dc"
						stroke-width="1.5"
					/>
					<rect x="19" y="16" width="10" height="20" rx="1.5" fill="#e5484d" />
					<rect x="14" y="21" width="20" height="10" rx="1.5" fill="#e5484d" />
					<rect x="6" y="38" width="36" height="4" fill="#c7d3dc" />
				</>
			);
		case "generator":
			return (
				<>
					<rect x="6" y="20" width="30" height="20" rx="3" fill="#f08c2e" />
					<rect x="10" y="24" width="14" height="10" rx="1.5" fill="#46505e" />
					<path d="M15 25 L12 30 H16 L14 34 L20 28 H16 L18 25 Z" fill="#ffd23f" />
					<rect x="30" y="8" width="5" height="12" fill="#6b7686" />
					<circle cx="34" cy="5" r="3" fill="#cfd6dd" />
					<circle cx="39" cy="3" r="2" fill="#cfd6dd" />
					<rect x="4" y="40" width="34" height="3" rx="1.5" fill="#46505e" />
				</>
			);
		case "solar":
			return (
				<>
					<circle cx="38" cy="8" r="5" fill="#ffd23f" />
					<path d="M6 34 L14 16 H42 L34 34 Z" fill="#2c5ea8" />
					<path
						d="M15.5 22 H40 M12.5 28 H37 M23 16 L17 34 M32 16 L26 34"
						stroke="#8fc2ff"
						stroke-width="1.5"
					/>
					<rect x="18" y="34" width="4" height="8" fill="#6b7686" />
					<rect x="12" y="42" width="16" height="2" rx="1" fill="#6b7686" />
				</>
			);
		case "waterPump":
			return (
				<>
					<rect x="8" y="16" width="20" height="24" rx="3" fill="#3a8fd8" />
					<rect x="12" y="20" width="12" height="6" rx="1" fill="#bfe4ff" />
					<rect x="28" y="22" width="12" height="6" rx="1" fill="#6b7686" />
					<rect x="36" y="22" width="6" height="14" rx="1" fill="#6b7686" />
					<path
						d="M39 38 C41 41 42 42 42 43.5 a3 3 0 0 1 -6 0 c0 -1.5 1 -2.5 3 -5.5Z"
						fill="#7fd0ff"
					/>
					<rect x="4" y="40" width="28" height="3" rx="1.5" fill="#26476b" />
				</>
			);
		case "well":
			return (
				<>
					<rect x="10" y="10" width="3" height="20" fill="#8a5a3b" />
					<rect x="35" y="10" width="3" height="20" fill="#8a5a3b" />
					<path d="M6 12 L24 4 L42 12 Z" fill="#b5523b" />
					<rect x="12" y="16" width="24" height="2" fill="#5a3d2b" />
					<path d="M24 18 V24" stroke="#5a3d2b" stroke-width="1.5" />
					<rect x="21" y="24" width="6" height="5" rx="1" fill="#c9965c" />
					<rect x="8" y="30" width="32" height="12" rx="3" fill="#a9b0b8" />
					<path
						d="M8 34 H40 M8 38 H40 M18 30 V34 M30 34 V38 M18 38 V42"
						stroke="#7d858e"
						stroke-width="1.2"
					/>
				</>
			);
		case "park":
			return (
				<>
					<rect x="4" y="34" width="40" height="9" rx="3" fill="#6faa3a" />
					<rect x="22" y="24" width="4" height="13" fill="#8a5a3b" />
					<circle cx="24" cy="16" r="11" fill="#3f9a3a" />
					<circle cx="18" cy="13" r="5" fill="#5ab84f" />
					<circle cx="10" cy="30" r="5" fill="#4ca842" />
					<circle cx="38" cy="30" r="5" fill="#4ca842" />
					<path d="M30 40 h10" stroke="#8a5a3b" stroke-width="2" />
				</>
			);
		case "port":
			return (
				<>
					<rect x="4" y="34" width="40" height="10" fill="#3a8fd8" />
					<path
						d="M4 37 q5 -3 10 0 t10 0 t10 0 t10 0"
						stroke="#bfe4ff"
						stroke-width="1.5"
						fill="none"
					/>
					<path d="M8 28 H38 L34 35 H12 Z" fill="#e5484d" />
					<rect x="14" y="22" width="7" height="6" fill="#ffd23f" />
					<rect x="22" y="22" width="7" height="6" fill="#3fa34d" />
					<path d="M34 4 V28 M34 6 H44 M42 6 V14" stroke="#f08c2e" stroke-width="2.5" />
				</>
			);
		case "people":
			return (
				<>
					<circle cx="17" cy="15" r="7" fill="#ffd9b3" />
					<path d="M5 42 a12 12 0 0 1 24 0 Z" fill="#3c6fe0" />
					<circle cx="33" cy="18" r="6" fill="#f3c08f" />
					<path d="M23 42 a10 10 0 0 1 20 0 Z" fill="#ec4f86" />
				</>
			);
		case "coins":
			return (
				<>
					<ellipse cx="22" cy="34" rx="15" ry="7" fill="#c07a05" />
					<ellipse cx="22" cy="31" rx="15" ry="7" fill="#ffd23f" />
					<ellipse cx="28" cy="20" rx="15" ry="7" fill="#c07a05" />
					<ellipse cx="28" cy="17" rx="15" ry="7" fill="#ffe27a" />
					<ellipse cx="28" cy="17" rx="8" ry="3.5" fill="#ffd23f" />
				</>
			);
		case "clock":
			return (
				<>
					<circle cx="24" cy="25" r="18" fill="#fffaf0" stroke="#5d7396" stroke-width="4" />
					<path
						d="M24 14 V25 L31 30"
						stroke="#2d3440"
						stroke-width="3.5"
						fill="none"
						stroke-linecap="round"
					/>
					<rect x="20" y="2" width="8" height="5" rx="1.5" fill="#5d7396" />
				</>
			);
		case "saved":
			return (
				<>
					<rect x="6" y="6" width="30" height="34" rx="4" fill="#5d7396" />
					<rect x="12" y="6" width="16" height="11" rx="1.5" fill="#dfe7f2" />
					<rect x="12" y="25" width="18" height="15" rx="1.5" fill="#fffaf0" />
					<circle cx="34" cy="34" r="11" fill="#27a35a" stroke="#fffaf0" stroke-width="2.5" />
					<path
						d="M29 34 L33 38 L40 30"
						stroke="#fff"
						stroke-width="3.5"
						fill="none"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				</>
			);
		case "saving":
			return (
				<>
					<rect x="6" y="6" width="30" height="34" rx="4" fill="#5d7396" />
					<rect x="12" y="6" width="16" height="11" rx="1.5" fill="#dfe7f2" />
					<rect x="12" y="25" width="18" height="15" rx="1.5" fill="#fffaf0" />
					<circle cx="34" cy="34" r="11" fill="#8f877a" stroke="#fffaf0" stroke-width="2.5" />
					<circle cx="29.5" cy="34" r="2" fill="#fff" />
					<circle cx="34" cy="34" r="2" fill="#fff" />
					<circle cx="38.5" cy="34" r="2" fill="#fff" />
				</>
			);
		case "save-failed":
			return (
				<>
					<rect x="6" y="6" width="30" height="34" rx="4" fill="#5d7396" />
					<rect x="12" y="6" width="16" height="11" rx="1.5" fill="#dfe7f2" />
					<rect x="12" y="25" width="18" height="15" rx="1.5" fill="#fffaf0" />
					<circle cx="34" cy="34" r="11" fill="#e5484d" stroke="#fffaf0" stroke-width="2.5" />
					<path d="M34 28 V35" stroke="#fff" stroke-width="3.5" stroke-linecap="round" />
					<circle cx="34" cy="39.5" r="2" fill="#fff" />
				</>
			);
		case "line:electricity":
			return (
				<>
					<path d="M12 6 V42 M36 6 V42" stroke="#8a5a3b" stroke-width="3" />
					<path d="M7 11 H17 M31 11 H41" stroke="#8a5a3b" stroke-width="2.5" />
					<path
						d="M8 12 Q24 22 40 12 M16 12 Q24 18 32 12"
						stroke="#2d3440"
						stroke-width="1.6"
						fill="none"
					/>
					<path d="M24 22 L20 30 H24 L22 37 L29 27 H25 L27 22 Z" fill="#ffd23f" />
				</>
			);
		case "line:water":
			return pipe("#3a8fd8", "#bfe4ff");
		case "line:sewer":
			return pipe("#7a6a52", "#c9b99a");
		case "line:drain":
			return pipe("#4b5d73", "#9fb3c8");
	}
}

/** A zoned lot: a coloured block with a darker footing, in the zone's map colours. */
function lot(deep: string, light: string): RemixNode {
	return (
		<>
			<rect x="6" y="12" width="36" height="28" rx="4" fill={light} />
			<rect x="6" y="34" width="36" height="6" rx="2" fill={deep} />
			<rect x="12" y="18" width="10" height="10" rx="1.5" fill={deep} opacity="0.55" />
			<rect x="26" y="18" width="10" height="10" rx="1.5" fill={deep} opacity="0.35" />
		</>
	);
}

/** A buried main: a pipe in the network's colour with a joint and the flow it carries. */
function pipe(body: string, flow: string): RemixNode {
	return (
		<>
			<rect x="4" y="18" width="40" height="12" rx="6" fill={body} />
			<rect x="4" y="21" width="40" height="3" rx="1.5" fill={flow} opacity="0.7" />
			<rect x="20" y="15" width="8" height="18" rx="2" fill={body} />
			<rect x="20" y="15" width="8" height="18" rx="2" fill="rgba(0,0,0,0.18)" />
		</>
	);
}

/** One illustrated drawing; decorative, since the button or card it sits in carries the name. */
export function Art(handle: Handle<{ name: ArtName; size?: number | string }>) {
	return () => {
		let { name, size = 28 } = handle.props;
		return (
			<svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" focusable="false">
				{shapes(name)}
			</svg>
		);
	};
}

/** The drawing for a catalog building id, falling back to its category's drawing. */
export function buildingArt(id: string, category: string): ArtName {
	if (isArt(id)) return id;
	switch (category) {
		case "residential":
			return "house";
		case "commercial":
			return "shop";
		case "industrial":
			return "factory";
		case "education":
			return "school";
		case "health":
			return "clinic";
		case "power":
			return "generator";
		case "water":
			return "waterPump";
		default:
			return "park";
	}
}

/** Whether `name` has a drawing of its own. */
export function isArt(name: string): name is ArtName {
	return ART_NAMES.has(name);
}

/** Every drawing's name, to tell an id with its own drawing from one that falls back. */
const ART_NAMES: ReadonlySet<string> = new Set<ArtName>([
	"inspect",
	"land",
	"zones",
	"transport",
	"networks",
	"services",
	"views",
	"game",
	"city",
	"why",
	"policies",
	"debt",
	"trends",
	"grade",
	"demolish",
	"reservoir",
	"dredge",
	"buy-land",
	"road",
	"zone:residential",
	"zone:commercial",
	"zone:industrial",
	"zone:mixed",
	"zone:none",
	"house",
	"shop",
	"factory",
	"school",
	"clinic",
	"generator",
	"solar",
	"waterPump",
	"well",
	"park",
	"port",
	"line:electricity",
	"line:water",
	"line:sewer",
	"line:drain",
	"people",
	"coins",
	"clock",
	"saved",
	"saving",
	"save-failed",
]);
