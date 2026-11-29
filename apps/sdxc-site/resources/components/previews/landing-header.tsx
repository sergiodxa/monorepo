/**
 * Live preview for `LandingHeader`: the default mono eyebrow over a chapter title and a
 * lead, then the other eyebrow looks — a linked quiet pill, a soft pill, the brand pill
 * centered, and a numbered chapter — each opening the band it would head.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { vstack } from "@sdxc/u/layout";
import { is, m, maxIs } from "@sdxc/u/size";
import { HeadingScope } from "@sdxc/ui";
import { LandingHeader } from "@sdxc/ui/landing";

/** The source the page shows, matching the markup below. */
const CODE = `<LandingHeader>
	<LandingHeader.Eyebrow>Monitoring</LandingHeader.Eyebrow>
	<LandingHeader.Title>Know it is down before your users do</LandingHeader.Title>
	<LandingHeader.Description>
		Checks run every thirty seconds from six regions, and an alert only fires when{" "}
		<strong>two of them agree</strong>.
	</LandingHeader.Description>
</LandingHeader>

<LandingHeader>
	<LandingHeader.Eyebrow variant="quiet" href="/examples/changelog/custom-domains">
		Status pages now support custom domains
	</LandingHeader.Eyebrow>
	<LandingHeader.Title>Your status page, on your domain</LandingHeader.Title>
	<LandingHeader.Description>
		Point status.yourcompany.com at the page and we issue the certificate.
	</LandingHeader.Description>
</LandingHeader>

<LandingHeader>
	<LandingHeader.Eyebrow variant="soft">Alerting</LandingHeader.Eyebrow>
	<LandingHeader.Title>Page the right person, once</LandingHeader.Title>
	<LandingHeader.Description>…</LandingHeader.Description>
</LandingHeader>

<LandingHeader layout="center">
	<LandingHeader.Eyebrow variant="pill">New</LandingHeader.Eyebrow>
	<LandingHeader.Title>Multi-region checks on every plan</LandingHeader.Title>
	<LandingHeader.Description>…</LandingHeader.Description>
</LandingHeader>

<LandingHeader>
	<LandingHeader.Eyebrow variant="numbered" index="02">Incidents</LandingHeader.Eyebrow>
	<LandingHeader.Title>Every incident writes its own timeline</LandingHeader.Title>
	<LandingHeader.Description>…</LandingHeader.Description>
</LandingHeader>`;

/** What the preview registry reads: the source to show, and the headers to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[is("full"), maxIs("44rem"), vstack({ gap: 12, align: "stretch" })]}>
			<HeadingScope>
				<LandingHeader mix={[m(0)]}>
					<LandingHeader.Eyebrow>Monitoring</LandingHeader.Eyebrow>
					<LandingHeader.Title>Know it is down before your users do</LandingHeader.Title>
					<LandingHeader.Description>
						Checks run every thirty seconds from six regions, and an alert only fires when{" "}
						<strong>two of them agree</strong>.
					</LandingHeader.Description>
				</LandingHeader>
			</HeadingScope>
			<HeadingScope>
				<LandingHeader mix={[m(0)]}>
					<LandingHeader.Eyebrow variant="quiet" href="/examples/changelog/custom-domains">
						Status pages now support custom domains
					</LandingHeader.Eyebrow>
					<LandingHeader.Title>Your status page, on your domain</LandingHeader.Title>
					<LandingHeader.Description>
						Point status.yourcompany.com at the page and we issue the certificate.
					</LandingHeader.Description>
				</LandingHeader>
			</HeadingScope>
			<HeadingScope>
				<LandingHeader mix={[m(0)]}>
					<LandingHeader.Eyebrow variant="soft">Alerting</LandingHeader.Eyebrow>
					<LandingHeader.Title>Page the right person, once</LandingHeader.Title>
					<LandingHeader.Description>
						Escalation policies follow the on-call rotation, so one failure pages one person.
					</LandingHeader.Description>
				</LandingHeader>
			</HeadingScope>
			<HeadingScope>
				<LandingHeader layout="center" mix={[m(0)]}>
					<LandingHeader.Eyebrow variant="pill">New</LandingHeader.Eyebrow>
					<LandingHeader.Title>Multi-region checks on every plan</LandingHeader.Title>
					<LandingHeader.Description>
						Every monitor now checks from six regions, on the free plan too.
					</LandingHeader.Description>
				</LandingHeader>
			</HeadingScope>
			<HeadingScope>
				<LandingHeader mix={[m(0)]}>
					<LandingHeader.Eyebrow variant="numbered" index="02">
						Incidents
					</LandingHeader.Eyebrow>
					<LandingHeader.Title>Every incident writes its own timeline</LandingHeader.Title>
					<LandingHeader.Description>
						Status changes, acknowledgements and fixes land on one record your postmortem starts
						from.
					</LandingHeader.Description>
				</LandingHeader>
			</HeadingScope>
		</div>
	),
};
