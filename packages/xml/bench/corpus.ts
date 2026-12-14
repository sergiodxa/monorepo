/**
 * Builds the documents the comparison parses and writes: a real RSS feed read from
 * the package's fixture, and an Atom feed, a sitemap and a SAML response shaped like
 * the ones services publish, generated so every run times the same bytes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { readFileSync } from "node:fs";

/** A real 226 KB RSS 2.0 feed of 646 items, kept as the package's parsing fixture. */
const RSS_FIXTURE = new URL("../src/fixtures/sergiodxa-rss.xml", import.meta.url);

/**
 * Reads the full RSS fixture.
 *
 * @returns The feed's text
 */
export function largeFeed(): string {
	return readFileSync(RSS_FIXTURE, "utf8");
}

/**
 * Cuts the RSS fixture down to its first items, the size a feed reader fetches for
 * a typical blog, keeping the channel's own elements.
 *
 * @param items - How many items to keep
 * @returns A well-formed feed holding the first `items` items
 */
export function smallFeed(items: number): string {
	let source = largeFeed();
	let cursor = 0;
	for (let count = 0; count < items; count++) {
		cursor = source.indexOf("</item>", cursor) + "</item>".length;
	}
	return `${source.slice(0, cursor)}</channel></rss>`;
}

/**
 * Writes an Atom feed whose entries carry what real ones do: namespaced elements,
 * attributes on links and categories, escaped HTML content, CDATA summaries, and
 * numeric references every library resolves.
 *
 * @param entries - How many entries the feed holds
 * @returns The feed's text
 */
export function atomFeed(entries: number): string {
	let parts = [
		`<?xml version="1.0" encoding="utf-8"?>`,
		`<feed xmlns="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/" xml:lang="en">`,
		`<title type="text">Notes &amp; Tutorials</title>`,
		`<id>urn:uuid:60a76c80-d399-11d9-b93C-0003939e0af6</id>`,
		`<updated>2026-11-30T18:30:02Z</updated>`,
		`<link rel="self" type="application/atom+xml" href="https://example.com/feed.atom"/>`,
		`<link rel="alternate" type="text/html" href="https://example.com/"/>`,
		`<author><name>Ana Pérez</name><email>ana@example.com</email></author>`,
	];
	for (let entry = 0; entry < entries; entry++) {
		parts.push(
			`<entry>`,
			`<title type="html">Post ${entry}: caching &amp; streaming in Workers&#8230;</title>`,
			`<id>https://example.com/posts/${entry}</id>`,
			`<link rel="alternate" type="text/html" href="https://example.com/posts/${entry}?utm_source=feed&amp;utm_medium=atom"/>`,
			`<published>2026-11-${String((entry % 28) + 1).padStart(2, "0")}T09:00:00Z</published>`,
			`<updated>2026-11-${String((entry % 28) + 1).padStart(2, "0")}T10:15:00Z</updated>`,
			`<category term="workers" label="Cloudflare Workers"/><category term="caching"/>`,
			`<media:thumbnail url="https://example.com/images/${entry}.png" width="1200" height="630"/>`,
			`<summary type="html"><![CDATA[<p>A short look at <em>post ${entry}</em> &mdash; with code.</p>]]></summary>`,
			`<content type="html">&lt;p&gt;Responses stream through a &lt;code&gt;TransformStream&lt;/code&gt;,`,
			` so the first byte leaves before the last one is read&#160;&#8212; here is how &amp; why.&lt;/p&gt;`,
			`&lt;pre&gt;&lt;code&gt;let response = await fetch(request);&lt;/code&gt;&lt;/pre&gt;`,
			`&lt;p&gt;Café, naïve, “quotes” &#x2014; all as references: &#233;&#239;&#8220;&#8221;.&lt;/p&gt;</content>`,
			`</entry>`,
		);
	}
	parts.push(`</feed>`);
	return parts.join("\n");
}

/**
 * Writes a sitemap with alternate-language and image extensions, the shape a
 * content site publishes for crawlers.
 *
 * @param urls - How many `<url>` entries it lists
 * @returns The sitemap's text
 */
export function sitemap(urls: number): string {
	let parts = [
		`<?xml version="1.0" encoding="UTF-8"?>`,
		`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">`,
	];
	for (let url = 0; url < urls; url++) {
		parts.push(
			`  <url>`,
			`    <loc>https://example.com/articles/${url}-a-title-for-this-article</loc>`,
			`    <lastmod>2026-${String((url % 12) + 1).padStart(2, "0")}-15</lastmod>`,
			`    <changefreq>weekly</changefreq>`,
			`    <priority>0.${(url % 9) + 1}</priority>`,
			`    <xhtml:link rel="alternate" hreflang="es" href="https://example.com/es/articles/${url}"/>`,
			`    <image:image><image:loc>https://example.com/images/${url}.jpg</image:loc></image:image>`,
			`  </url>`,
		);
	}
	parts.push(`</urlset>`);
	return parts.join("\n");
}

/**
 * Writes a signed SAML 2.0 response as an identity provider posts it: a protocol
 * envelope, an assertion, an XML signature with digest and certificate, conditions,
 * and an attribute statement.
 *
 * @returns The response's text
 */
export function samlResponse(): string {
	let certificate = "MIIDdzCCAl+gAwIBAgIEbJ3e".repeat(40);
	let attributes = [
		["email", "ana@example.com"],
		["givenName", "Ana"],
		["surname", "Pérez"],
		["groups", "engineering"],
		["groups", "on-call &amp; incidents"],
		["department", "Platform"],
	]
		.map(
			([name, value]) =>
				`<saml:Attribute Name="${name}" NameFormat="urn:oasis:names:tc:SAML:2.0:attrname-format:basic"><saml:AttributeValue xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:type="xs:string">${value}</saml:AttributeValue></saml:Attribute>`,
		)
		.join("\n");
	return `<?xml version="1.0" encoding="UTF-8"?>
<samlp:Response xmlns:samlp="urn:oasis:names:tc:SAML:2.0:protocol" xmlns:saml="urn:oasis:names:tc:SAML:2.0:assertion" ID="_8e8dc5f69a98cc4c1ff3427e5ce34606fd672f91e6" Version="2.0" IssueInstant="2026-11-30T09:15:27Z" Destination="https://sp.example.com/saml/acs" InResponseTo="ONELOGIN_4fee3b046395c4e751011e97f8900b5273d56685">
  <saml:Issuer>https://idp.example.com/metadata.php</saml:Issuer>
  <samlp:Status><samlp:StatusCode Value="urn:oasis:names:tc:SAML:2.0:status:Success"/></samlp:Status>
  <saml:Assertion xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xs="http://www.w3.org/2001/XMLSchema" ID="_d71a3a8e9fcc45c9e9d248ef7049393fc8f04e5f75" Version="2.0" IssueInstant="2026-11-30T09:15:27Z">
    <saml:Issuer>https://idp.example.com/metadata.php</saml:Issuer>
    <ds:Signature xmlns:ds="http://www.w3.org/2000/09/xmldsig#">
      <ds:SignedInfo>
        <ds:CanonicalizationMethod Algorithm="http://www.w3.org/2001/10/xml-exc-c14n#"/>
        <ds:SignatureMethod Algorithm="http://www.w3.org/2001/04/xmldsig-more#rsa-sha256"/>
        <ds:Reference URI="#_d71a3a8e9fcc45c9e9d248ef7049393fc8f04e5f75">
          <ds:Transforms>
            <ds:Transform Algorithm="http://www.w3.org/2000/09/xmldsig#enveloped-signature"/>
            <ds:Transform Algorithm="http://www.w3.org/2001/10/xml-exc-c14n#"/>
          </ds:Transforms>
          <ds:DigestMethod Algorithm="http://www.w3.org/2001/04/xmlenc#sha256"/>
          <ds:DigestValue>tQDisBXKTQ+9OXJO5r7KuJga+KI=</ds:DigestValue>
        </ds:Reference>
      </ds:SignedInfo>
      <ds:SignatureValue>${"lVfKe2JgIfr/eyDVR3sGXJDd8+v0Jq7rU1HnaVEB/vwg3PCqzTBG5h2T9F1mpGRb".repeat(6)}</ds:SignatureValue>
      <ds:KeyInfo><ds:X509Data><ds:X509Certificate>${certificate}</ds:X509Certificate></ds:X509Data></ds:KeyInfo>
    </ds:Signature>
    <saml:Subject>
      <saml:NameID SPNameQualifier="https://sp.example.com/metadata" Format="urn:oasis:names:tc:SAML:2.0:nameid-format:transient">_ce3d2948b4cf20146dee0a0b3dd6f69b6cf86f62d7</saml:NameID>
      <saml:SubjectConfirmation Method="urn:oasis:names:tc:SAML:2.0:cm:bearer">
        <saml:SubjectConfirmationData NotOnOrAfter="2026-11-30T09:20:27Z" Recipient="https://sp.example.com/saml/acs" InResponseTo="ONELOGIN_4fee3b046395c4e751011e97f8900b5273d56685"/>
      </saml:SubjectConfirmation>
    </saml:Subject>
    <saml:Conditions NotBefore="2026-11-30T09:14:57Z" NotOnOrAfter="2026-11-30T09:20:27Z">
      <saml:AudienceRestriction><saml:Audience>https://sp.example.com/metadata</saml:Audience></saml:AudienceRestriction>
    </saml:Conditions>
    <saml:AuthnStatement AuthnInstant="2026-11-30T09:15:27Z" SessionNotOnOrAfter="2026-12-01T01:15:27Z" SessionIndex="_be9967abd904ddcae3c0eb4189adbe3f71e327cf93">
      <saml:AuthnContext><saml:AuthnContextClassRef>urn:oasis:names:tc:SAML:2.0:ac:classes:Password</saml:AuthnContextClassRef></saml:AuthnContext>
    </saml:AuthnStatement>
    <saml:AttributeStatement>
${attributes}
    </saml:AttributeStatement>
  </saml:Assertion>
</samlp:Response>`;
}
