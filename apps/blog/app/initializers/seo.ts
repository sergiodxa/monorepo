/**
 * The blog's one SEO instance, bound to the canonical origin, so every structured-data node
 * a page describes itself with names sergiodxa.com whichever host served the request, and
 * serializes safely inside its `<script>`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createSeo } from "@sdxc/seo";

import { PROFILE } from "~/config/profile";

/** The SEO instance whose schema builders and serializer every page shares. */
export const seo = createSeo({
	baseUrl: PROFILE.canonical.origin,
	siteName: PROFILE.name,
	defaultDescription: PROFILE.summary,
});
