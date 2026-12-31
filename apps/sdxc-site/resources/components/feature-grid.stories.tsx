/**
 * A grid of claims, in two and in three columns: plain ones, ones with an icon and a number, and
 * ones that link to the page arguing them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import Feature from "~/resources/components/feature";
import FeatureGrid from "~/resources/components/feature-grid";

export default {
	twoColumns: () => (
		<FeatureGrid columns="2">
			<Feature title="Plain claim">
				<p>Every fallible entry point answers with a result, so a failure is a value to handle.</p>
			</Feature>
			<Feature title="With an icon and a number" icon="package" metric="94">
				<p>Take one package, or take the set.</p>
			</Feature>
			<Feature
				title="Argued in full"
				icon="book"
				href="/docs/conventions/result-everywhere"
				link-label="Read the convention"
			>
				<p>
					Each package follows the same handful of conventions, and each convention has a guide that
					says where it came from and when to break it.
				</p>
			</Feature>
			<Feature title="A long title that needs more than one line in a narrow column" icon="history">
				<p>Versions are dates.</p>
				<p>A later date is a later release.</p>
			</Feature>
		</FeatureGrid>
	),
	threeColumns: () => (
		<FeatureGrid columns="3">
			<Feature title="Web standards" icon="globe">
				<p>Request and Response in and out.</p>
			</Feature>
			<Feature title="Checked input" icon="shield">
				<p>A schema at every boundary that reads untrusted input.</p>
			</Feature>
			<Feature title="Small bundles" icon="zap" metric="ESM">
				<p>Subpath exports, so what you skip stays out of the bundle.</p>
			</Feature>
		</FeatureGrid>
	),
} satisfies Stories;
