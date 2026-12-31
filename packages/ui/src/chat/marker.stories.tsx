/**
 * The notes between messages: a day, a delivery, a person joining, a lost connection and a reply
 * being written, then the bordered variant in every color.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { CheckIcon, TriangleAlertIcon, UserPlusIcon } from "@sdxc/icons";
import { vstack } from "@sdxc/u/layout";
import { maxIs } from "@sdxc/u/size";

import { textShimmer } from "../animations/index.js";
import { Spinner } from "../components/spinner.js";

import { Marker } from "./marker.js";

/** Every color of a marker. */
const COLORS = ["neutral", "brand", "success", "warning", "danger"] as const;

export default {
	betweenTurns: () => (
		<div mix={[vstack({ gap: 4, align: "stretch" }), maxIs("26rem")]}>
			<Marker variant="separator">
				<Marker.Content>Today</Marker.Content>
			</Marker>

			<Marker color="success">
				<Marker.Icon>
					<CheckIcon />
				</Marker.Icon>
				<Marker.Content>Delivered · 14:02</Marker.Content>
			</Marker>

			<Marker>
				<Marker.Icon>
					<UserPlusIcon />
				</Marker.Icon>
				<Marker.Content>Ana joined the conversation</Marker.Content>
			</Marker>

			<Marker variant="border" color="warning">
				<Marker.Icon>
					<TriangleAlertIcon />
				</Marker.Icon>
				<Marker.Content>Reconnecting — messages will send once you are back online</Marker.Content>
			</Marker>

			<Marker>
				<Marker.Icon aria-hidden={undefined}>
					<Spinner size="sm" aria-label="Generating a reply" />
				</Marker.Icon>
				<Marker.Content mix={[textShimmer()]}>Generating a reply…</Marker.Content>
			</Marker>
		</div>
	),
	colors: () => (
		<div mix={[vstack({ gap: 3, align: "stretch" }), maxIs("26rem")]}>
			{COLORS.map((color) => (
				<Marker key={color} variant="border" color={color}>
					<Marker.Icon>
						<TriangleAlertIcon />
					</Marker.Icon>
					<Marker.Content>Two messages are waiting to send ({color})</Marker.Content>
				</Marker>
			))}
		</div>
	),
} satisfies Stories;
