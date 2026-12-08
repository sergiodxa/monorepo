/**
 * Covers composition craft primitives: frames, stages, checks, wells, and bento.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "@remix-run/component/server";
import { describe, expect, test } from "vitest";

import { Heading } from "../components/heading.js";

import { AccentText } from "./accent-text.js";
import { AnnouncementChip } from "./announcement-chip.js";
import { Bento } from "./bento.js";
import { CheckList, CheckRow } from "./check-row.js";
import { CodeStage } from "./code-stage.js";
import { IconWell } from "./icon-well.js";
import { InstallTabs } from "./install-tabs.js";
import { LogoCloud } from "./logo-cloud.js";
import { ProductFrame } from "./product-frame.js";
import { ProofStrip } from "./proof-strip.js";
import { StatStrip } from "./stat-strip.js";
import { TabbedStage } from "./tabbed-stage.js";

describe("composition craft", () => {
	test("ProductFrame draws chrome around children", async () => {
		let html = await renderToString(
			<ProductFrame>
				<ProductFrame.Chrome>
					<ProductFrame.Lights />
					<ProductFrame.Title>App</ProductFrame.Title>
					<ProductFrame.Url>app.example.com</ProductFrame.Url>
				</ProductFrame.Chrome>
				<ProductFrame.Body>
					<div>Stage</div>
				</ProductFrame.Body>
			</ProductFrame>,
		);

		expect(html).toContain('data-slot="product-frame"');
		expect(html).toContain("App");
		expect(html).toContain("app.example.com");
		expect(html).toContain("Stage");
		expect(html).toContain('aria-hidden="true"');
	});

	test("CodeStage renders a titled mono body", async () => {
		let html = await renderToString(
			<CodeStage>
				<CodeStage.Header>
					<CodeStage.Title>install.sh</CodeStage.Title>
				</CodeStage.Header>
				<CodeStage.Body>bun add @sdxc/ui</CodeStage.Body>
			</CodeStage>,
		);

		expect(html).toContain('data-slot="code-stage"');
		expect(html).toContain("install.sh");
		expect(html).toContain("bun add @sdxc/ui");
	});

	test("CheckList lays checked rows", async () => {
		let html = await renderToString(
			<CheckList>
				<CheckRow>Edge probes</CheckRow>
			</CheckList>,
		);

		expect(html).toContain('data-slot="check-list"');
		expect(html).toContain('data-slot="check-row"');
		expect(html).toContain("Edge probes");
	});

	test("IconWell, AnnouncementChip, and AccentText render slots", async () => {
		let html = await renderToString(
			<div>
				<IconWell>★</IconWell>
				<AnnouncementChip>New</AnnouncementChip>
				<Heading size="display">
					Ship <AccentText>faster</AccentText>
				</Heading>
			</div>,
		);

		expect(html).toContain('data-slot="icon-well"');
		expect(html).toContain('data-slot="announcement-chip"');
		expect(html).toContain('data-slot="accent-text"');
		expect(html).toContain("faster");
	});

	test("Bento lays hairline cells", async () => {
		let html = await renderToString(
			<Bento columns={2}>
				<Bento.Cell>
					<Bento.Title>One</Bento.Title>
					<Bento.Body>Body</Bento.Body>
				</Bento.Cell>
				<Bento.Cell>
					<Bento.Title>Two</Bento.Title>
					<Bento.Body>Body</Bento.Body>
				</Bento.Cell>
			</Bento>,
		);

		expect(html).toContain('data-slot="bento"');
		expect(html).toContain("One");
		expect(html).toContain("Two");
	});

	test("InstallTabs and TabbedStage switch with radios", async () => {
		let install = await renderToString(
			<InstallTabs name="pkg" aria-label="Install">
				<InstallTabs.Option value="bun" defaultChecked>
					<InstallTabs.Label>bun</InstallTabs.Label>
					<InstallTabs.Panel>
						<InstallTabs.Command>bun add @sdxc/ui</InstallTabs.Command>
					</InstallTabs.Panel>
				</InstallTabs.Option>
				<InstallTabs.Option value="npm">
					<InstallTabs.Label>npm</InstallTabs.Label>
					<InstallTabs.Panel>
						<InstallTabs.Command>npm add @sdxc/ui</InstallTabs.Command>
					</InstallTabs.Panel>
				</InstallTabs.Option>
			</InstallTabs>,
		);

		expect(install).toContain('data-slot="install-tabs"');
		expect(install).toContain('type="radio"');
		expect(install).toContain("bun add @sdxc/ui");

		let stage = await renderToString(
			<TabbedStage name="demo" aria-label="Product views">
				<TabbedStage.Item value="inbox" defaultChecked>
					<TabbedStage.Tab>
						<TabbedStage.Label>Inbox</TabbedStage.Label>
					</TabbedStage.Tab>
					<TabbedStage.Panel>Inbox shot</TabbedStage.Panel>
				</TabbedStage.Item>
				<TabbedStage.Item value="board">
					<TabbedStage.Tab>
						<TabbedStage.Label>Board</TabbedStage.Label>
					</TabbedStage.Tab>
					<TabbedStage.Panel>Board shot</TabbedStage.Panel>
				</TabbedStage.Item>
			</TabbedStage>,
		);

		expect(stage).toContain('data-slot="tabbed-stage"');
		expect(stage).toContain("Inbox shot");
		expect(stage).toContain("Board shot");
	});

	test("ProofStrip wraps logo and stat children", async () => {
		let html = await renderToString(
			<ProofStrip>
				<LogoCloud muted>
					<LogoCloud.Marks>
						<span>Acme</span>
					</LogoCloud.Marks>
				</LogoCloud>
				<StatStrip>
					<StatStrip.Item>
						<StatStrip.Figure>80+</StatStrip.Figure>
						<StatStrip.Label>Packages</StatStrip.Label>
					</StatStrip.Item>
				</StatStrip>
			</ProofStrip>,
		);

		expect(html).toContain('data-spacing="compact"');
		expect(html).toContain("Acme");
		expect(html).toContain("80+");
	});
});
