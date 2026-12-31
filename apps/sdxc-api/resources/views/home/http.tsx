/**
 * How to call an operation without MCP: one paid exchange over plain HTTP, from the challenge to the
 * result.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { SITE_ORIGIN } from "~/config/site";
import {
	INLINE_CODE,
	PRE,
	SECTION,
	SECTION_HEADING,
	SECTION_LEAD,
} from "~/resources/views/home/styles";

/** Example unpaid → paid HTTP exchange. */
const HTTP_EXAMPLE = `# 1. Challenge
curl -i -X POST ${SITE_ORIGIN}/v1/semver.satisfies \\
  -H 'content-type: application/json' \\
  -d '{"version":"1.2.3","comparison":"^","against":"1.0.0"}'
# → 402 + PAYMENT-REQUIRED

# 2. Retry with PAYMENT-SIGNATURE from your x402 wallet
# → 200 + PAYMENT-RESPONSE + JSON result`;

/**
 * Renders the `#http` section.
 *
 * @returns The render function producing the section.
 */
export default function Http() {
	return () => (
		<section id="http" mix={SECTION} aria-labelledby="http-heading">
			<h2 id="http-heading" mix={SECTION_HEADING}>
				Call over plain HTTP
			</h2>
			<p mix={SECTION_LEAD}>
				<code mix={INLINE_CODE}>POST /v1/&lt;id&gt;</code> with a JSON body. Same prices and payment
				headers as MCP.
			</p>
			<pre mix={PRE}>
				<code>{HTTP_EXAMPLE}</code>
			</pre>
		</section>
	);
}
