/**
 * One request to open an app as someone, as a row of a settings card: the app, what was asked
 * and why, what it allows, where it stands, and the controls its reader has. The person's
 * account and the admin area list the same requests through it, each in its own words.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { borderEdge, fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { flexWrap, hstack, vstack } from "@sdxc/u/layout";
import { p, pb, pbe, pbs, pis } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { Badge, Logo } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";

import FallbackImage from "~/resources/components/fallback-image";
import { PermissionList } from "~/resources/components/permission-list";

export namespace SupportRequestItem {
	/** A request with its sentences already composed for the reader. */
	export interface Request {
		id: string;
		app: string;
		logoUrl: string | null;
		/** Who asked whom, for which app. */
		title: string;
		/** Why, in the words of whoever asked. */
		reason: string;
		/** What it allows, each in the app's own words. */
		permissions: string[];
		/** Its dates, in reading order; a request with none ends at its permissions. */
		facts: string[];
		/** Where it stands, or `null` when the list around it already says so. */
		status: { label: string; color: "brand" | "success" | "neutral" } | null;
	}

	export interface Props {
		request: Request;
		/** What the reader can do about it, when there is anything left to do. */
		children?: RemixNode;
	}
}

/** Renders the row as a list item; its card carries `role="list"`. */
export function SupportRequestItem(handle: Handle<SupportRequestItem.Props>) {
	return () => {
		let { request, children } = handle.props;

		return (
			<SettingsSection.Row layout="action" role="listitem" mix={[p(5)]}>
				<SettingsSection.Media>
					<Logo>
						{request.logoUrl && <FallbackImage whole src={request.logoUrl} />}
						<Logo.Fallback aria-hidden="true">{request.app.charAt(0).toUpperCase()}</Logo.Fallback>
					</Logo>
				</SettingsSection.Media>
				<SettingsSection.Label mix={[hstack({ gap: 2, align: "center" }), flexWrap("wrap")]}>
					{request.title}
					{request.status && (
						<Badge color={request.status.color} variant="secondary">
							{request.status.label}
						</Badge>
					)}
				</SettingsSection.Label>
				<SettingsSection.Help
					mix={[vstack({ gap: 3 }), pbs(2), pbe(1), raw({ overflowWrap: "anywhere" })]}
				>
					<q
						mix={[
							fg("neutral.emphasis"),
							pis(3),
							pb(0.5),
							borderEdge("inline-start", { width: 2, color: "neutral" }),
						]}
					>
						{request.reason}
					</q>
					<PermissionList permissions={request.permissions} />
					{request.facts.length > 0 && <span mix={[text("xs")]}>{request.facts.join(" · ")}</span>}
				</SettingsSection.Help>
				{children && (
					<SettingsSection.Control mix={[hstack({ gap: 2, align: "center" }), flexWrap("wrap")]}>
						{children}
					</SettingsSection.Control>
				)}
			</SettingsSection.Row>
		);
	};
}
