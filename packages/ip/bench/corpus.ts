/**
 * The addresses and CIDR rules the benchmarks read, built from a seeded generator so every
 * runtime and every library sees the same text: client addresses as a server receives them,
 * and an allow list of a few hundred networks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * A small linear congruential generator, so the corpus is the same on every runtime.
 *
 * @param seed - The starting state
 * @returns The next pseudo-random integer on each call
 */
function generator(seed: number): () => number {
	let state = seed;
	return () => {
		state = (Math.imul(state, 1_103_515_245) + 12_345) >>> 0;
		return state >>> 8;
	};
}

/**
 * Text no library reads as an address: what a misbehaving proxy or a scanner puts in a
 * header. Every library compared refuses each of these.
 */
const NOT_ADDRESSES = [
	"",
	"unknown",
	"example.com",
	"1.2.3.4.5",
	"256.1.2.3",
	"203.0.113.7:8080",
	"203.0.113.7, 198.51.100.1",
	" 203.0.113.7",
	"2001:db8::1::2",
	"2001:db8:0:0:0:0:0:0:1",
	"fffff::1",
	"2001:db8::g",
];

/**
 * Writes a random IPv6 group the way people do: often zero, sometimes small, otherwise any
 * value, in lowercase or uppercase.
 */
function group(next: () => number): string {
	let roll = next() % 10;
	let value = 0;
	if (roll >= 4) value = roll < 6 ? next() % 256 : next() % 65_536;
	let text = value.toString(16);
	return next() % 8 === 0 ? text.toUpperCase() : text;
}

/** An IPv4 address in dotted decimal, from a public-looking pool or a private network. */
function ipv4(next: () => number): string {
	let roll = next() % 10;
	if (roll === 0) return `10.${next() % 256}.${next() % 256}.${next() % 256}`;
	if (roll === 1) return `192.168.${next() % 256}.${next() % 256}`;
	if (roll === 2) return `172.${16 + (next() % 16)}.${next() % 256}.${next() % 256}`;
	return `${11 + (next() % 150)}.${next() % 256}.${next() % 256}.${next() % 256}`;
}

/**
 * An IPv6 address in global unicast space, written with the longest zero run compressed
 * when there is one, and in full otherwise.
 */
function ipv6(next: () => number): string {
	let groups = [(0x2400 + (next() % 0x800)).toString(16), group(next), group(next)];
	for (let index = 3; index < 8; index++) groups.push(group(next));
	let text = groups.join(":");
	return next() % 3 === 0 ? text : text.replace(/(^|:)0(:0)+(:|$)/, "::");
}

/**
 * Client addresses as a server sees them: four in five IPv4, the rest IPv6, and with
 * `invalid` set, one in ten header values that are no address at all.
 *
 * @param count - How many addresses to build
 * @param options - `invalid` mixes in refused text; `mapped` mixes in `::ffff:a.b.c.d`
 * @returns The addresses, in a stable order
 */
export function clientAddresses(
	count: number,
	options: { invalid: boolean; mapped: boolean },
): string[] {
	let next = generator(count * 7 + (options.invalid ? 1 : 0) + (options.mapped ? 2 : 0));
	let addresses: string[] = [];
	for (let index = 0; index < count; index++) {
		let roll = next() % 20;
		if (options.invalid && roll < 2) {
			addresses.push(NOT_ADDRESSES[next() % NOT_ADDRESSES.length] ?? "");
		} else if (options.mapped && roll === 2) {
			addresses.push(`::ffff:${ipv4(next)}`);
		} else if (roll < 6) {
			addresses.push(ipv6(next));
		} else {
			addresses.push(ipv4(next));
		}
	}
	return addresses;
}

/**
 * Addresses a server-side request guard classifies before connecting: public addresses
 * mixed with the private, loopback, link-local, multicast and unique-local ones every
 * library compared names the same way.
 *
 * @param count - How many addresses to build
 * @returns The addresses, in a stable order
 */
export function guardedAddresses(count: number): string[] {
	let next = generator(count * 13);
	let addresses: string[] = [];
	for (let index = 0; index < count; index++) {
		let byte = () => next() % 256;
		let roll = next() % 12;
		if (roll === 0) addresses.push(`127.0.0.${1 + (next() % 254)}`);
		else if (roll === 1) addresses.push(`169.254.${byte()}.${byte()}`);
		else if (roll === 2) addresses.push(`${224 + (next() % 16)}.${byte()}.${byte()}.${byte()}`);
		else if (roll === 3) addresses.push(`fe80::${group(next)}:${group(next)}`);
		else if (roll === 4)
			addresses.push(`fd${byte().toString(16).padStart(2, "0")}::${group(next)}`);
		else if (roll === 5) addresses.push("::1");
		else if (roll < 8) addresses.push(ipv6(next));
		else addresses.push(ipv4(next));
	}
	return addresses;
}

/**
 * An allow list: IPv4 networks from /8 to /32 and IPv6 networks from /20 to /64, each
 * written with its host bits clear, the way a firewall or a proxy configuration lists them.
 *
 * @param count - How many rules to build
 * @returns The rules as `network/prefix` text
 */
export function cidrRules(count: number): string[] {
	let next = generator(count * 31);
	let rules: string[] = [];
	for (let index = 0; index < count; index++) {
		if (next() % 5 === 0) {
			let prefix = 20 + (next() % 45);
			let words = [0x2400 + (next() % 0x800), next() % 65_536, next() % 65_536, next() % 65_536];
			let bits = prefix;
			let groups = words.map((word) => {
				let keep = Math.max(0, Math.min(16, bits));
				bits -= 16;
				return keep === 0 ? 0 : word & (0xffff << (16 - keep)) & 0xffff;
			});
			rules.push(`${groups.map((word) => word.toString(16)).join(":")}::/${prefix}`);
			continue;
		}
		let prefix = 8 + (next() % 25);
		let value = ((11 + (next() % 150)) * 2 ** 24 + (next() % 2 ** 24)) >>> 0;
		let mask = prefix === 32 ? 0xffff_ffff : ~(0xffff_ffff >>> prefix) >>> 0;
		let network = (value & mask) >>> 0;
		let octets = [24, 16, 8, 0].map((shift) => (network >>> shift) & 255);
		rules.push(`${octets.join(".")}/${prefix}`);
	}
	return rules;
}
