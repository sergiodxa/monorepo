/**
 * The advisors' voices in English: who they are, and the lines each says about a matter at each
 * level, with the advice they give when asked. A line quotes only the figures its matter carries,
 * so it never claims a place, a time or a building the city does not have.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	ui: {
		title: "Advisors",
		wantsToTalk: "Someone wants a word",
		nobody: "All quiet. Nobody needs you right now.",
		suggest: "What do you suggest?",
		badge:
			".input {$count :number}\n.match $count\none {{{$count} wants to talk}}\n* {{{$count} want to talk}}",
	},
	people: {
		treasury: {
			name: "Irene Valdés",
			area: "Treasury",
			voice: "Careful, counts every peso, dry humour.",
		},
		utilities: {
			name: "Tomás Olmedo",
			area: "Utilities",
			voice: "An engineer who started on the crews; practical.",
		},
		streets: {
			name: "Nora Quiroga",
			area: "Transport",
			voice: "Knows every corner and every pothole; talks like a neighbour.",
		},
		services: {
			name: "Julián Ibarra",
			area: "Schools, health",
			voice: "A doctor turned administrator; warm and persistent.",
		},
		planning: {
			name: "Marta Lezcano",
			area: "Urban planning",
			voice: "An architect; patient, thinks in blocks and decades.",
		},
		environment: {
			name: "Bruno Achával",
			area: "Environment",
			voice: "A naturalist who walks the riverbank; calm, notices what others miss.",
		},
		politics: {
			name: "Esteban Moralejo",
			area: "Politics",
			voice: "A seasoned operator who reads the chamber and the street.",
		},
	},
	rejoinders: {
		cost: {
			a: "Lovely, but with what money?",
			b: "If we do it, let's do it knowing the till won't stretch much further.",
			c: "I'll back it if someone tells me where the money comes from.",
		},
		law: {
			a: "That needs a law, and today we don't have the votes.",
			b: "Fine for a speech. It won't get through the chamber.",
			c: "Count the hands first. Right now they aren't there.",
		},
	},
	matters: {
		treasury: {
			"in-the-red": {
				first: {
					a: "We closed the month in the red. The heaviest bill was {$reason}.",
					b: "I checked the numbers twice. More went out than came in, and {$reason} took the biggest share.",
					c: "Suppliers got paid, salaries went out, and the till went down. Look at {$reason}.",
					d: "The month didn't add up. If you're looking for where it went, start with {$reason}.",
					e: "I don't like the look of this month's books. {$reason} alone ate most of it.",
				},
				lasting: {
					a: "Another month in the red. One we can afford; a habit we can't.",
					b: "Still spending more than comes in, and {$reason} is again the biggest bill.",
					c: "I keep closing the books in the red. Sooner or later someone will ask me why.",
				},
				advice:
					"There are two ways out: more coming in or less going out. Raise a tax a little, or trim {$reason} if you can. A loan buys you air; it won't get you out of the hole.",
			},
			surplus: {
				first: {
					a: "We closed the month in the black. Let's not celebrate too loudly, but it's a relief.",
					b: "More came in than went out this month. I'll sleep well tonight.",
					c: "A month with money left over. Let's keep it that way.",
				},
			},
			"renovation-pays": {
				first: {
					a: "I ran the numbers on renovating a {$building}: it pays for itself. Worth thinking about.",
					b: "The engineers say a {$building} could be renovated. The work takes a while, but the savings stay.",
					c: ".input {$days :number}\n.match $days\none {{A {$building} renovation would take {$days} day and cost less than it saves. Rare to say that.}}\n* {{A {$building} renovation would take {$days} days and cost less than it saves. Rare to say that.}}",
				},
				advice:
					"Renovate the {$building} when there's money in the till; the inspector shows what it costs and what it saves.",
			},
		},
		utilities: {
			"power-shortage": {
				first: {
					a: "I'm getting complaints from people losing power. For now it comes and goes.",
					b: "The office has taken several calls about power cuts.",
					c: "People are asking whether to buy a generator. That's never a good sign.",
					d: "Lights flicker and then go out. People are starting to notice.",
					e: "My phone rings and it's always the same thing: no power.",
					f: "There are households cooking by candlelight. They aren't doing it for the mood.",
				},
				lasting: {
					a: "The cuts keep coming. People have stopped asking when the power's back and started asking who's responsible.",
					b: "The crews know by heart which streets go dark. And I'll tell you this: it isn't the cables.",
					c: "Another month of cuts. People are buying candles, and they aren't speaking well of us.",
				},
				severe: {
					a: "Not even half the power the city needs is getting through. This is an emergency now.",
					b: "People stop me in the street to ask about the power, and I've nothing good to tell them.",
				},
				advice:
					"We need more generation: another plant, or solar if there's room. If there's already plenty, check the network view for a line that's full.",
			},
			"water-shortage": {
				first: {
					a: "People say the taps run thin. Some days, barely a trickle.",
					b: "I've had calls about low water pressure. Showers are getting short.",
					c: "Neighbours are filling buckets while the water runs. They've learned.",
					d: "The water comes and goes. People are starting to keep a bottle by the sink.",
					e: "Someone asked me if they should buy a tank for the roof. I didn't know what to say.",
				},
				lasting: {
					a: "Still not enough water. People are tired of planning their day around the tap.",
					b: "Another month of thin taps. The complaints don't stop, they just get shorter.",
					c: "The crews say the pipes are fine. What we're short of is water.",
				},
				severe: {
					a: "Not even half the water the city needs is coming out of the taps. This is serious.",
					b: "There are homes with dry taps. People are carrying water. That can't go on.",
				},
				advice:
					"We need more water: another pump beside the river or a well where the ground allows it. If supply is fine, check the network view for a main that's full.",
			},
			"river-low": {
				first: {
					a: "The river's running low this month. The intakes can't take all they're built for.",
					b: "Less water than usual is coming down the river; the intakes are taking what it allows.",
					c: "Dry month. The river's down, and the taps feel it first.",
				},
				lasting: {
					a: "The river's still low. As long as it doesn't rain upstream, the intakes stay short.",
					b: "Another month waiting on the river. We can't keep hanging the whole city on it.",
				},
				severe: {
					a: "The river gives us less than half of what the city drinks. This is a drought now.",
					b: "More pumps on the river won't help: they all share the same thin stream.",
				},
				advice:
					"Don't rely on the river alone: a well field or an estuary intake keeps water flowing in a dry month.",
			},
			"river-tight": {
				first: {
					a: "Our pumps are taking most of what the river can spare. In a dry month that won't be enough.",
					b: "The river's fine for now. But we lean on it more every month, and it doesn't rain every month.",
					c: "Heads up: if we get a dry spell, the river won't keep up with the city.",
				},
				lasting: {
					a: "We're still leaning on the river for nearly everything. One dry month and we'll feel it.",
					b: "The city keeps drinking more from the same river. That margin is thin.",
				},
				advice:
					"Before the dry season, add water that doesn't depend on rain: a well where the ground allows it, or an intake on the estuary.",
			},
			"power-line-full": {
				first: {
					a: "At one end of the network people say the power comes through weak; nearer in, it's all fine.",
					b: "The households at the far end say they get very little power. The ones nearer in don't notice a thing.",
					c: "One of the crew told me a stretch of line hums like it can't take any more.",
				},
				lasting: {
					a: "Same end of the network, same complaints about the power, every week.",
					b: "That stretch is still at its limit. Anything built beyond it will have the same trouble.",
				},
				severe: {
					a: "Beyond that stretch of line, hardly anyone has power.",
					b: "Past that line, it's dark. The power just doesn't get there.",
				},
				advice:
					"Relay that stretch in a bigger design; the network view shows which one. If it's already the biggest, run a second line from another side.",
			},
			"water-line-full": {
				first: {
					a: "At one end of the network the water comes out weak; nearer in, the pressure's fine.",
					b: "The households at the far end say their taps barely run. The ones nearer in don't notice a thing.",
					c: "The crews say one main is carrying all it can.",
				},
				lasting: {
					a: "Same end of the network, same thin taps, every week.",
					b: "That main is still at its limit. Anything built beyond it will have the same trouble.",
				},
				severe: {
					a: "Beyond that main, hardly anyone has water.",
					b: "Past that main, the taps are dry.",
				},
				advice:
					"Relay that main in a bigger design; the network view shows which one. If it's already the biggest, lay a second main from another side.",
			},
			"power-line-largest": {
				first: {
					a: "That line is as heavy as they come, and it's still not enough for what lies beyond it.",
					b: "We can't put a thicker cable there: there isn't one. The far end keeps falling short.",
					c: "The crew says that line is carrying all a line can carry. The far end still wants more.",
				},
				lasting: {
					a: "Still one line feeding too many homes. No cable can do it alone.",
					b: "The far end keeps losing power, and that line can't grow any more.",
				},
				advice:
					"Run a second line to the buildings beyond it, from another side of the network, so one line doesn't carry them all.",
			},
			"water-line-largest": {
				first: {
					a: "That main is the biggest we lay, and it's still not enough for what lies beyond it.",
					b: "There's no bigger pipe for that stretch. The far end keeps running thin.",
					c: "The crew says that main is carrying all a main can carry. The far end still wants more.",
				},
				lasting: {
					a: "Still one main feeding too many homes. No pipe can do it alone.",
					b: "The far end keeps running short of water, and that main can't grow any more.",
				},
				advice:
					"Lay a second main to the buildings beyond it, from another side of the network, so one main doesn't carry them all.",
			},
			"power-holding-growth": {
				first: {
					a: "A developer asked me for a power connection and I had to say we can't take on more load.",
					b: "Builders want to know if there's power for new buildings. Right now, there isn't room.",
					c: "Every new building needs power, and the grid has none to spare. They're waiting on me.",
					d: "The plans are ready and the land is there. What's missing comes down the wire.",
					e: "I'm turning builders away at the door. That isn't my job, but there's no power to offer.",
				},
				lasting: {
					a: "Developers are still waiting for power before they build. Some have stopped asking.",
					b: "The city wants to grow and the grid won't let it. Still.",
				},
				advice:
					"Add generation before more is built: another plant or solar. Developers start as soon as the network has room for their load.",
			},
			"water-holding-growth": {
				first: {
					a: "A developer asked me about a water connection and I had to say there's none to spare.",
					b: "Builders want to know if there's water for new buildings. Right now, there isn't.",
					c: "Plans are on hold because of the water. Every new home needs it, and we haven't got it.",
					d: "The land is ready. What's missing comes through the pipes.",
					e: "I'm telling builders to wait. Not my favourite part of the job.",
				},
				lasting: {
					a: "Developers are still waiting for water before they build.",
					b: "The city wants to grow and the water won't stretch. Still.",
				},
				advice:
					"Add water before more is built: another pump or a well. Developers start as soon as the network has water for them.",
			},
			"plant-down": {
				first: {
					a: "A {$building} broke down. The crew is on it, but it'll cost us.",
					b: "We lost a {$building} today. It's being repaired.",
					c: "Bad news: a {$building} stopped. Good news: we already know what's wrong.",
				},
				advice:
					"Repairs come out of the maintenance budget; keep it funded and breakdowns get rarer. One more plant than you need covers the next one.",
			},
		},
		streets: {
			"no-road": {
				first: {
					a: "There's zoned land no street reaches. Nobody's going to build where you can't drive.",
					b: "Builders tell me they love the plot, but how do they get there?",
					c: "Some lots are out of reach: no street leads to them.",
					d: "I walked the new blocks. Lovely, except there's no way in.",
					e: "A builder asked me for directions to a plot. I couldn't give them any.",
				},
				lasting: {
					a: "That land is still cut off. Without a street, it stays empty.",
					b: "Still no way in to those lots. They'll wait as long as we do.",
				},
				advice:
					"Run a street to the zoned land, joined to the rest so it reaches the highway; lots fill once they have a way out.",
			},
			"road-closed": {
				first: {
					a: "A street gave way and it's closed for repairs. Traffic is going round.",
					b: "We've closed a stretch that broke. People grumble about the detour, but it's safer.",
					c: "A road failed today. The crew's on it.",
					d: "There's a closed street and a lot of people taking the long way.",
					e: "One street is closed after it broke. It's back in a couple of days.",
				},
				advice:
					"Worn streets break. Funding maintenance keeps them in shape; the condition view shows which are worst.",
			},
			potholes: {
				first: {
					a: "The garages round here say they can't keep up with shock absorbers.",
					b: "People keep sending me photos of potholes. Some of them have names by now.",
					c: "There are streets people avoid now; they say it wrecks their cars.",
					d: "I drove across town this morning. My back is still complaining.",
					e: "Drivers zigzag down some streets. They're not drunk; they're dodging holes.",
				},
				lasting: {
					a: "The potholes are still there. This month car repairs cost people {$carDamage}.",
					b: "People don't send me photos of potholes anymore; they send me their mechanics' bills.",
					c: "The holes keep growing. So does what people pay the mechanic.",
				},
				severe: {
					a: "Some stretches aren't street anymore, just gravel. Cars crawl through at walking pace.",
					b: "There are streets that are more hole than road. People avoid them entirely.",
				},
				advice:
					"Raise the maintenance budget: with money, the crews patch what's worn and resurface what's broken. It's cheaper than waiting for it all to break.",
			},
			repaved: {
				first: {
					a: "The crews finished their work this month. Nobody called me about their tyres today.",
					b: ".input {$patched :number}\n.match $patched\none {{We patched {$patched} stretch of street. You can feel it when you drive.}}\n* {{We patched {$patched} stretches of street. You can feel it when you drive.}}",
					c: "Fresh asphalt and new patches. The garages will have a quiet month.",
				},
			},
			"roads-worn": {
				first: {
					a: "The streets are getting tired. Not broken yet, but you can see it coming.",
					b: "I see more cracks every week. Today they're cracks; tomorrow they're holes.",
					c: "The crews say there's more wear than they can get to.",
				},
				lasting: {
					a: "The streets keep wearing down. The longer we wait, the more it costs.",
					b: "Still more wear than repair. It adds up.",
				},
				advice:
					"Fund maintenance fully: worn streets are patched cheaply, broken ones cost a full resurfacing.",
			},
		},
		services: {
			"leaving-school": {
				first: {
					a: "A family came to say goodbye. They're off to somewhere their kids have a school.",
					b: ".input {$people :number}\n.match $people\none {{{$people} person left this week. They mentioned the children's schooling.}}\n* {{{$people} people left this week. More than one mentioned the children's schooling.}}",
					c: "Parents ask me where to enrol their kids. I don't always have an answer.",
					d: "Some families are moving away with the school year in mind.",
					e: "Families tell me the school run here is a problem. Some have decided to leave.",
				},
				lasting: {
					a: "Families keep leaving over schooling. The ones arriving ask about schools first.",
					b: "It isn't one family: every week someone leaves for the same reason.",
				},
				advice:
					"We need school places near where people live, and staffed. The services view shows where pupils have no seat or no school within reach.",
			},
			"leaving-care": {
				first: {
					a: "A family came to say goodbye. They want a doctor close to home.",
					b: ".input {$people :number}\n.match $people\none {{{$people} person left this week. They mentioned their health.}}\n* {{{$people} people left this week. More than one mentioned their health.}}",
					c: "People ask me where they should go when they're ill. I don't always have an answer.",
					d: "Older people especially are leaving. They want care nearby.",
					e: "Some families are moving to where getting seen by a doctor is easier.",
				},
				lasting: {
					a: "People keep leaving over healthcare. The ones arriving ask about clinics first.",
					b: "It isn't one family: every week someone leaves for the same reason.",
				},
				advice:
					"We need clinics near where people live, and staffed. The services view shows where care doesn't reach.",
			},
			"leaving-both": {
				first: {
					a: "A family came to say goodbye. They told me they can't raise their kids here the way they want to.",
					b: ".input {$people :number}\n.match $people\none {{{$people} person left this week, talking about schools and doctors.}}\n* {{{$people} people left this week. More than one mentioned the kids and their health.}}",
					c: "Families ask me where the school is and where the doctor is. Too often, I have to say there isn't one nearby.",
					d: "People are leaving for towns with schools and clinics. I understand them.",
					e: "Every goodbye sounds the same: the kids, the doctor.",
				},
				lasting: {
					a: "Families keep leaving. The ones arriving ask about the school and the clinic first.",
					b: "It isn't one family: every week someone leaves for the same reasons.",
				},
				advice:
					"We need schools and clinics near where people live, and staffed. The services view shows where they don't reach.",
			},
			"school-too-far": {
				first: {
					a: "Families tell me the nearest school is too far to walk to.",
					b: ".input {$pupils :number}\n.match $pupils\none {{There's a child with no school within reach of home.}}\n* {{There are {$pupils} children with no school within reach of home.}}",
					c: "Families spend the morning on the road just to get the kids to class.",
					d: "Parents ask me how their kids are supposed to get to school. It's a fair question.",
					e: "Some children are at home on school days. The school is too far away.",
					f: "Families have started sharing lifts to school. Not everyone has someone to share with.",
				},
				lasting: {
					a: "Still children too far from any school. A school year doesn't wait.",
					b: "The families' trip to school hasn't got any shorter.",
					c: "Every week, the same families ask me the same thing: when is a school coming?",
				},
				advice:
					"Build a school nearer the homes, or enact school buses in Policies to carry pupils farther; the services view shows who is out of reach.",
			},
			"school-too-far-by-bus": {
				first: {
					a: "Even with the school buses, some children can't reach a school.",
					b: ".input {$pupils :number}\n.match $pupils\none {{The bus can't get a child to school in time.}}\n* {{The bus can't get {$pupils} children to school in time.}}",
					c: "The drivers say some routes are too long to make before class.",
				},
				lasting: {
					a: "Still children the bus can't take to school.",
					b: "The buses keep running, and some families still go without a school.",
				},
				advice: "Build a school nearer those homes, or let the buses ride longer in Policies.",
			},
			"fewer-school": {
				first: {
					a: "Families who come to look around ask about schools, and some don't come back.",
					b: "People thinking of moving here want to know where their kids would study.",
					c: "As the city grows, families weigh the schools more. We're losing some of them.",
				},
				lasting: {
					a: "Fewer families settle here than could. The schools are part of why.",
					b: "Still the same question from newcomers: where's the school?",
				},
				advice:
					"More school places near the homes would bring families that are choosing elsewhere today.",
			},
			"fewer-care": {
				first: {
					a: "People who come to look around ask where they'd see a doctor, and some don't come back.",
					b: "Families thinking of moving here want care close by.",
					c: "As the city grows, people weigh healthcare more. We're losing some of them.",
				},
				lasting: {
					a: "Fewer people settle here than could. Healthcare is part of why.",
					b: "Still the same question from newcomers: where's the clinic?",
				},
				advice:
					"More clinic places near the homes would bring people who are choosing elsewhere today.",
			},
			"fewer-both": {
				first: {
					a: "People come to look around, ask about schools and doctors, and some don't come back.",
					b: "Families thinking of moving here ask two things: the school and the clinic.",
					c: "As the city grows, services weigh more. We're losing families over them.",
				},
				lasting: {
					a: "Fewer families settle here than could. Schools and clinics are why.",
					b: "Still the same questions from newcomers: the school, the clinic.",
				},
				advice:
					"Schools and clinics near the homes would bring families who are choosing elsewhere today.",
			},
		},
		planning: {
			building: {
				first: {
					a: "There are new {$zone} buildings going up. Cranes on the skyline.",
					b: "Developers broke ground today. {$zone} is growing.",
					c: "New {$zone} building sites this week. The city is moving.",
				},
			},
			"no-land": {
				first: {
					a: "Developers keep coming to my office and leave with their plans under their arm.",
					b: "There are investors keen to build. They ask me where, and I don't know what to tell them.",
					c: "Builders walk the city looking for a plot. They come back empty-handed.",
					d: "Demand is there; the map just has no room for it.",
					e: "I've had builders in all day asking the same thing: where?",
					f: "Everyone wants to build here. I just can't show them where.",
				},
				lasting: {
					a: "Builders keep coming, and keep leaving without signing anything.",
					b: "Another month of plans with nowhere to go.",
					c: "The demand hasn't gone away. Neither has the shortage of land.",
				},
				advice:
					"There's demand and no lots. Zone a couple more blocks along the streets, or raise the density where buildings already stand so they grow upwards.",
			},
			"bad-sites": {
				first: {
					a: "Builders say some zoned lots are no good: too steep or awkwardly placed.",
					b: "There's zoned land nobody wants. They walk it and shake their heads.",
					c: "Developers tell me the ground on some lots doesn't suit what they want to build.",
				},
				lasting: {
					a: "Those awkward lots are still empty.",
					b: "Still zoned land nobody can build on.",
				},
				advice: "Grade the ground level, or zone flatter land; the terrain view shows the slope.",
			},
			"developers-short": {
				first: {
					a: "Developers have the plans but not the money. They're waiting for their funds.",
					b: "Builders tell me they'd start tomorrow if the money came through.",
					c: "Projects are stuck on financing. The will is there.",
				},
				lasting: {
					a: "Developers are still waiting for funds.",
					b: "Plans keep waiting for money.",
				},
				advice:
					"Developers pay from what they earn on leases; cheaper land and a growing city refill them. Patience helps too.",
			},
			newcomers: {
				first: {
					a: ".input {$people :number}\n.match $people\none {{A new neighbour arrived this week. You can see the moving van.}}\n* {{{$people} new neighbours arrived this week. You can see the moving vans.}}",
					b: "You can tell there are new people around: faces I didn't know.",
					c: ".input {$people :number}\n.match $people\none {{Someone chose this city this week. We must be doing something right.}}\n* {{{$people} people chose this city this week. We must be doing something right.}}",
				},
			},
			"no-homes": {
				first: {
					a: "People want to come, and there's nowhere for them to live.",
					b: "I get letters from families asking about a place to rent. Everything is taken.",
					c: "The agents say every home is let. There's a queue.",
					d: "Newcomers are looking, but there isn't a single empty home.",
					e: "People ask me if anything's free. Nothing is.",
				},
				lasting: {
					a: "Still no empty homes. People who'd come are going elsewhere.",
					b: "Another month with every home taken.",
				},
				advice:
					"Zone more homes, or raise the density on residential land; developers build them when there's demand.",
			},
			"no-jobs": {
				first: {
					a: "People would come, but there's no work for them.",
					b: "I get asked where the jobs are. I point at the map and there's nothing.",
					c: "Newcomers look around and find no work. They don't stay.",
				},
				lasting: {
					a: "Still no jobs for newcomers. The city isn't growing.",
					b: "Another month with nowhere to work.",
				},
				advice: "Zone shops, offices or industry; jobs bring newcomers, and newcomers need homes.",
			},
			"region-better": {
				first: {
					a: "People say life is cheaper, or better paid, elsewhere in the region.",
					b: "Families do the sums and the region comes out ahead.",
					c: "I've heard people say they'd do better in the next town over.",
				},
				lasting: {
					a: "The region still looks better to people than we do.",
					b: "People keep comparing, and we keep losing.",
				},
				advice:
					"Lower what living here costs: taxes, rents and bills. Jobs nearby and good services make the city worth more than the move.",
			},
			"priced-out": {
				first: {
					a: "Families who've lived here for years are telling me they can't keep up with the rent.",
					b: ".input {$people :number}\n.match $people\none {{Someone moved away this week: the rent had grown beyond what they earn.}}\n* {{{$people} people moved away this week: the rent had grown beyond what they earn.}}",
					c: "People are looking for something cheaper nearby, and there isn't anything.",
				},
				lasting: {
					a: "Rents keep outpacing what people earn, and neighbours keep leaving.",
					b: "Another month of families moving out because rent costs too much.",
				},
				advice:
					"Zone more homes, or raise the density on residential land: vacant homes bring rents back down.",
			},
			unemployment: {
				first: {
					a: "There are people without work who are running out of savings. Some are leaving.",
					b: ".input {$people :number}\n.match $people\none {{Someone left this week after their savings ran out.}}\n* {{{$people} people left this week after their savings ran out.}}",
					c: "People tell me they've been looking for work for a while and can't hold on much longer.",
				},
				lasting: {
					a: "Still people out of work and out of money. They leave because they have to.",
					b: "Another month with people who can't find work.",
				},
				advice: "Zone where jobs come: shops, offices or industry, near the homes.",
			},
			"buildings-worn": {
				first: {
					a: "Buildings are looking tired: peeling paint, leaks.",
					b: "Owners say the upkeep is falling behind.",
					c: "Walking around, you can see buildings need work.",
				},
				lasting: {
					a: "Buildings keep wearing down.",
					b: "Still more wear than upkeep.",
				},
				advice: "Fund maintenance fully; worn buildings cost more the longer they wait.",
			},
		},
	},
} as const;
