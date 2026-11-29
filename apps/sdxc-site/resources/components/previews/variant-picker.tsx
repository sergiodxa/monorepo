/**
 * Live preview for `VariantPicker`: a poster's frame colours as swatches with one sold out,
 * its sizes as pills, and its formats as cards with a price or delivery line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { VariantPicker } from "@sdxc/ui/commerce/variant-picker";

/** The source the page shows. */
const CODE = `<VariantPicker target="product">
	<VariantPicker.Axis>
		<VariantPicker.Header>
			<VariantPicker.Label>Frame<VariantPicker.Value>{frame.name}</VariantPicker.Value></VariantPicker.Label>
		</VariantPicker.Header>
		<VariantPicker.Options>
			{frames.map((option) => (
				<VariantPicker.Swatch href={variantHref({ frame: option.id })} name={option.name} color={option.color} selected={option.id === frame.id} unavailable={!option.inStock} unavailableLabel="sold out" />
			))}
		</VariantPicker.Options>
	</VariantPicker.Axis>
	<VariantPicker.Axis>
		<VariantPicker.Header>
			<VariantPicker.Label>Size<VariantPicker.Value>{size.label}</VariantPicker.Value></VariantPicker.Label>
			<a href="/size-guide">Size guide</a>
		</VariantPicker.Header>
		<VariantPicker.Options>
			{sizes.map((option) => (
				<VariantPicker.Choice href={variantHref({ size: option.id })} selected={option.id === size.id}>{option.label}</VariantPicker.Choice>
			))}
		</VariantPicker.Options>
	</VariantPicker.Axis>
	<VariantPicker.Axis>
		<VariantPicker.Header>
			<VariantPicker.Label>Format<VariantPicker.Value>{format.label}</VariantPicker.Value></VariantPicker.Label>
		</VariantPicker.Header>
		<VariantPicker.Options>
			<VariantPicker.Choice variant="card" href={variantHref({ format: "print" })} selected>
				<VariantPicker.Name>Print</VariantPicker.Name>
				<VariantPicker.Detail>$45</VariantPicker.Detail>
			</VariantPicker.Choice>
			<VariantPicker.Choice variant="card" href={variantHref({ format: "digital" })}>
				<VariantPicker.Name>Digital</VariantPicker.Name>
				<VariantPicker.Detail>Instant download</VariantPicker.Detail>
			</VariantPicker.Choice>
		</VariantPicker.Options>
	</VariantPicker.Axis>
</VariantPicker>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ inlineSize: "100%", maxInlineSize: "22rem", paddingBlock: "1rem" })]}>
			<VariantPicker>
				<VariantPicker.Axis>
					<VariantPicker.Header>
						<VariantPicker.Label>
							Frame<VariantPicker.Value>Oak</VariantPicker.Value>
						</VariantPicker.Label>
					</VariantPicker.Header>
					<VariantPicker.Options>
						<VariantPicker.Swatch href="/examples/shop/oak" name="Oak" color="#b58a5a" selected />
						<VariantPicker.Swatch href="/examples/shop/black" name="Black" color="#1d1d1f" />
						<VariantPicker.Swatch
							href="/examples/shop/walnut"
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
						<a href="/examples/shop/size-guide">Size guide</a>
					</VariantPicker.Header>
					<VariantPicker.Options>
						<VariantPicker.Choice href="/examples/shop/30x40">30×40</VariantPicker.Choice>
						<VariantPicker.Choice href="/examples/shop/50x70" selected>
							50×70
						</VariantPicker.Choice>
						<VariantPicker.Choice
							href="/examples/shop/70x100"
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
						<VariantPicker.Choice variant="card" href="/examples/shop/print" selected>
							<VariantPicker.Name>Print</VariantPicker.Name>
							<VariantPicker.Detail>$45</VariantPicker.Detail>
						</VariantPicker.Choice>
						<VariantPicker.Choice variant="card" href="/examples/shop/digital">
							<VariantPicker.Name>Digital</VariantPicker.Name>
							<VariantPicker.Detail>Instant download</VariantPicker.Detail>
						</VariantPicker.Choice>
					</VariantPicker.Options>
				</VariantPicker.Axis>
			</VariantPicker>
		</div>
	),
};
