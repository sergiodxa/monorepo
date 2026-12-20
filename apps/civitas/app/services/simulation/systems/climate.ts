/**
 * The climate system: as each month begins it draws that month's weather from the scenario's
 * climate profile on the `climate` stream, so solar output, cooling and water demand, recharge and
 * hazards all read one authoritative record. It owns `weather` and reads only the config.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";

import { DAY, MONTH, toCalendar } from "../calendar";
import { drawWeather } from "../climate";

/**
 * Runs monthly in `allocate`, listed first, so every system that meters or allocates in the same
 * tick already reads the month that just began.
 */
export const climate: System = {
	name: "climate",
	interval: MONTH,
	owns: ["weather"],
	phases: {
		allocate({ world }) {
			let { config, time } = world.data;
			let month = toCalendar(time).month - 1;
			let weather = drawWeather(
				config.climate,
				config.settings,
				month,
				time / DAY,
				world.random("climate"),
				world.data.weather,
			);
			world.data.weather = weather;
			world.changes.push({ type: "weather", weather: structuredClone(weather) });
		},
	},
};
