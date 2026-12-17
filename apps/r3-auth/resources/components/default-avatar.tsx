/**
 * The picture of a person who has not chosen one: soft spots of color over a plain one, with
 * the letter of their name if they gave one. It is drawn with attributes alone, so it needs no styles
 * where it is opened.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

namespace DefaultAvatar {
	/** One spot of color, which fades out to its edge. */
	export interface Spot {
		color: string;
		x: number;
		y: number;
		radius: number;
	}

	export interface Props {
		/** The color behind the spots. */
		background: string;
		/** The spots, painted in order. */
		spots: readonly Spot[];
		/** The letter of their name, or an empty string for the colors alone. */
		letter: string;
		/** A color the letter can be read in over every other. */
		ink: string;
	}
}

/** Renders the drawing as a document of its own, square and sharp at any size. */
export default function DefaultAvatar(handle: Handle<DefaultAvatar.Props>) {
	return () => {
		let { background, spots, letter, ink } = handle.props;

		return (
			<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
				<defs>
					{spots.map(({ color, x, y, radius }, index) => (
						<radialGradient
							key={index}
							id={`spot-${index}`}
							gradientUnits="userSpaceOnUse"
							cx={x}
							cy={y}
							r={radius}
						>
							<stop offset="0" stopColor={color} />
							<stop offset="1" stopColor={color} stopOpacity="0" />
						</radialGradient>
					))}
				</defs>
				<rect width="512" height="512" fill={background} />
				{spots.map((_, index) => (
					<rect key={index} width="512" height="512" fill={`url(#spot-${index})`} />
				))}
				{letter && (
					<text
						x="256"
						y="256"
						fill={ink}
						fontFamily="system-ui, sans-serif"
						fontSize="240"
						fontWeight="600"
						textAnchor="middle"
						dominantBaseline="central"
					>
						{letter}
					</text>
				)}
			</svg>
		);
	};
}
