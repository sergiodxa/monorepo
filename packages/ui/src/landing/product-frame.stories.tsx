/**
 * The window and the phone a page stages its product in: plain, on a tinted panel, over a
 * picture, and with a wide screen cropped or scaled to fit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { fg } from "@sdxc/u/color";
import { hstack, vstack } from "@sdxc/u/layout";
import { p } from "@sdxc/u/size";
import { font, text, weight } from "@sdxc/u/typography";

import { storyPhoto } from "../test/story-page.js";

import { ProductFrame } from "./product-frame.js";

/** The monitors the framed list shows, with the token each status dot paints. */
const MONITORS = [
	{ host: "api.beacon.dev", detail: "142 ms p95", status: "success" },
	{ host: "app.beacon.dev", detail: "88 ms p95", status: "success" },
	{ host: "eu-west.beacon.dev", detail: "1.2 s p95", status: "warning" },
	{ host: "status.beacon.dev", detail: "61 ms p95", status: "success" },
] as const;

/** The columns of the wide table, which needs more room than a phone has. */
const REGIONS = ["us-east", "us-west", "eu-west", "eu-north", "ap-south", "sa-east"] as const;

/** A list of monitors with a status dot each. */
function MonitorList() {
	return () => (
		<ul
			mix={[
				vstack({ gap: 0, align: "stretch" }),
				p(2),
				css({ listStyle: "none", margin: 0, boxSizing: "border-box" }),
			]}
		>
			{MONITORS.map((monitor) => (
				<li
					key={monitor.host}
					mix={[hstack({ gap: 3, align: "center", justify: "between" }), p(2.5, 3)]}
				>
					<span mix={hstack({ gap: 2.5, align: "center" })}>
						<span
							aria-hidden="true"
							mix={css({
								inlineSize: "0.5rem",
								blockSize: "0.5rem",
								borderRadius: "9999px",
								backgroundColor: `var(--ui-${monitor.status}-bg-solid)`,
							})}
						/>
						<span mix={[text("sm"), weight("medium"), fg("neutral.emphasis")]}>{monitor.host}</span>
					</span>
					<span mix={[font("mono"), text("xs"), fg("neutral.muted")]}>{monitor.detail}</span>
				</li>
			))}
		</ul>
	);
}

/** Every monitor's latency in every region, laid out for a desktop. */
function RegionTable() {
	return () => (
		<table
			mix={[
				text("sm"),
				css({
					inlineSize: "100%",
					borderCollapse: "collapse",
					whiteSpace: "nowrap",
					"& :is(th, td)": { padding: "0.75rem 1rem", textAlign: "start" },
					"& tbody tr": { borderBlockStart: "1px solid var(--ui-landing-hairline)" },
				}),
			]}
		>
			<thead mix={fg("neutral.muted")}>
				<tr>
					<th scope="col">Monitor</th>
					{REGIONS.map((region) => (
						<th key={region} scope="col">
							{region}
						</th>
					))}
				</tr>
			</thead>
			<tbody>
				{MONITORS.map((monitor, row) => (
					<tr key={monitor.host}>
						<th scope="row" mix={fg("neutral.emphasis")}>
							{monitor.host}
						</th>
						{REGIONS.map((region, column) => (
							<td key={region} mix={font("mono")}>
								{48 + ((row * 37 + column * 53) % 160)} ms
							</td>
						))}
					</tr>
				))}
			</tbody>
		</table>
	);
}

/** The window's title bar. */
function MonitorsChrome(handle: Handle<{ color?: boolean }>) {
	return () => (
		<ProductFrame.Chrome>
			<ProductFrame.Lights color={handle.props.color} />
			<ProductFrame.Title>Monitors</ProductFrame.Title>
			<ProductFrame.Url>app.beacon.dev</ProductFrame.Url>
		</ProductFrame.Chrome>
	);
}

export default {
	onAPanel: () => (
		<ProductFrame stage="panel" shadow="tinted">
			<MonitorsChrome />
			<ProductFrame.Body>
				<MonitorList />
			</ProductFrame.Body>
			<ProductFrame.Footer>Checked from 12 regions every 30 seconds</ProductFrame.Footer>
		</ProductFrame>
	),
	plain: () => (
		<ProductFrame>
			<MonitorsChrome color />
			<ProductFrame.Body>
				<MonitorList />
			</ProductFrame.Body>
		</ProductFrame>
	),
	overAPicture: () => (
		<ProductFrame stage="backdrop">
			<ProductFrame.Backdrop>
				<img src={storyPhoto(210)} alt="" />
			</ProductFrame.Backdrop>
			<MonitorsChrome />
			<ProductFrame.Body>
				<MonitorList />
			</ProductFrame.Body>
		</ProductFrame>
	),
	device: () => (
		<div mix={css({ maxInlineSize: "18rem", marginInline: "auto" })}>
			<ProductFrame variant="device">
				<ProductFrame.Body>
					<div
						mix={[
							vstack({ gap: 2, align: "stretch" }),
							css({ paddingBlock: "2rem", minBlockSize: "32rem" }),
						]}
					>
						<strong mix={[text("lg"), fg("neutral.emphasis"), css({ paddingInline: "1.25rem" })]}>
							Monitors
						</strong>
						<MonitorList />
					</div>
				</ProductFrame.Body>
			</ProductFrame>
		</div>
	),
	wideScreen: () => (
		<div mix={vstack({ gap: 8, align: "stretch" })}>
			<ProductFrame>
				<MonitorsChrome />
				<ProductFrame.Body designWidth="72rem">
					<RegionTable />
				</ProductFrame.Body>
				<ProductFrame.Footer>Cropped at the edge</ProductFrame.Footer>
			</ProductFrame>
			<ProductFrame>
				<MonitorsChrome />
				<ProductFrame.Body designWidth="72rem" fit="scale">
					<RegionTable />
				</ProductFrame.Body>
				<ProductFrame.Footer>Scaled to fit</ProductFrame.Footer>
			</ProductFrame>
		</div>
	),
} satisfies Stories;
