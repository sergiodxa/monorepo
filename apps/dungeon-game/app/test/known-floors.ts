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
			"rkrbs32pmw5mk5fjz9e26g5v0exhgvdhekv3vtzamj53ytukjq6jnwp8yg758ich0hwkr04wfb6ojugpn5leetzb24zksbqkltpf47vwpp7age4dxlfusun5dg6n19dr7ejuho32yqr992j08wdc6sey2ic7qt02v7okqpirtbgao6o5v53m51bxcg0ratceqvdly2hqh58tze5vdpjb70fd4x3r683injrftlv4bo3cp283vegxg0qjyj0unw9ezdm0wvwc6i1r1wc4pdjcyomhhtrr4q7idewvzp94tsmvbxv6w1qbl55akh055n2dszixb3czw0zeg87efhfxb6lp67l6py4sz9wqp5s6lj705p01j94g7hyk4upphyag2tkbz3100xx6kep16lov8fsbd3xvc4bnmi8j9td5ydabqqbggcgfs77qnt8qe866gi",
		dwellers: "ttvits3tv0fq6na3iehgola4l44t7xiw61do1hi187bnp9wj684cahwj57mhjifikn9l4ce6pri",
	},
	{
		seed: 3,
		shapes:
			"jppwcdcf7ptuoqisuw4bitqn5k5wv4gt2xsow338uk7u9lodp70aihn022nooj9sbz3iolpppm2ky6vdvqqqrhgpj65n69k54qpmej7vxczo2thy3p49o49s849aghh6emhee4oer30for2rm420t60cyn63muq8je5sfnskliou4onnhzdzrwnii4v5673sq34ssqnmdlnqo9uzlcjns20fcxosn56eh1rgzqv05lm8jjwek37hc2wmx6o99k3gt3p2idmf8qnjjya77cai5j71pvfwdsstxrlserz069gvrqaaomdu7ipajxc7mk31pve0dc32pufainhfi121s9fpd41k3lc8mxz08sz4mlacm7hlswn7makj0a7hs5ptiwaqv9jnrv19b4l2yq9i6a52jbsg118daykr2rmr7xeb8qreqws8w649acpvoh0a85",
		dwellers: "xr2x4rqq7iq1o0beq09j3rgjvmel9ml9j1ir8hdni84wartqfm8mami1bhxgf82lcvvutjlvb6d",
	},
	{
		seed: 42,
		shapes:
			"tbxb8up9yie81rv3jziq29uaqghtz70ttg4tsbf8yd0fvjvgil13xpyckvwyjlirom1ydzigwwebs1bx44gu4pl37kdhdqazbpqqtdy8dg4adsqop2klcvah5hnqadn556uf25c0x7w9g8f7jk8hhkvin362kkchbjjjwjkxvu6qd7zuw5lup74ugfvsphdm8bcost1s5rdasy5y8tr4h0izqi7g683inxk7jceaoeuyig14xuy8rnvc5xltz85zgqr3jgf66e989jyye8mts0l8q8izxp28u61gwxg4tsmvbetlupzf2x9qmdq0hpv47s3qdxvmrvpbdwd5xix98wstw5e9ghz5jkb69mtpl5ovjoaf5jpr76abg0vr2c420211ffz1ajfo645pgyz2sz87urr491pnacth5inkk5bz1k37x9b4wi7pjoqyb7srfw",
		dwellers: "k78gmji2afxyihm1ca6e7f0yn1ks00frcmzsc6wab384hd6a544osalgy33c66w5oorlmsuqwor",
	},
	{
		seed: 481516,
		shapes:
			"8gntxdexjri1bmlsgwili0in0uefwfgygngc0hq1na4k4xve0abx2te9frl9g2gcj5xcc1igwwew9cswaousluyj4q1l8x81dbcfyvjeewoykxuh7pn6dysgfc2sutc6o0dd3sefonnimcyylwdc6sv5dfbmtx52jshroqtevawyy25vabkydyu0mg39oyvxekoif9yn61zsy2lqio8h4zi2castgs2it8ninhclxmatiy2qer3281unpyo0f1x8059ht1ue1bl9rgcvdi16k9ectogj191v20qtozbili97yeqkyjrkvi64xx1zc5k2omc6uc6wp2a9lundf4j17m7j99xtwxhk9ih5hlf8nr73d2d410kyl72x4f2hxwk031cchs636srdmslawu5jcyc4rso7nvs0cu206mncgt9wect1a6j43r3it95xfq9y1p",
		dwellers: "96wmi6dbu6e4d11pre8wsoei8c52cxinm7d3bjanrpodyg9cmqmpxx5yx4weld0i15g1g1gy3k4",
	},
	{
		seed: 7,
		shapes:
			"nu7jtk5zub86gkw6x7yym9m6jk3rs0twto95eiizm74b9stqpwyt915gyows43puuli4dvt8w50k3yirmw0phdl0u3nhusz3wvfbuwrni235hlabsp6xlbrrce86srgtmm40mnf155egc2qud57yhck2iyduhtm72dqf97uwykmpo4uhento24tu9j5uzi5jaq0o2ijge1avsnkfun98tutgagdrn56eht3iy1djcxf7qy6w33t1bv9ho1zsyrgtr5im57dqwginyk9a3b2o8fnzurxzz2dphps6x9i069gvvxoefnmq4u08ct61sj52d3uqn3ev2e7ln4n3duxv7645dyfvpuwjt5cre3dk177a57jfy8c3oqsrmjuqnz9d0x7rwsr6d3ynhamznu5z5ii8y64epbrgfa6jfzyt9je7gyhw1giqkzw0rbb99q9y1p",
		dwellers: "r2gnh5hk9lb1zkcx78xoxd51fr4t786ukrfruk0renm3s09vbw5w611hc05uipzp5c70guvrrh7",
	},
];

/**
 * The floors of seed 5 while rooms already had every shape but every branch was a dead end, for whoever began then. They
 * are the ones the game published on 30 December 2026.
 */
export const KNOWN_BRANCHED = {
	seed: 5,
	shapes:
		"xul94tirgux5d294c7eisc37ruhfqztyyb5xrd5nmc7f326n1ytyt0dqf4cctdlu5bcf29pppm2yx0oigt5ykp5yz2wwwby9dlvvzbt0yu2fjppghyob47gum26aa7nkcbp9dp7o9p10dbh76i9ln08nh62dsomb8opj74jvd3jbe590pas0fb2dmwtsw3luf3mojq739zc8nzx4uiyzsnq1chgkp6p9t1f5j8zftdftn30b7kw4u2p0uvdrnekxgi0y66xso9muhari9f0v7cc17qaaydzbre1ld0lraryda6zwlpnr60oe7ea09vhrs8qnaypxoi0oj4o6hjlhwt82fndwewlmwfwhx3nn6odyc94eklpluw2hakkortbt73pukt5lwic3yjtorbux83uejj6ikg0m00j13ux1pkeok4nx0ehisk58ybh6of6y8v",
} as const;
