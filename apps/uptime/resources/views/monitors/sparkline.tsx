/**
 * Server-rendered response-time sparkline: a plain inline `<svg>` polyline
 * computed from recent Analytics Engine points and rendered entirely on the
 * server.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { Text } from "@sdxc/ui";

import type { SparklinePoint } from "~/app/services/analytics";

const WIDTH = 240;
const HEIGHT = 32;
const STROKE = 2;

namespace Sparkline {
	export interface Props {
		points: SparklinePoint[];
		t: Translate;
	}
}

/**
 * Renders the polyline scaled to fit `points`, or a line saying there is no data yet when empty.
 * One check has no trend to draw, so it reads as a level line.
 */
export default function Sparkline(handle: Handle<Sparkline.Props>) {
	return () => {
		let { points, t } = handle.props;
		if (points.length === 0) {
			return <Text>{t("page.dashboard.panel.sparkline.empty")}</Text>;
		}

		let values = points.map((point) => point.responseTimeMs);
		let max = Math.max(...values, 1);
		let min = Math.min(...values, 0);
		let range = max - min || 1;
		let step = WIDTH / Math.max(points.length - 1, 1);
		let drawn = values.length === 1 ? [...values, ...values] : values;

		let coordinates = drawn.map((value, index) => {
			let x = step * index;
			let y = HEIGHT - STROKE / 2 - ((value - min) / range) * (HEIGHT - STROKE);
			return `${x.toFixed(1)},${y.toFixed(1)}`;
		});

		return (
			<svg
				viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
				width={WIDTH}
				height={HEIGHT}
				role="img"
				mix={fg("brand")}
			>
				<title>{t("page.dashboard.panel.sparkline.label", { count: points.length })}</title>
				<polyline
					points={coordinates.join(" ")}
					fill="none"
					stroke="currentColor"
					strokeWidth={STROKE}
				/>
			</svg>
		);
	};
}
