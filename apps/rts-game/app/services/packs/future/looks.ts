/**
 * How the futuristic game looks: the same solids and figures as any other pack, in metal and light.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Look, Solid } from "~/resources/art/look";

const HULL = "#c3cad4";
const DARK_HULL = "#5d6675";
const DEEP = "#343b48";
const GLASS = "#3f8fb0";
const GLOW = "#6fe6f5";
const SUIT = "#d8dde4";

/** A strip of light. */
function light(x: number, y: number, z: number, size: [number, number]): Solid {
	return { box: [x, y, z, size[0], size[1], 0.05], color: GLOW };
}

/** A pad with a border of the side under a building. */
function pad(size: number): Solid {
	return { box: [0, 0, 0, size - 0.2, size - 0.2, 0.06], color: DARK_HULL };
}

/** What grows and shines by itself. */
const NATURE: Record<string, Look> = {
	fungus: {
		model: {
			solids: [
				{ limb: [0, 0, 0, 0.02, 0, 0.7, 0.09], color: "#cbb596" },
				{ cone: [0, 0, 0.62, 0.42, 0.34], color: "#8a4f9e" },
				{ limb: [0.26, 0.2, 0, 0.26, 0.2, 0.32, 0.06], color: "#cbb596" },
				{ cone: [0.26, 0.2, 0.28, 0.22, 0.2], color: "#a566b8" },
				{ ball: [-0.12, 0.22, 0.76, 0.05], color: "#d9a5e6" },
			],
		},
	},
	"metal-vein": {
		model: {
			solids: [
				{ ball: [-0.12, -0.06, 0.12, 0.3], color: "#5b4d49" },
				{ box: [0.12, 0.04, 0, 0.3, 0.3, 0.36], color: "#9fb0c4", turn: 30 },
				{ box: [-0.16, 0.16, 0, 0.2, 0.2, 0.26], color: "#b9c8da", turn: 60 },
				{ box: [0.26, -0.2, 0, 0.18, 0.18, 0.2], color: "#8c9db2", turn: 15 },
			],
		},
	},
	crystals: {
		model: {
			solids: [
				{ pyramid: [0, 0, 0, 0.3, 0.3, 0.95], color: "#5fd2ea" },
				{ pyramid: [0.24, 0.14, 0, 0.22, 0.22, 0.6], color: "#8be6f7" },
				{ pyramid: [-0.22, 0.1, 0, 0.2, 0.2, 0.5], color: "#46b6d0" },
				{ pyramid: [0.08, -0.26, 0, 0.18, 0.18, 0.42], color: "#7adcf0" },
			],
		},
	},
};

/** Infantry, vehicles and aircraft. */
const UNITS: Record<string, Look> = {
	engineer: {
		figure: {
			cloth: "team",
			legs: "#5a6272",
			head: "visor",
			headColor: "#e6b84a",
			held: "tool",
			pack: DARK_HULL,
		},
	},
	trooper: {
		figure: {
			cloth: "team",
			legs: "#4b5262",
			head: "visor",
			headColor: SUIT,
			held: "rifle",
			pack: DARK_HULL,
		},
	},
	rocketeer: {
		figure: {
			cloth: "team",
			legs: "#4b5262",
			head: "visor",
			headColor: "#8f98a8",
			held: "launcher",
			pack: DEEP,
		},
	},
	medic: {
		figure: {
			cloth: "#eef2f6",
			legs: "#c9d0da",
			head: "visor",
			headColor: "team",
			held: "tool",
			pack: "#d8574a",
		},
	},
	adept: {
		figure: {
			cloth: "#4a3f58",
			legs: "#4a3f58",
			head: "hood",
			headColor: "team",
			held: "blade",
			isRobed: true,
			cape: "team",
		},
	},
	"robot-engineer": {
		figure: {
			cloth: "#8f98a8",
			legs: "#6d7584",
			head: "robot",
			headColor: "team",
			held: "tool",
			skin: "#8f98a8",
		},
	},
	"robot-trooper": {
		figure: {
			cloth: "#b49a78",
			legs: "#8a7559",
			head: "robot",
			headColor: "team",
			held: "rifle",
			skin: "#b49a78",
		},
	},
	"robot-rocketeer": {
		figure: {
			cloth: "#8f98a8",
			legs: "#6d7584",
			head: "robot",
			headColor: "team",
			held: "launcher",
			skin: "#8f98a8",
		},
	},
	speeder: {
		figure: {
			cloth: "team",
			legs: "#4b5262",
			head: "visor",
			headColor: SUIT,
			held: "none",
			mount: { kind: "hover", color: HULL, cloth: "team" },
		},
	},
	tank: {
		model: {
			turns: true,
			recoils: true,
			hover: 0.1,
			solids: [
				{ box: [0, 0, 0, 1, 0.7, 0.22], color: DARK_HULL },
				{ box: [0, 0.3, 0.04, 1.08, 0.2, 0.2], color: HULL },
				{ box: [0, -0.3, 0.04, 1.08, 0.2, 0.2], color: HULL },
				{ box: [-0.08, 0, 0.22, 0.52, 0.44, 0.22], color: "team" },
				{ limb: [0.16, 0, 0.34, 0.78, 0, 0.36, 0.05], color: DEEP },
				{ ball: [-0.16, 0, 0.44, 0.1], color: GLASS },
			],
		},
	},
	artillery: {
		model: {
			turns: true,
			recoils: true,
			solids: [
				{ box: [0, 0, 0.08, 1, 0.56, 0.2], color: DARK_HULL },
				{ box: [-0.1, 0, 0.28, 0.42, 0.4, 0.2], color: "team" },
				{ limb: [-0.2, 0, 0.42, 0.62, 0, 0.95, 0.07], color: HULL },
				{ limb: [0.5, 0, 0.87, 0.68, 0, 0.99, 0.09], color: DEEP },
				...[-0.34, 0, 0.34].flatMap((x): Solid[] => [
					{ wheel: [x, 0.3, 0.12, 0.13], color: DEEP },
					{ wheel: [x, -0.3, 0.12, 0.13], color: DEEP },
				]),
			],
		},
	},
	interceptor: {
		model: {
			turns: true,
			hover: 1.5,
			solids: [
				{ limb: [-0.36, 0, 0.14, 0.5, 0, 0.12, 0.11], color: HULL },
				{ box: [-0.12, 0.36, 0.1, 0.34, 0.6, 0.05], color: "team" },
				{ box: [-0.12, -0.36, 0.1, 0.34, 0.6, 0.05], color: "team" },
				{ ball: [0.2, 0, 0.22, 0.1], color: GLASS },
				{ box: [-0.38, 0, 0.18, 0.18, 0.05, 0.24], color: HULL },
				{ ball: [-0.46, 0, 0.14, 0.08], color: GLOW },
			],
		},
	},
	drone: {
		model: {
			turns: true,
			hover: 1.1,
			solids: [
				{ ball: [0, 0, 0.14, 0.17], color: DARK_HULL },
				{ ball: [0.12, 0, 0.16, 0.08], color: "#ff6a4d" },
				{ limb: [0, 0.1, 0.16, -0.1, 0.32, 0.2, 0.04], color: "team" },
				{ limb: [0, -0.1, 0.16, -0.1, -0.32, 0.2, 0.04], color: "team" },
				{ ball: [-0.1, 0.34, 0.2, 0.08], color: HULL },
				{ ball: [-0.1, -0.34, 0.2, 0.08], color: HULL },
			],
		},
	},
	strider: {
		walker: {
			legs: 2,
			height: 0.75,
			spread: 0.24,
			color: DARK_HULL,
			solids: [
				{ box: [0, 0, 0, 0.7, 0.62, 0.42], color: HULL },
				{ box: [0.38, 0, 0.12, 0.12, 0.4, 0.18], color: GLASS },
				{ box: [-0.05, 0, 0.42, 0.42, 0.42, 0.14], color: "team" },
				{ limb: [0.05, 0.42, 0.18, 0.6, 0.42, 0.16, 0.07], color: DEEP },
				{ limb: [0.05, -0.42, 0.18, 0.6, -0.42, 0.16, 0.07], color: DEEP },
			],
		},
	},
};

/** What engineers build. */
const BUILDINGS: Record<string, Look> = {
	"command-center": {
		model: {
			solids: [
				{ box: [0, 0, 0, 3.7, 3.7, 0.1], color: DARK_HULL },
				{ tube: [-0.3, -0.3, 0.1, 1.35, 0.8], color: HULL },
				{ tube: [-0.3, -0.3, 0.9, 1.42, 0.12], color: "team" },
				{ dome: [-0.3, -0.3, 1.02, 1.05], color: GLASS },
				{ limb: [-0.3, -0.3, 1.9, -0.3, -0.3, 2.8, 0.05], color: HULL },
				{ ball: [-0.3, -0.3, 2.85, 0.12], color: GLOW },
				{ box: [1.35, 0.5, 0.1, 0.7, 1, 0.6], color: HULL },
				{ box: [1.705, 0.5, 0.1, 0.03, 0.6, 0.42], color: DEEP },
				{ box: [0.4, 1.4, 0.1, 1, 0.6, 0.5], color: HULL },
				light(0.4, 1.71, 0.3, [0.7, 0.03]),
				light(1.71, 0.5, 0.56, [0.03, 0.7]),
			],
		},
	},
	habitat: {
		model: {
			solids: [
				pad(2),
				{ dome: [0, 0, 0.06, 0.78], color: HULL },
				{ tube: [0, 0, 0.06, 0.8, 0.12], color: "team" },
				{ box: [0.7, 0.1, 0.06, 0.3, 0.4, 0.4], color: DARK_HULL },
				{ box: [0.86, 0.1, 0.06, 0.03, 0.26, 0.3], color: GLOW },
				{ ball: [0, 0, 0.84, 0.12], color: GLASS },
			],
		},
	},
	reactor: {
		model: {
			solids: [
				pad(2),
				{ tube: [0, 0, 0.06, 0.62, 0.42], color: DARK_HULL },
				{ tube: [0, 0, 0.48, 0.4, 0.62], color: GLOW },
				{ tube: [0, 0, 1.1, 0.56, 0.16], color: "team" },
				{ limb: [0.6, 0.6, 0.06, 0.4, 0.4, 1.16, 0.06], color: HULL },
				{ limb: [-0.6, 0.6, 0.06, -0.4, 0.4, 1.16, 0.06], color: HULL },
				{ limb: [0.6, -0.6, 0.06, 0.4, -0.4, 1.16, 0.06], color: HULL },
			],
		},
	},
	greenhouse: {
		model: {
			solids: [
				pad(2),
				{ box: [0, 0, 0.06, 1.5, 1.2, 0.28], color: HULL },
				{ box: [0, 0, 0.34, 1.4, 1.1, 0.3], color: "#63a95a" },
				{ roof: [0, 0, 0.64, 1.44, 1.14, 0.34], color: "#8fd0b0", along: "x" },
				{ box: [0.76, 0, 0.12, 0.03, 0.4, 0.3], color: "team" },
			],
		},
	},
	refinery: {
		model: {
			solids: [
				pad(2),
				{ tube: [-0.35, -0.35, 0.06, 0.42, 1], color: HULL },
				{ dome: [-0.35, -0.35, 1.06, 0.42], color: "team" },
				{ box: [0.35, 0.25, 0.06, 0.8, 0.9, 0.5], color: DARK_HULL },
				{ limb: [-0.2, -0.1, 0.8, 0.35, 0.2, 0.6, 0.07], color: "#d59b46" },
				light(0.35, 0.71, 0.3, [0.5, 0.03]),
			],
		},
	},
	quarters: {
		model: {
			solids: [
				pad(3),
				{ box: [-0.3, 0, 0.06, 1.8, 2.4, 0.8], color: HULL },
				{ box: [-0.3, 0, 0.86, 1.5, 2.1, 0.16], color: "team" },
				{ box: [0.61, 0.3, 0.06, 0.04, 0.6, 0.6], color: DEEP },
				light(0.61, 0.3, 0.7, [0.05, 0.7]),
				{ box: [0.61, -0.7, 0.4, 0.04, 0.5, 0.2], color: GLASS },
				{ limb: [-0.8, -0.8, 1.02, -0.8, -0.8, 1.8, 0.03], color: DARK_HULL },
				{ ball: [-0.8, -0.8, 1.82, 0.08], color: "#ff6a4d" },
			],
		},
	},
	factory: {
		model: {
			solids: [
				pad(3),
				{ box: [-0.2, -0.2, 0.06, 2.2, 2.2, 0.95], color: DARK_HULL },
				{ box: [-0.2, -0.2, 1.01, 2.3, 2.3, 0.12], color: "team" },
				{ box: [0.91, -0.2, 0.06, 0.04, 1.3, 0.75], color: DEEP },
				light(0.92, -0.2, 0.86, [0.04, 1.3]),
				{ tube: [-0.8, -0.8, 1.13, 0.24, 0.8], color: HULL },
				{ tube: [-0.2, -0.8, 1.13, 0.24, 0.6], color: HULL },
				{ box: [0.4, 0.92, 0.2, 0.7, 0.04, 0.4], color: GLASS },
			],
		},
	},
	airfield: {
		model: {
			solids: [
				{ box: [0, 0, 0, 2.8, 2.8, 0.12], color: DARK_HULL },
				{ tube: [0.35, 0.35, 0.12, 0.92, 0.04], color: "team" },
				{ tube: [0.35, 0.35, 0.16, 0.74, 0.03], color: DEEP },
				{ box: [-0.95, -0.95, 0.12, 0.7, 0.7, 1.3], color: HULL },
				{ box: [-0.95, -0.95, 1.42, 0.92, 0.92, 0.32], color: GLASS },
				{ box: [-0.95, -0.95, 1.74, 0.96, 0.96, 0.08], color: "team" },
				light(1.36, 0, 0.12, [0.05, 2.4]),
				light(0, 1.36, 0.12, [2.4, 0.05]),
			],
		},
	},
	laboratory: {
		model: {
			solids: [
				pad(2),
				{ box: [0, 0, 0.06, 1.4, 1.4, 0.55], color: HULL },
				{ dome: [0, 0, 0.66, 0.56], color: "#9a6fd0" },
				{ box: [0.71, 0.2, 0.06, 0.04, 0.4, 0.4], color: DEEP },
				{ box: [0.2, 0.71, 0.24, 0.7, 0.04, 0.18], color: GLOW },
				{ box: [0, 0, 0.61, 1.44, 1.44, 0.05], color: "team" },
			],
		},
	},
	turret: {
		model: {
			recoils: true,
			solids: [
				{ box: [0, 0, 0, 0.84, 0.84, 0.16], color: DARK_HULL },
				{ tube: [0, 0, 0.16, 0.26, 0.7], color: HULL },
				{ box: [0, 0, 0.86, 0.5, 0.5, 0.3], color: "team" },
				{ limb: [0.2, 0.1, 1.02, 0.62, 0.3, 1.02, 0.05], color: DEEP },
				{ limb: [0.1, 0.2, 1.02, 0.3, 0.62, 1.02, 0.05], color: DEEP },
			],
		},
	},
};

/** Every look of the futuristic game. */
export const LOOKS: Record<string, Look> = { ...NATURE, ...UNITS, ...BUILDINGS };
