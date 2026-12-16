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
import { Badge, Logo } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";

import type { DeviceType } from "~/app/http/view-models/account-session";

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
		/** The app, address and dates of the session, in reading order. */
		facts: string[];
		isStale: boolean;
	}

	export interface Props {
		session: Session;
		labels: Labels;
		/** The control that ends the session, with the dialog it opens. */
		children: RemixNode;
	}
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
				<SettingsSection.Label>
					{session.name}{" "}
					{session.isStale && (
						<Badge color="neutral" variant="secondary">
							{labels.stale}
						</Badge>
					)}
				</SettingsSection.Label>
				<SettingsSection.Help>{session.facts.join(FACT_SEPARATOR)}</SettingsSection.Help>
				<SettingsSection.Control>{children}</SettingsSection.Control>
			</SettingsSection.Row>
		);
	};
}
