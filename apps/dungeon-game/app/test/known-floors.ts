/**
 * The signs of the floors the published game made before every five floors had a style of their own, for
 * the playthroughs of `COMPARED_WORLDS`. The dungeon goes on being that one, whatever it is dressed in. The
 * floors with a safe zone are the ones made since its refuge was arranged in corners, those with a chest have
 * it where it stays every day, and floor 89 has the boss of the Abyss. The cities are the ones made since a
 * statue stands in their middle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The floors of one playthrough: five characters for each, all of them and then who waits in some. */
export interface KnownFloors {
	seed: number;
	shapes: string;
	dwellers: string;
}

/** One entry for each playthrough compared, in the same order. */
export const KNOWN_FLOORS: ReadonlyArray<KnownFloors> = [
	{
		seed: 1,
		shapes:
			"rkrbs32pmw5mk5fjz9e2528j3exhgvdhekv3vtzamj53yuhhpy6jnwp8yg758ich0hwkr04wfb6ojugpn5leetzb24zksbq0j7sb47vwpp7age4dxlfusun59yngd9dr7ejuho32yqr992j08wdc6sey2ic7qt02v7okqpirtbipbjd5v53m51bxcg0ratceqvdpvszeh58tze5vdpjb70fd4x3r683injrftlv4bo3cp283vegxgv4pwv0unw9ezdm0wvwc6i1r1w9jeh6cyomhhtrr4q7idewvzp94tsmvbxv6w1qbl55akh055n2dsbt303czw0zeg87efhfxb6lp6hvprb4sz9wqp5s6lj705p01j94g7hyk4upphyag2tkbz3100xxdc5gd6lov8fsbd3xvc4bnmi8jkwbuzdabqqbggcgfs77qnt8qe866gi",
		dwellers: "ttvits3tv0fq6na3iehgola4l44t7xiw61do1hi187bnp9wj684cahwj57mhjifikn9l4ce6pri",
	},
	{
		seed: 3,
		shapes:
			"jppwcdcf7ptuoqisuw4bnbomik5wv4gt2xsow338uk7u9l21sn0aihn022nooj9sbz3iolpppm2ky6vdvqqqrhgpj65n69kzdykqej7vxczo2thy3p49o49s8qxx4hh6emhee4oer30for2rm420t60cyn63muq8je5sfnsklii1slonhzdzrwnii4v5673sq34u5z06dlnqo9uzlcjns20fcxosn56eh1rgzqv05lm8jjwek37hcl7g4qo99k3gt3p2idmf8qnjjyp94wli5j71pvfwdsstxrlserz069gvrqaaomdu7ipajxc7mk31yrc5gc32pufainhfi121s9fpdoe130c8mxz08sz4mlacm7hlswn7makj0a7hs5ptiwaqv9jnrv1ptmz7yq9i6a52jbsg118daykrvzgdnxeb8qreqws8w649acpvoh0a85",
		dwellers: "xr2x4rqq7iq1o0beq09j3rgjvmel9ml9j1ir8hdni84wartqfm8mami1bhxgf82lcvvutjlvb6d",
	},
	{
		seed: 42,
		shapes:
			"tbxb8up9yie81rv3jziq98uwughtz70ttg4tsbf8yd0fv89c9p13xpyckvwyjlirom1ydzigwwebs1bx44gu4pl37kdhdqahnyzttdy8dg4adsqop2klcvahjxnlvdn556uf25c0x7w9g8f7jk8hhkvin362kkchbjjjwjkxvuzcjp5uw5lup74ugfvsphdm8bca8cko5rdasy5y8tr4h0izqi7g683inxk7jceaoeuyig14xuy8r7iqwhltz85zgqr3jgf66e989jj088zts0l8q8izxp28u61gwxg4tsmvbetlupzf2x9qmdq0hpv458qnixvmrvpbdwd5xix98wstwghhd9z5jkb69mtpl5ovjoaf5jpr76abg0vr2c420211ffz1ajfdrxv6gyz2sz87urr491pnacth9jfw35bz1k37x9b4wi7pjoqyb7srfw",
		dwellers: "k78gmji2afxyihm1ca6e7f0yn1ks00frcmzsc6wab384hd6a544osalgy33c66w5oorlmsuqwor",
	},
	{
		seed: 481516,
		shapes:
			"8gntxdexjri1bmlsgwili71hbuefwfgygngc0hq1na4k4mhpsubx2te9frl9g2gcj5xcc1igwwew9cswaousluyj4q1l8x8d8g0vyvjeewoykxuh7pn6dysgwuulntc6o0dd3sefonnimcyylwdc6sv5dfbmtx52jshroqtevaicpwevabkydyu0mg39oyvxekofiuyv61zsy2lqio8h4zi2castgs2it8ninhclxmatiy2qer328k5un3o0f1x8059ht1ue1bl9rg7uwo16k9ectogj191v20qtozbili97yeqkyjrkvi64xx1zc5k206xguc6wp2a9lundf4j17m7j9ifgtxhk9ih5hlf8nr73d2d410kyl72x4f2hxwk031cchs636srmr5kywu5jcyc4rso7nvs0cu20m5zwpt9wect1a6j43r3it95xfq9y1p",
		dwellers: "96wmi6dbu6e4d11pre8wsoei8c52cxinm7d3bjanrpodyg9cmqmpxx5yx4weld0i15g1g1gy3k4",
	},
	{
		seed: 7,
		shapes:
			"nu7jtk5zub86gkw6x7yywejoqk3rs0twto95eiizm74b9h6snsyt915gyows43puuli4dvt8w50k3yirmw0phdl0u3nhuszyshn6uwrni235hlabsp6xlbrrxqhasrgtmm40mnf155egc2qud57yhck2iyduhtm72dqf97uwykbwnk7hento24tu9j5uzi5jaq0swdsse1avsnkfun98tutgagdrn56eht3iy1djcxf7qy6w33t1brtjwozsyrgtr5im57dqwginyk3tqdvo8fnzurxzz2dphps6x9i069gvvxoefnmq4u08ct61sj52odzhe3ev2e7ln4n3duxv7645d13kf2wjt5cre3dk177a57jfy8c3oqsrmjuqnz9d0x7rwsr6d3y7t4zznu5z5ii8y64epbrgfa6jqg362je7gyhw1giqkzw0rbb99q9y1p",
		dwellers: "r2gnh5hk9lb1zkcx78xoxd51fr4t786ukrfruk0renm3s09vbw5w611hc05uipzp5c70guvrrh7",
	},
];
