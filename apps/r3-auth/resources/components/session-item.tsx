/**
 * One signed-in device as a settings row: its icon, what it is recognized by, what is known
 * about it, and whatever ends it. A person's own sessions page and the admin's page about
 * them list devices through it, so both describe a session the same way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { CircleQuestionMarkIcon, MonitorIcon, SmartphoneIcon, TabletIcon } from "@sdxc/icons";
import { raw } from "@sdxc/u/general";
import { flexWrap, hstack } from "@sdxc/u/layout";
import { Badge, Logo } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";

import type { DeviceType } from "~/app/http/view-models/account-session";

import { RowEnd } from "~/resources/components/row-end";

/** Keeps the dot on the line it ends, so a wrapped list of facts starts each line with a fact. */
const FACT_SEPARATOR = " · ";

/** The picture of each device class. */
const DEVICE_ICONS = {
	desktop: MonitorIcon,
	mobile: SmartphoneIcon,
	tablet: TabletIcon,
	unknown: CircleQuestionMarkIcon,
} satisfies Record<DeviceType, unknown>;

export namespace SessionItem {
	/** Copy every row of a list shares. */
	export interface Labels {
		/** Badge on a session untouched for long enough to look abandoned. */
		stale: string;
		/** Accessible names of the device icons. */
		device: Record<DeviceType, string>;
	}

	/** One session with its sentences already composed for the reader. */
	export interface Session {
		deviceType: DeviceType;
		/** What the device is recognized by, such as "Safari on iOS". */
		name: string;
		/** The app and address of the session, in reading order. */
		facts: string[];
		/** When it was last used, or that it is this one. */
		active: RemixNode;
		isStale: boolean;
	}

	export interface Props {
		session: Session;
		labels: Labels;
		/** The control that ends the session, with the dialog it opens. */
		children?: RemixNode;
	}
}

/** Where a long address may break: after a colon, which keeps each IPv6 group whole. */
const AFTER_COLON = /(?<=:)/;

/** The facts on one line, which a narrow row breaks between the groups of a long address. */
function Facts(handle: Handle<{ facts: string[] }>) {
	return () => {
		let [first, ...rest] = handle.props.facts.join(FACT_SEPARATOR).split(AFTER_COLON);
		return (
			<>
				{first}
				{rest.map((part) => (
					<>
						<wbr />
						{part}
					</>
				))}
			</>
		);
	};
}

/** Renders the row as a list item; its card carries `role="list"`. */
export function SessionItem(handle: Handle<SessionItem.Props>) {
	return () => {
		let { session, labels, children } = handle.props;
		let DeviceIcon = DEVICE_ICONS[session.deviceType];

		return (
			<SettingsSection.Row layout="action" role="listitem">
				<SettingsSection.Media>
					<Logo>
						<Logo.Fallback>
							<DeviceIcon size={18} role="img" aria-label={labels.device[session.deviceType]} />
						</Logo.Fallback>
					</Logo>
				</SettingsSection.Media>
				<SettingsSection.Label mix={[hstack({ gap: 2, align: "center" }), flexWrap("wrap")]}>
					{session.name}
					{session.isStale && (
						<Badge color="neutral" variant="secondary">
							{labels.stale}
						</Badge>
					)}
				</SettingsSection.Label>
				<SettingsSection.Help mix={[raw({ overflowWrap: "anywhere" })]}>
					<Facts facts={session.facts} />
				</SettingsSection.Help>
				<RowEnd date={session.active}>{children}</RowEnd>
			</SettingsSection.Row>
		);
	};
}
