/**
 * The strip of display-size figures under a landing's hero, each a value over what it counts. A
 * value that is a symbol also says itself in words to assistive technology.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { visuallyHidden } from "@sdxc/u/a11y";
import { viewReveal } from "@sdxc/ui/animations";
import { LandingSection, StatStrip } from "@sdxc/ui/landing";

namespace FigureBand {
	export interface Figure {
		value: string;
		label: string;
		/** What a value that is a symbol, such as `"∞"`, says out loud. */
		valueLabel?: string;
	}

	export interface Props {
		figures: FigureBand.Figure[];
	}
}

/** Renders the figures side by side, wrapping on a narrow screen. */
export default function FigureBand(handle: Handle<FigureBand.Props>) {
	return () => {
		let { figures } = handle.props;

		return (
			<LandingSection spacing="compact" mix={[viewReveal()]}>
				<StatStrip size="display" variant="gap" align="center">
					{figures.map((figure) => (
						<StatStrip.Item key={figure.label}>
							<StatStrip.Figure>
								{figure.valueLabel ? (
									<>
										<span aria-hidden="true">{figure.value}</span>
										<span mix={[visuallyHidden()]}>{figure.valueLabel}</span>
									</>
								) : (
									figure.value
								)}
							</StatStrip.Figure>
							<StatStrip.Label>{figure.label}</StatStrip.Label>
						</StatStrip.Item>
					))}
				</StatStrip>
			</LandingSection>
		);
	};
}
