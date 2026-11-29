/**
 * The IANA IPv4 and IPv6 Special-Purpose Address Registries as one table, each row
 * citing the RFC it comes from. Classifying an address is a longest-prefix match
 * against this table; callers that need the CIDR list itself import it from here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * What a special-purpose range is for. `public` is every address no row claims, and
 * the few rows inside a reserved block that the registry marks globally reachable.
 */
export type Classification =
	| "public"
	| "unspecified"
	| "loopback"
	| "private"
	| "shared"
	| "link-local"
	| "documentation"
	| "benchmarking"
	| "multicast"
	| "reserved"
	| "unique-local"
	| "teredo"
	| "discard";

/**
 * One registry row, as written in the RFC that defines it. Nested rows stay listed
 * beside their parents; longest-prefix match decides which classification wins.
 */
export interface Row {
	/** The network as `address/prefix`, such as `10.0.0.0/8` or `2001:db8::/32`. */
	range: string;
	/** What addresses in this range are for. */
	classification: Classification;
	/** The RFC that defines the range, written `RFC 1918`. */
	rfc: string;
}

/**
 * Every special-purpose range, both versions in one list. Where rows nest, the
 * longest prefix decides, so `::1/128` is loopback inside the reserved `::/0`, and
 * the globally reachable anycast addresses inside `192.0.0.0/24` stay public.
 * Multicast and the IPv6 space outside `2000::/3` come from the address
 * architecture rather than the special-purpose registries, and are listed here so one
 * table answers for every address.
 */
export const SPECIAL_PURPOSE_RANGES: readonly Row[] = [
	{ range: "0.0.0.0/8", classification: "reserved", rfc: "RFC 791" },
	{ range: "0.0.0.0/32", classification: "unspecified", rfc: "RFC 1122" },
	{ range: "10.0.0.0/8", classification: "private", rfc: "RFC 1918" },
	{ range: "100.64.0.0/10", classification: "shared", rfc: "RFC 6598" },
	{ range: "127.0.0.0/8", classification: "loopback", rfc: "RFC 1122" },
	{ range: "169.254.0.0/16", classification: "link-local", rfc: "RFC 3927" },
	{ range: "172.16.0.0/12", classification: "private", rfc: "RFC 1918" },
	{ range: "192.0.0.0/24", classification: "reserved", rfc: "RFC 6890" },
	{ range: "192.0.0.9/32", classification: "public", rfc: "RFC 7723" },
	{ range: "192.0.0.10/32", classification: "public", rfc: "RFC 8155" },
	{ range: "192.0.2.0/24", classification: "documentation", rfc: "RFC 5737" },
	{ range: "192.88.99.0/24", classification: "reserved", rfc: "RFC 7526" },
	{ range: "192.168.0.0/16", classification: "private", rfc: "RFC 1918" },
	{ range: "198.18.0.0/15", classification: "benchmarking", rfc: "RFC 2544" },
	{ range: "198.51.100.0/24", classification: "documentation", rfc: "RFC 5737" },
	{ range: "203.0.113.0/24", classification: "documentation", rfc: "RFC 5737" },
	{ range: "224.0.0.0/4", classification: "multicast", rfc: "RFC 5771" },
	{ range: "240.0.0.0/4", classification: "reserved", rfc: "RFC 1112" },
	{ range: "255.255.255.255/32", classification: "reserved", rfc: "RFC 919" },
	{ range: "::/0", classification: "reserved", rfc: "RFC 4291" },
	{ range: "::/128", classification: "unspecified", rfc: "RFC 4291" },
	{ range: "::1/128", classification: "loopback", rfc: "RFC 4291" },
	{ range: "64:ff9b:1::/48", classification: "reserved", rfc: "RFC 8215" },
	{ range: "100::/64", classification: "discard", rfc: "RFC 6666" },
	{ range: "100:0:0:1::/64", classification: "reserved", rfc: "RFC 9780" },
	{ range: "2000::/3", classification: "public", rfc: "RFC 4291" },
	{ range: "2001::/23", classification: "reserved", rfc: "RFC 2928" },
	{ range: "2001::/32", classification: "teredo", rfc: "RFC 4380" },
	{ range: "2001:1::1/128", classification: "public", rfc: "RFC 7723" },
	{ range: "2001:1::2/128", classification: "public", rfc: "RFC 8155" },
	{ range: "2001:1::3/128", classification: "public", rfc: "RFC 9665" },
	{ range: "2001:2::/48", classification: "benchmarking", rfc: "RFC 5180" },
	{ range: "2001:3::/32", classification: "public", rfc: "RFC 7450" },
	{ range: "2001:4:112::/48", classification: "public", rfc: "RFC 7535" },
	{ range: "2001:20::/28", classification: "public", rfc: "RFC 7343" },
	{ range: "2001:30::/28", classification: "public", rfc: "RFC 9374" },
	{ range: "2001:db8::/32", classification: "documentation", rfc: "RFC 3849" },
	{ range: "3fff::/20", classification: "documentation", rfc: "RFC 9637" },
	{ range: "5f00::/16", classification: "reserved", rfc: "RFC 9602" },
	{ range: "fc00::/7", classification: "unique-local", rfc: "RFC 4193" },
	{ range: "fe80::/10", classification: "link-local", rfc: "RFC 4291" },
	{ range: "ff00::/8", classification: "multicast", rfc: "RFC 4291" },
];
