/**
 * A road design drawn from above as its lanes: one strip per lane with its direction, a yellow
 * line between the two ways or a median on a divided road, so a road card shows its width at a
 * glance beside its price.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

/** Pixels each lane takes across the drawing. */
const LANE = 6;

/** The drawing's side in pixels, which fits the widest road with its median. */
const SIZE = 52;

/**
 * `lanes` each way drawn top-down, the way on the right heading up; `divided` puts a median
 * between the two ways, as on a motorway, in place of a painted line.
 */
export function RoadSection(handle: Handle<{ lanes: number; divided: boolean }>) {
	return () => {
		let { divided, lanes } = handle.props;
		let median = divided ? 4 : 0;
		let width = lanes * 2 * LANE + median;
		let left = (SIZE - width) / 2;
		let strips = Array.from({ length: lanes * 2 }, (_, index) => {
			let x = left + index * LANE + (index >= lanes ? median : 0);
			return { x, up: index >= lanes, index };
		});
		return (
			<svg
				data-road-section={lanes * 2}
				viewBox={`0 0 ${SIZE} ${SIZE}`}
				width={SIZE}
				height={SIZE}
				aria-hidden="true"
			>
				<rect x={left - 1} y="0" width={width + 2} height={SIZE} fill="#5b5f66" rx="1" />
				{divided ? (
					<rect x={left + lanes * LANE} y="0" width={median} height={SIZE} fill="#7fa65a" />
				) : (
					<line x1={SIZE / 2} x2={SIZE / 2} y1="0" y2={SIZE} stroke="#f1c40f" stroke-width="1.2" />
				)}
				{strips.map((strip) =>
					strip.index === 0 || strip.index === lanes ? null : (
						<line
							key={`d${strip.index}`}
							x1={strip.x}
							x2={strip.x}
							y1="0"
							y2={SIZE}
							stroke="#fff"
							stroke-width="0.8"
							stroke-dasharray="4 3"
						/>
					),
				)}
				{strips.map((strip) => (
					<path
						key={`a${strip.index}`}
						d={
							strip.up
								? `M${strip.x + 1} ${SIZE / 2 + 2} L${strip.x + LANE / 2} ${SIZE / 2 - 3} L${strip.x + LANE - 1} ${SIZE / 2 + 2}`
								: `M${strip.x + 1} ${SIZE / 2 - 2} L${strip.x + LANE / 2} ${SIZE / 2 + 3} L${strip.x + LANE - 1} ${SIZE / 2 - 2}`
						}
						fill="none"
						stroke="#fff"
						stroke-width="1"
					/>
				))}
			</svg>
		);
	};
}
