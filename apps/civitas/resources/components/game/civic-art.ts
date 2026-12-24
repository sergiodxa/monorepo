/**
 * Schools, universities and health buildings from above. A school is told by its brick wings and playing
 * field, higher education by its quadrangle, dome or lecture hall, and health by a red cross whose building
 * says the rest: a small post, ambulances at a canopy, long wards, or theatres under their skylights.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Lot, Plan, Solid, Spot } from "./lot";

import { PAVING, YARD, helipad } from "./drawing";
import {
	DECKS,
	ROOFS,
	ambulance,
	awayFromSun,
	disc,
	fans,
	ground,
	grove,
	hall,
	lines,
	outline,
	parking,
	patch,
	place,
	plant,
	ring,
	slab,
} from "./lot";

/** Tarmac of a forecourt or an ambulance bay. */
const TARMAC = "#9a9fa3";

/** A mown pitch with its white lines: touchlines, halfway line and centre circle. */
function pitchField(lot: Lot, x: number, y: number, width: number, height: number) {
	patch(lot, x, y, width, height, "#6aa84f");
	let bands = 6;
	for (let index = 0; index < bands; index += 2) {
		patch(lot, x + (width * index) / bands, y, width / bands, height, "rgba(255, 255, 255, 0.09)");
	}
	let edge = 0.08;
	outline(
		lot,
		x + edge,
		y + edge,
		width - edge * 2,
		height - edge * 2,
		"rgba(255, 255, 255, 0.85)",
		0.03,
	);
	lines(
		lot,
		[
			[
				[x + width / 2, y + edge],
				[x + width / 2, y + height - edge],
			],
		],
		"rgba(255, 255, 255, 0.85)",
		0.03,
	);
	ring(
		lot,
		x + width / 2,
		y + height / 2,
		Math.min(width, height) * 0.17,
		"rgba(255, 255, 255, 0.85)",
		0.03,
	);
}

/** A school: two brick wings round a playground, and a playing field in the open corner. */
const SCHOOL: Plan = {
	ground(lot) {
		ground(lot, "#bcd58e");
		patch(lot, 1.35, 1.25, 2.5, 0.42, PAVING);
		patch(lot, 0.45, 2.75, 0.5, 0.25, PAVING);
		pitchField(lot, 1.6, 1.8, 2.15, 1.05);
	},
	solids: [hall(0.2, 0.2, 1.1, 2.55, 7, ROOFS.brick), hall(0.2, 0.2, 3.6, 1.02, 7, ROOFS.brick, 5)],
};

/** A technical school: brick classrooms joined to a workshop under a sawtooth roof, and its yard. */
const TECHNICAL_SCHOOL: Plan = {
	ground(lot) {
		ground(lot, "#bcd58e");
		patch(lot, 1.5, 1.95, 2.35, 0.9, TARMAC);
		patch(lot, 0.45, 2.75, 0.5, 0.25, PAVING);
	},
	solids: [
		hall(0.2, 0.2, 1.1, 2.55, 7, ROOFS.brick, 3),
		{
			shape: { x: 1.5, y: 0.2, width: 2.3, height: 1.55 },
			metres: 8,
			paint(lot) {
				patch(lot, 1.5, 0.2, 2.3, 1.55, "#c9cfd2");
				for (let bay = 0; bay < 5; bay++) {
					patch(lot, 1.5 + bay * 0.46, 0.2, 0.18, 1.55, "#8f979d");
					patch(lot, 1.5 + bay * 0.46 + 0.18, 0.2, 0.08, 1.55, "#a9d0e6");
				}
				outline(lot, 1.5, 0.2, 2.3, 1.55, "rgba(40, 48, 54, 0.5)", 0.03);
			},
		},
	],
	over(lot) {
		parking(lot, 2.5, 2.12, 4, "staff");
		for (let [x, color] of [
			[1.65, "#d98a3a"],
			[1.98, "#4d86ab"],
		] as const) {
			patch(lot, x, 2.25, 0.24, 0.42, color);
		}
	},
};

/** A lawn crossed by paths that meet at a round bed. */
function quadrangle(lot: Lot, x: number, y: number, width: number, height: number) {
	patch(lot, x, y, width, height, PAVING);
	patch(lot, x + 0.12, y + 0.12, width - 0.24, height - 0.24, "#96c066");
	let [right, bottom] = [x + width - 0.1, y + height - 0.1];
	lines(
		lot,
		[
			[
				[x + 0.1, y + 0.1],
				[right, bottom],
			],
			[
				[right, y + 0.1],
				[x + 0.1, bottom],
			],
		],
		PAVING,
		0.14,
		1.5,
	);
	disc(lot, x + width / 2, y + height / 2, Math.min(width, height) * 0.2, PAVING);
	disc(lot, x + width / 2, y + height / 2, Math.min(width, height) * 0.12, "#6d9f45");
}

/** An institute: one modern block folded round a planted court that opens to the street. */
const INSTITUTE: Plan = {
	ground(lot) {
		ground(lot, YARD);
		patch(lot, 1.5, 1.4, 2, 2.6, PAVING);
		patch(lot, 1.85, 1.75, 1.3, 1.1, "#96c066", 0.1);
	},
	solids: [
		slab(0.3, 1.5, 1.2, 2.1, 10, DECKS.sand),
		slab(3.5, 1.5, 1.2, 2.1, 10, DECKS.sand),
		slab(0.3, 0.3, 4.4, 1.2, 13, DECKS.sand, 4),
	],
	over(lot) {
		for (let [x, y, across, down] of [
			[0.62, 1.95, 0.56, 1.2],
			[3.82, 1.95, 0.56, 1.2],
			[2.95, 0.62, 1.3, 0.5],
		] as const) {
			patch(lot, x, y, across, down, "#c8dbe3");
			outline(lot, x, y, across, down, "#bfae8a", 0.04);
		}
		grove(
			lot,
			[
				[2.15, 2.05],
				[2.85, 2.5],
				[0.6, 3.8],
				[4.4, 3.8],
			],
			0.2,
		);
	},
};

/** A dome on a drum, ribbed from its lantern, in weathered copper. */
function dome(x: number, y: number, radius: number, metres: number): Solid {
	return {
		shape: { x, y, radius },
		metres,
		towers: true,
		paint(lot) {
			disc(lot, x, y, radius, "#efe6d0");
			disc(lot, x, y, radius * 0.86, "#4f8c80");
			let [mid, lit] = awayFromSun(
				lot,
				[
					[x, y],
					[x, y],
				],
				-radius * 0.14,
			) as [Spot, Spot];
			disc(lot, mid[0], mid[1], radius * 0.66, "#66a396");
			disc(lot, lit[0] * 2 - x, lit[1] * 2 - y, radius * 0.34, "#8fc2b6");
			if (lot.detailed) {
				let ribs = Array.from({ length: 8 }, (_, index): Spot[] => {
					let turn = (index / 8) * Math.PI * 2;
					return [
						[x, y],
						[x + Math.cos(turn) * radius * 0.84, y + Math.sin(turn) * radius * 0.84],
					];
				});
				lines(lot, ribs, "rgba(28, 66, 58, 0.35)", 0.025);
			}
			disc(lot, x, y, radius * 0.16, "#efe6d0");
		},
	};
}

/** The national university: a domed main building, faculties either side and a quadrangle between them. */
const UNIVERSITY: Plan = {
	ground(lot) {
		ground(lot, YARD);
		patch(lot, 3.2, 1.9, 0.6, 3.1, PAVING);
		patch(lot, 0.2, 4.55, 6.6, 0.25, PAVING);
		quadrangle(lot, 2, 2.15, 3, 2.1);
	},
	solids: [
		hall(0.35, 2.1, 1.3, 2.25, 12, ROOFS.slate, 3),
		hall(5.35, 2.1, 1.3, 2.25, 12, ROOFS.slate, 3),
		hall(0.35, 0.4, 6.3, 1.2, 15, ROOFS.slate, 8),
		slab(2.75, 0.3, 1.5, 1.6, 17, DECKS.sand),
		dome(3.5, 1, 0.6, 26),
	],
	over(lot) {
		let columns = Array.from({ length: 6 }, (_, index): Spot => [2.9 + index * 0.24, 1.82]);
		if (lot.detailed) for (let [x, y] of columns) disc(lot, x, y, 0.05, "#fffaf0");
		grove(
			lot,
			[
				[2.35, 4.45],
				[4.65, 4.45],
				[0.6, 4.7],
				[1.3, 4.72],
				[5.7, 4.7],
				[6.4, 4.72],
			],
			0.2,
		);
	},
};

/** A private university: two glass blocks joined by a bridge over a plaza, with its own car park. */
const PRIVATE_UNIVERSITY: Plan = {
	ground(lot) {
		ground(lot, PAVING);
		patch(lot, 0.2, 2.95, 2.5, 0.85, YARD, 0.1);
		patch(lot, 2.45, 0.6, 1.1, 1.8, "#96c066", 0.1);
	},
	solids: [
		slab(2.1, 1.25, 1.8, 0.4, 9, DECKS.white),
		slab(0.3, 0.35, 1.95, 2.3, 16, DECKS.glass, 3),
		slab(3.75, 0.35, 1.95, 1.75, 20, DECKS.glass, 3),
	],
	over(lot) {
		for (let [x, y] of [
			[0.75, 1.35],
			[4.2, 1.15],
		] as const) {
			patch(lot, x, y, 1.05, 0.62, "#d8e8f0");
			outline(lot, x, y, 1.05, 0.62, "#5e8399", 0.04);
			lines(
				lot,
				[0.35, 0.7].map((at): Spot[] => [
					[x + at, y],
					[x + at, y + 0.62],
				]),
				"#5e8399",
				0.03,
			);
		}
		parking(lot, 3.15, 3.05, 8, "students");
		grove(
			lot,
			[
				[0.55, 3.38],
				[1.25, 3.42],
				[1.95, 3.36],
				[3, 0.95],
				[3, 2.05],
			],
			0.24,
		);
	},
};

/** A red cross on a roof, `size` tiles across. */
function cross(lot: Lot, x: number, y: number, size: number) {
	let arm = size * 0.32;
	patch(lot, x - size / 2, y - arm / 2, size, arm, "#d63a2f");
	patch(lot, x - arm / 2, y - size / 2, arm, size, "#d63a2f");
}

/** A round lecture theatre: a fan of seating wedges under one roof. */
function theatre(x: number, y: number, radius: number): Solid {
	return {
		shape: { x, y, radius },
		metres: 8,
		paint(lot) {
			disc(lot, x, y, radius, "#a98a54");
			disc(lot, x, y, radius * 0.93, "#ecdfc2");
			for (let share of [0.72, 0.5, 0.28]) {
				ring(lot, x, y, radius * share, "rgba(150, 120, 70, 0.5)", 0.035);
			}
			disc(lot, x, y, radius * 0.14, "#c9b384");
		},
	};
}

/** The faculty of medicine: teaching wings round a court, a round theatre and the cross on its roof. */
const MEDICAL_SCHOOL: Plan = {
	ground(lot) {
		ground(lot, YARD);
		patch(lot, 1.55, 1.45, 1.2, 2.55, PAVING);
		patch(lot, 1.55, 3.45, 3.2, 0.3, PAVING);
	},
	solids: [
		slab(0.3, 1.5, 1.25, 2.2, 12, DECKS.white, 2),
		slab(0.3, 0.3, 4.4, 1.25, 14, DECKS.white, 5),
		theatre(3.75, 2.55, 0.82),
	],
	over(lot) {
		cross(lot, 0.93, 2.9, 0.62);
		grove(
			lot,
			[
				[2.15, 2],
				[2.15, 2.75],
				[4.6, 3.7],
			],
			0.2,
		);
	},
};

/** A health post: one white roof with the red cross, a path to its door and a tree. */
const HEALTH_POST: Plan = {
	ground(lot) {
		ground(lot, YARD);
		patch(lot, 0.35, 2.3, 2.3, 0.45, PAVING);
		patch(lot, 1.25, 2.5, 0.5, 0.5, PAVING);
	},
	solids: [slab(0.45, 0.45, 2.1, 1.85, 4, DECKS.white)],
	over(lot) {
		cross(lot, 1.5, 1.38, 1.05);
		plant(lot, 0.42, 2.62, 0.2);
		plant(lot, 2.6, 2.64, 0.18);
	},
};

/** A health centre: consulting wings in an L round a forecourt, with cars and a smaller cross. */
const HEALTH_CENTRE: Plan = {
	ground(lot) {
		ground(lot, PAVING);
		patch(lot, 1.4, 1.35, 1.45, 0.6, "#96c066", 0.08);
	},
	solids: [slab(0.2, 1.2, 1.05, 1.6, 7, DECKS.white), slab(0.2, 0.2, 2.6, 1.05, 7, DECKS.white, 3)],
	over(lot) {
		cross(lot, 0.72, 2, 0.68);
		parking(lot, 1.45, 2.18, 4, "patients");
		plant(lot, 1.75, 1.65, 0.19);
		plant(lot, 2.45, 1.65, 0.17);
	},
};

/** An emergency department: ambulances drawn up under a red canopy on a tarmac bay. */
const EMERGENCY: Plan = {
	ground(lot) {
		ground(lot, PAVING);
		patch(lot, 0.12, 1.55, 2.76, 1.45, TARMAC);
	},
	solids: [
		slab(0.25, 0.2, 2.5, 1.3, 9, DECKS.white, 0),
		slab(0.55, 1.42, 1.9, 0.36, 5, { deck: "#d63a2f", edge: "#982820" }),
	],
	over(lot) {
		cross(lot, 0.92, 0.82, 0.72);
		patch(lot, 1.65, 0.42, 0.34, 0.3, "#a9b0b6");
		patch(lot, 2.12, 0.42, 0.34, 0.3, "#a9b0b6");
		for (let x of [0.68, 1.36, 2.04]) ambulance(lot, [x, 1.92], "up");
		if (lot.detailed) {
			lines(
				lot,
				[0.55, 1.22, 1.9, 2.58].map((x): Spot[] => [
					[x, 1.85],
					[x, 2.65],
				]),
				"rgba(255, 255, 255, 0.75)",
				0.03,
			);
		}
	},
};

/** Imaging and laboratory: a windowless block with two round scanner rooms, chillers and vents. */
const DIAGNOSTICS: Plan = {
	ground(lot) {
		ground(lot, PAVING);
		patch(lot, 0.15, 2.45, 1.1, 0.4, YARD, 0.06);
		patch(lot, 1.75, 2.45, 1.1, 0.4, YARD, 0.06);
	},
	solids: [
		slab(0.25, 0.25, 2.5, 2.05, 7, { deck: "#dfe8ec", edge: "#8ba3b0" }),
		fans(1.75, 0.45, 0.8, 0.8, 9, 2, 2),
	],
	over(lot) {
		for (let x of [0.78, 1.5]) {
			disc(lot, x, 1.68, 0.33, "#7fa3b8");
			disc(lot, x, 1.68, 0.27, "#c4dbe6");
			disc(lot, x, 1.68, 0.12, "#4d7288");
		}
		cross(lot, 0.85, 0.82, 0.55);
		plant(lot, 0.45, 2.65, 0.16);
		plant(lot, 2.55, 2.65, 0.16);
	},
};

/** A hospital ward: three long wings off one spine, with gardens between them for the beds to face. */
const WARD: Plan = {
	ground(lot) {
		ground(lot, YARD);
		patch(lot, 1.6, 3.6, 0.8, 0.4, PAVING);
		patch(lot, 1.22, 1.3, 0.35, 2.2, "#96c066");
		patch(lot, 2.43, 1.3, 0.35, 2.2, "#96c066");
	},
	solids: [
		...[0.3, 1.55, 2.8].map((x) => slab(x, 1.2, 0.9, 2.4, 15, DECKS.white)),
		slab(0.3, 0.3, 3.4, 1.05, 18, DECKS.white, 2),
	],
	over(lot) {
		cross(lot, 2.9, 0.83, 0.62);
		if (lot.detailed) {
			let balconies = [0.3, 1.55, 2.8].flatMap((x) =>
				[1.6, 2, 2.4, 2.8, 3.2].flatMap((y): Spot[][] => [
					[
						[x + 0.14, y],
						[x + 0.3, y],
					],
					[
						[x + 0.6, y],
						[x + 0.76, y],
					],
				]),
			);
			lines(lot, balconies, "#8fb4c9", 0.1);
		}
		for (let y of [1.7, 2.4, 3.1]) {
			plant(lot, 1.38, y, 0.12);
			plant(lot, 2.61, y, 0.12);
		}
	},
};

/** Operating theatres: four theatres under round skylights, with the air plant that keeps them clean. */
const THEATRES: Plan = {
	ground(lot) {
		ground(lot, PAVING);
		patch(lot, 0.12, 2.55, 2.76, 0.33, YARD);
	},
	solids: [slab(0.22, 0.22, 2.56, 2.2, 8, DECKS.white), fans(2, 0.4, 0.6, 1.8, 11, 1, 3)],
	over(lot) {
		for (let [x, y] of [
			[0.68, 0.72],
			[1.45, 0.72],
			[0.68, 1.6],
		] as const) {
			disc(lot, x, y, 0.33, "#7d8b92");
			disc(lot, x, y, 0.28, "#8fd0c4");
			let [lit] = awayFromSun(lot, [[x, y]], -0.07) as [Spot];
			disc(lot, lit[0], lit[1], 0.14, "#d3f0ea");
		}
		cross(lot, 1.45, 1.6, 0.6);
	},
};

/** An intensive care unit: a compact tall block with its landing pad on the roof. */
const INTENSIVE_CARE: Plan = {
	ground(lot) {
		ground(lot, PAVING);
		patch(lot, 0.15, 0.15, 0.3, 2.7, YARD);
	},
	solids: [
		slab(0.55, 1.9, 2.2, 0.75, 6, DECKS.white),
		slab(0.55, 0.25, 2.2, 1.75, 20, DECKS.white),
	],
	over(lot) {
		helipad(lot.context, place(lot, 0.9, 0.38, 1.6, 1.5));
		cross(lot, 2.42, 2.3, 0.44);
		grove(
			lot,
			[
				[0.3, 0.6],
				[0.3, 1.5],
				[0.3, 2.4],
			],
			0.14,
		);
	},
};

/** Every school, university and health building, by type. */
export const CIVIC_PLANS: Readonly<Record<string, Plan>> = {
	school: SCHOOL,
	technicalSchool: TECHNICAL_SCHOOL,
	institute: INSTITUTE,
	university: UNIVERSITY,
	privateUniversity: PRIVATE_UNIVERSITY,
	medicalSchool: MEDICAL_SCHOOL,
	clinic: HEALTH_POST,
	healthCentre: HEALTH_CENTRE,
	emergencyDepartment: EMERGENCY,
	diagnosticCentre: DIAGNOSTICS,
	ward: WARD,
	operatingTheatres: THEATRES,
	intensiveCareUnit: INTENSIVE_CARE,
};
