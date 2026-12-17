/**
 * The page where a person answers administrators who want to open an app as them, ends what
 * they allowed, and reads what happened before.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { LifeBuoyIcon } from "@sdxc/icons";
import { bg } from "@sdxc/u/color";
import { hstack } from "@sdxc/u/layout";
import { Button } from "@sdxc/ui";
import { Empty, SettingsSection } from "@sdxc/ui/app";

import type { SupportRequestRow } from "~/app/http/view-models/support-request";

import { SupportRequestItem } from "~/resources/components/support-request-item";
import routes from "~/routes/web";

namespace SupportView {
	export interface Labels {
		/** Headings of the three sections, each shown only with something under it. */
		waiting: string;
		current: string;
		past: string;
		allow: string;
		decline: string;
		end: string;
		empty: { title: string; description: string };
	}

	export interface Props {
		requests: SupportRequestRow[];
		labels: Labels;
	}
}

/** The buttons that act on one request, each posting its own `intent`. */
function Actions(handle: Handle<{ request: SupportRequestRow; labels: SupportView.Labels }>) {
	return () => {
		let { request, labels } = handle.props;
		return (
			<form
				method="post"
				action={routes.account.support.action.href()}
				mix={[hstack({ gap: 2, align: "center" })]}
			>
				<input type="hidden" name="requestId" value={request.id} />
				{request.state === "waiting" && (
					<>
						<Button
							type="submit"
							name="intent"
							value="decline"
							color="neutral"
							variant="surface"
							size="sm"
						>
							{labels.decline}
						</Button>
						<Button type="submit" name="intent" value="allow" color="brand" size="sm">
							{labels.allow}
						</Button>
					</>
				)}
				{request.state === "allowed" && (
					<Button
						type="submit"
						name="intent"
						value="end"
						color="neutral"
						variant="surface"
						size="sm"
					>
						{labels.end}
					</Button>
				)}
			</form>
		);
	};
}

/** Renders the sections that have something in them, or what the page is for when none do. */
export default function SupportView(handle: Handle<SupportView.Props>) {
	return () => {
		let { requests, labels } = handle.props;

		if (requests.length === 0) {
			return (
				<Empty kind="first-run" mix={[bg("var(--ui-surface-raised)")]}>
					<Empty.Icon>
						<LifeBuoyIcon size={20} />
					</Empty.Icon>
					<Empty.Title>{labels.empty.title}</Empty.Title>
					<Empty.Description>{labels.empty.description}</Empty.Description>
				</Empty>
			);
		}

		let sections = [
			{ title: labels.waiting, rows: requests.filter((row) => row.state === "waiting") },
			{ title: labels.current, rows: requests.filter((row) => row.state === "allowed") },
			{
				title: labels.past,
				rows: requests.filter((row) => row.state !== "waiting" && row.state !== "allowed"),
			},
		].filter((section) => section.rows.length > 0);

		return (
			<>
				{sections.map((section) => (
					<SettingsSection key={section.title} save="none">
						<SettingsSection.Header>
							<SettingsSection.Title>{section.title}</SettingsSection.Title>
						</SettingsSection.Header>
						<SettingsSection.Card role="list">
							{section.rows.map((request) => (
								<SupportRequestItem key={request.id} request={request}>
									{(request.state === "waiting" || request.state === "allowed") && (
										<Actions request={request} labels={labels} />
									)}
								</SupportRequestItem>
							))}
						</SettingsSection.Card>
					</SettingsSection>
				))}
			</>
		);
	};
}
