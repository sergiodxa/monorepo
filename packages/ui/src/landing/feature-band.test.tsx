/**
 * Covers {@link FeatureBand} layout variants: split, grid, steps, timeline, and stage.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "@remix-run/component/server";
import { describe, expect, test } from "vitest";

import { FeatureBand } from "./feature-band.js";
import { Feature } from "./feature.js";
import { LandingHeader } from "./landing-header.js";
import { StepList } from "./step-list.js";
import { TabbedStage } from "./tabbed-stage.js";

describe("FeatureBand", () => {
	test("renders a split layout with checks and media", async () => {
		let html = await renderToString(
			<FeatureBand layout="split">
				<FeatureBand.Copy>
					<LandingHeader>
						<LandingHeader.Title>Observability</LandingHeader.Title>
						<LandingHeader.Description>See every check.</LandingHeader.Description>
					</LandingHeader>
					<ul>
						<li>Edge probes</li>
					</ul>
				</FeatureBand.Copy>
				<FeatureBand.Media>
					<div>Spec</div>
				</FeatureBand.Media>
			</FeatureBand>,
		);

		expect(html).toContain("Observability");
		expect(html).toContain("See every check.");
		expect(html).toContain("Edge probes");
		expect(html).toContain("Spec");
		expect(html).toContain('data-slot="split"');
		expect(html).toContain('data-checks="true"');
		expect(html.indexOf("See every check.")).toBeLessThan(html.indexOf("Spec"));
		expect(html).toContain('data-lean="media"');
	});

	test("puts the media on the start side when it is written first", async () => {
		let html = await renderToString(
			<FeatureBand layout="split" lean="copy">
				<FeatureBand.Media>
					<div>Queue</div>
				</FeatureBand.Media>
				<FeatureBand.Copy>
					<LandingHeader>
						<LandingHeader.Title>Reader</LandingHeader.Title>
					</LandingHeader>
					<ul>
						<li>Any feed</li>
					</ul>
				</FeatureBand.Copy>
			</FeatureBand>,
		);

		expect(html).toContain('data-lean="copy"');
		expect(html.indexOf("Queue")).toBeLessThan(html.indexOf("Reader"));
	});

	test("renders a feature grid", async () => {
		let html = await renderToString(
			<FeatureBand layout="grid" columns={2}>
				<LandingHeader>
					<LandingHeader.Title>Capabilities</LandingHeader.Title>
				</LandingHeader>
				<FeatureBand.Body>
					<Feature>
						<Feature.Title>Fast</Feature.Title>
					</Feature>
					<Feature>
						<Feature.Title>Reliable</Feature.Title>
					</Feature>
				</FeatureBand.Body>
			</FeatureBand>,
		);

		expect(html).toContain("Capabilities");
		expect(html).toContain("Fast");
		expect(html).toContain('data-slot="feature-grid"');
	});

	test("renders numbered steps", async () => {
		let html = await renderToString(
			<FeatureBand layout="steps">
				<LandingHeader>
					<LandingHeader.Title>How it works</LandingHeader.Title>
				</LandingHeader>
				<FeatureBand.Body>
					<StepList.Item>
						<StepList.Title>Connect</StepList.Title>
						<StepList.Body>Point DNS.</StepList.Body>
					</StepList.Item>
					<StepList.Item>
						<StepList.Title>Monitor</StepList.Title>
						<StepList.Body>Watch checks.</StepList.Body>
					</StepList.Item>
				</FeatureBand.Body>
			</FeatureBand>,
		);

		expect(html).toContain("How it works");
		expect(html).toContain("Connect");
		expect(html).toContain('data-slot="step-list"');
	});

	test("renders a timeline of steps", async () => {
		let html = await renderToString(
			<FeatureBand layout="timeline">
				<LandingHeader>
					<LandingHeader.Title>One incident</LandingHeader.Title>
				</LandingHeader>
				<FeatureBand.Body>
					<StepList.Item>
						<StepList.Meta>14:02 UTC</StepList.Meta>
						<StepList.Title>Detected</StepList.Title>
						<StepList.Body>Probes agree.</StepList.Body>
					</StepList.Item>
				</FeatureBand.Body>
			</FeatureBand>,
		);

		expect(html).toContain('data-variant="timeline"');
		expect(html).toContain("14:02 UTC");
	});

	test("renders a vertical stage named after the band id", async () => {
		let html = await renderToString(
			<FeatureBand layout="stage" id="how" stageLabel="How it works">
				<LandingHeader>
					<LandingHeader.Eyebrow variant="numbered" href="/docs" index="02">
						Workflow
					</LandingHeader.Eyebrow>
					<LandingHeader.Title>How it works</LandingHeader.Title>
				</LandingHeader>
				<FeatureBand.Body>
					<TabbedStage.Item value="detect" defaultChecked>
						<TabbedStage.Tab>
							<TabbedStage.Label>Detect</TabbedStage.Label>
						</TabbedStage.Tab>
						<TabbedStage.Panel>
							<p>Detect panel</p>
						</TabbedStage.Panel>
					</TabbedStage.Item>
					<TabbedStage.Item value="page">
						<TabbedStage.Tab>
							<TabbedStage.Label>Page</TabbedStage.Label>
						</TabbedStage.Tab>
						<TabbedStage.Panel>
							<p>Page panel</p>
						</TabbedStage.Panel>
					</TabbedStage.Item>
				</FeatureBand.Body>
			</FeatureBand>,
		);

		expect(html).toContain('data-orientation="vertical"');
		expect(html).toContain('name="how-stage"');
		expect(html).toContain('aria-label="How it works"');
		expect(html).toContain('href="/docs"');
		expect(html).toContain('data-slot="eyebrow-index"');
	});

	test("prefers an explicit stage name and label", async () => {
		let html = await renderToString(
			<FeatureBand layout="stage" stageName="flow" stageLabel="Alert flow">
				<LandingHeader>
					<LandingHeader.Title>How it works</LandingHeader.Title>
				</LandingHeader>
				<FeatureBand.Body>
					<TabbedStage.Item value="detect" defaultChecked>
						<TabbedStage.Tab>
							<TabbedStage.Label>Detect</TabbedStage.Label>
						</TabbedStage.Tab>
						<TabbedStage.Panel>
							<p>Detect panel</p>
						</TabbedStage.Panel>
					</TabbedStage.Item>
				</FeatureBand.Body>
			</FeatureBand>,
		);

		expect(html).toContain('name="flow"');
		expect(html).toContain('aria-label="Alert flow"');
	});
});
