/**
 * A framed print's choices: the frame as swatches, the size as pills and the format as cards,
 * with some of each sold out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { VariantPicker } from "./variant-picker.js";

export default {
	framedPrint: () => (
		<div mix={css({ maxInlineSize: "24rem" })}>
			<VariantPicker>
				<VariantPicker.Axis>
					<VariantPicker.Header>
						<VariantPicker.Label>
							Frame<VariantPicker.Value>Oak</VariantPicker.Value>
						</VariantPicker.Label>
					</VariantPicker.Header>
					<VariantPicker.Options>
						<VariantPicker.Swatch
							href="/prints/tidepool?frame=oak"
							name="Oak"
							color="#b58a5a"
							selected
						/>
						<VariantPicker.Swatch
							href="/prints/tidepool?frame=black"
							name="Black"
							color="#1d1d1f"
						/>
						<VariantPicker.Swatch
							href="/prints/tidepool?frame=white"
							name="White"
							color="#f4f2ee"
						/>
						<VariantPicker.Swatch
							href="/prints/tidepool?frame=walnut"
							name="Walnut"
							color="#5b3a26"
							unavailable
							unavailableLabel="sold out"
						/>
					</VariantPicker.Options>
				</VariantPicker.Axis>
				<VariantPicker.Axis>
					<VariantPicker.Header>
						<VariantPicker.Label>
							Size<VariantPicker.Value>50×70</VariantPicker.Value>
						</VariantPicker.Label>
						<a href="/size-guide">Size guide</a>
					</VariantPicker.Header>
					<VariantPicker.Options>
						<VariantPicker.Choice href="/prints/tidepool?size=30x40">30×40</VariantPicker.Choice>
						<VariantPicker.Choice href="/prints/tidepool?size=50x70" selected>
							50×70
						</VariantPicker.Choice>
						<VariantPicker.Choice
							href="/prints/tidepool?size=70x100"
							unavailable
							unavailableLabel="sold out"
						>
							70×100
						</VariantPicker.Choice>
					</VariantPicker.Options>
				</VariantPicker.Axis>
				<VariantPicker.Axis>
					<VariantPicker.Header>
						<VariantPicker.Label>
							Format<VariantPicker.Value>Print</VariantPicker.Value>
						</VariantPicker.Label>
					</VariantPicker.Header>
					<VariantPicker.Options>
						<VariantPicker.Choice variant="card" href="/prints/tidepool?format=print" selected>
							<VariantPicker.Name>Print</VariantPicker.Name>
							<VariantPicker.Detail>$45</VariantPicker.Detail>
							<VariantPicker.Note>Only 2 left</VariantPicker.Note>
						</VariantPicker.Choice>
						<VariantPicker.Choice variant="card" href="/prints/tidepool?format=digital">
							<VariantPicker.Name>Digital</VariantPicker.Name>
							<VariantPicker.Detail>Instant download</VariantPicker.Detail>
						</VariantPicker.Choice>
					</VariantPicker.Options>
				</VariantPicker.Axis>
			</VariantPicker>
		</div>
	),
} satisfies Stories;
