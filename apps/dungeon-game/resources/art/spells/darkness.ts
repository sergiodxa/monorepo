/**
 * The spells of darkness: a dart with its venom, a mist that lets whoever is inside be seen, and the
 * black sun of the eclipse with what it lets out at its end.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../creatures/figure";

import { ball, curve, flat, limb } from "../creatures/figure";

import type { Animation } from "./effect";

import { animate, around, DARKNESS, patch, puffs, rays, ring, scatter } from "./effect";

/** A dart that flies to the right, by its middle, with drops of its venom behind it. */
const flight = animate(
	{ width: 34, height: 14, anchor: [21, 7], frames: 4, rate: 14, loops: true },
	DARKNESS,
	(effect, frame) => {
		let wave = [0, 1.2, 0, -1.2][frame]!;
		effect.mark(
			limb(
				curve([
					[-4, 0],
					[-11, wave],
					[-19, -wave],
				]),
				1.8,
				0.3,
				"g",
			),
		);
		effect.draw(
			flat(
				[
					[-7, 0],
					[-10, -4],
					[-15, -4.6],
					[-12, 0],
					[-15, 4.6],
					[-10, 4],
				],
				"P",
			),
			limb(
				[
					[-12, 0],
					[4, 0],
				],
				1.1,
				1.1,
				"V",
			),
			flat(
				[
					[12, 0],
					[2, -3.6],
					[4, 0],
					[2, 3.6],
				],
				"n",
			),
		);
		effect.mark(
			limb(
				[
					[-11, -0.5],
					[3, -0.5],
				],
				0.5,
				0.5,
				"p",
			),
			flat(
				[
					[12, 0],
					[2, 3.6],
					[4, 0],
				],
				"N",
			),
		);
		effect.mark(
			ball(6, -0.4, 1.1, 0.6, "w"),
			ball(-13 - frame, wave + 2, 1, 1, "n"),
			ball(-18 + frame, -wave - 1.6, 0.7, 0.7, "N"),
		);
	},
);

/** The venom that splashes where the dart lands. */
const splash = animate(
	{ width: 34, height: 34, anchor: [17, 17], frames: 5, rate: 16, loops: false },
	DARKNESS,
	(effect, frame) => {
		let share = frame / 4;
		if (frame === 0) {
			effect.draw(...rays(7, 0, 12, 2.4, "P"), ball(0, 0, 6, 6, "np"));
			return;
		}
		if (frame < 4) effect.mark(...puffs(6, 4 + share * 8, 4.6 - share * 2.6, "hg", share));
		for (let index = 0; index < 8; index++) {
			let [x, y] = around((index + scatter(index, 61) * 0.5) / 8, 5 + Math.sqrt(share) * 10);
			let size = (2.3 - share * 1.5) * (0.7 + scatter(index, 62) * 0.5);
			effect.draw(ball(x, y + share * 3, size, size, index % 3 === 0 ? "p" : "nN"));
		}
	},
);

/** A cloud that turns slowly over a place, thin enough to see who is inside, with venom that glows in it. */
function cloud(radius: number): Animation {
	let size = radius * 2 + 12;
	let frames = 8;
	return animate(
		{
			width: size,
			height: size + 6,
			anchor: [size / 2, size / 2 + 6],
			frames,
			rate: 6,
			loops: true,
		},
		DARKNESS,
		(effect, frame) => {
			let time = frame / frames;
			effect.mark(patch(radius, "D", "d"));
			let lobes = Array.from({ length: 13 }, (_, index) => {
				let far = radius * Math.sqrt((index + 0.4) / 13) * 0.68;
				let [x, y] = around(index * 0.382, far);
				let sway = Math.sin((time + scatter(index, 63)) * Math.PI * 2);
				let wide = radius * (0.28 + scatter(index, 64) * 0.12);
				return { x: x + sway * 2.4, y: y - 2 + sway * 0.8, wide };
			});
			effect.mark(
				...lobes.map(({ wide, x, y }) => ball(x, y, wide, wide * 0.62, "G")),
				...lobes.map(({ wide, x, y }) =>
					ball(x - wide * 0.1, y - wide * 0.16, wide * 0.8, wide * 0.4, "g"),
				),
				...lobes
					.filter((_, index) => index % 2 === 0)
					.map(({ wide, x, y }) =>
						ball(x - wide * 0.1, y - wide * 0.34, wide * 0.55, wide * 0.09, "h"),
					),
			);
			for (let index = 0; index < 9; index++) {
				let life = (time + scatter(index, 65)) % 1;
				let [x, y] = around(index * 0.31, radius * (0.2 + scatter(index, 66) * 0.65));
				let grown = Math.sin(life * Math.PI) * 1.3;
				if (grown > 0.5) effect.mark(ball(x, y - life * 7, grown, grown, "n"));
			}
		},
	);
}

/** The tongues of the crown of the sun, which swing without leaving their place. */
function crown(count: number, from: number, to: number, key: string, time: number): Shape[] {
	return Array.from({ length: count }, (_, index) => {
		let turn = index / count;
		let swing = Math.sin((time + scatter(index, 67)) * Math.PI * 2);
		let far = to * (0.76 + scatter(index, 68) * 0.18 + swing * 0.06);
		return limb([around(turn, from), around(turn + 0.012 * swing, far)], from * 0.16, 0.4, key);
	});
}

/** The black sun, over the room while the eclipse lasts. */
const sun = animate(
	{ width: 72, height: 72, anchor: [36, 36], frames: 8, rate: 8, loops: true },
	DARKNESS,
	(effect, frame) => {
		let time = frame / 8;
		effect.mark(ball(0, 0, 34, 34, "d"), ball(0, 0, 26, 26, "G"));
		effect.mark(...crown(18, 14, 33, "g", time), ...crown(18, 14, 27, "P", time + 0.3));
		effect.mark(...crown(18, 13, 22, "p", time + 0.6));
		effect.draw(ball(0, 0, 15.6, 15.6, "p"), ball(0, 0, 14.6, 14.6, "K"));
		effect.mark(
			ring(15.6, 1, "w", 1, 2, time),
			ball(-3, -4, 9, 8, "V"),
			ball(1, 1, 11.6, 11.2, "K"),
		);
	},
);

/** The shade that opens under somebody the eclipse hurts, and that takes their strength away. */
const ebb = animate(
	{ width: 36, height: 44, anchor: [18, 30], frames: 6, rate: 14, loops: false },
	DARKNESS,
	(effect, frame) => {
		let share = frame / 5;
		if (frame < 3) effect.draw(...rays(9, 0, 15 - frame * 2, 2.6 - frame * 0.6, "P", frame * 0.3));
		effect.mark(
			ring(8 + share * 8, 2.4 - share * 1.4, share > 0.6 ? "g" : "p"),
			ball(0, 0, 8 * (1 - share), 8 * (1 - share), "K"),
		);
		for (let index = 0; index < 7; index++) {
			let x = (index - 3) * 4 + Math.sin(share * 5 + index) * 1.6;
			let up = share * (12 + scatter(index, 69) * 13);
			let size = (2.4 - share * 1.7) * (0.7 + scatter(index, 70) * 0.5);
			effect.draw(
				ball(x, 6 - scatter(index, 71) * 9 - up, size, size * 1.3, index % 2 === 0 ? "pV" : "PK"),
			);
		}
	},
);

/** The dart: it flies, and its venom splashes. */
const venomDart = { flight, impact: splash };

/** The mist, at the size it starts with and at the one it grows to. */
const mist = { area: cloud(40), wide: cloud(54) };

/** The eclipse: its sun, and the burst it ends with on each foe. */
const eclipse = { sun, impact: ebb };

/** A pool of darkness opens on the floor and its smoke closes over whoever comes out. */
function pool(radius: number, frames: number, rate: number): Animation {
	let size = Math.ceil(radius * 2 + 10);
	return animate(
		{
			width: size,
			height: size + 14,
			anchor: [size / 2, size / 2 + 14],
			frames,
			rate,
			loops: false,
		},
		DARKNESS,
		(effect, frame) => {
			let share = frame / (frames - 1);
			let open = Math.sin(Math.min(1, share * 0.8 + 0.2) * Math.PI) * radius;
			effect.mark(
				ball(0, 0, open, open * 0.45, "V"),
				ball(0, 0, open * 0.8, open * 0.34, "K"),
				ring(open + 1, 1, "p", 0.45, 6, share),
			);
			for (let index = 0; index < 9; index++) {
				let [x] = around(index / 9, radius * 0.8);
				let life = Math.min(1, share * (0.8 + scatter(index, 72) * 0.5));
				let up = life * (14 + scatter(index, 73) * radius);
				let wide = Math.max(0.4, radius * 0.13 * (1 - life));
				let bend: Point = [x * 0.8 + (index % 2 === 0 ? 2 : -2), -up * 0.55];
				effect.draw(
					limb(curve([[x, 0], bend, [x * 0.5, -up]]), wide, 0.3, index % 2 === 0 ? "V" : "P"),
				);
			}
		},
	);
}

/** Three cuts of a claw across whoever it was for. */
const claws = animate(
	{ width: 36, height: 36, anchor: [18, 18], frames: 5, rate: 20, loops: false },
	DARKNESS,
	(effect, frame) => {
		let share = frame / 4;
		for (let index of [-1, 0, 1]) {
			let line = curve([
				[-9 + index * 5, -11],
				[index * 5 + 1.5, 0],
				[4 + index * 5, 11],
			]);
			let wide = 2.2 * (1 - share) + 0.3;
			if (frame < 3) effect.draw(limb(line, 0.4, wide, "p"));
			effect.mark(limb(line, 0.3, wide * 0.5, share > 0.6 ? "g" : "w"));
		}
	},
);

/** The shadow: a pool it comes out of, its claws, and the smoke it ends in. */
const shadow = {
	rise: pool(24, 9, 13),
	appear: pool(12, 6, 16),
	impact: claws,
	falls: pool(18, 7, 12),
};

/** What every spell of darkness shows. */
export const DARKNESS_ANIMATIONS = {
	"venom-dart": venomDart,
	mist,
	eclipse,
	shadow,
} as const;
