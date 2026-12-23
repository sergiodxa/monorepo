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
		showLine: "Show the line",
		declineLine: "No, thanks",
		badge:
			".input {$count :number}\n.match $count\none {{{$count} wants to talk}}\n* {{{$count} want to talk}}",
	},
	people: {
		treasury: {
			name: "Irene Valdés",
			area: "Treasury",
			voice: "Careful, counts every peso, dry humour.",
			quiet: {
				a: "Nothing on my desk that needs you. I'll keep counting.",
				b: "The books are quiet this month. Long may it last.",
				c: "Nothing to bring you from the treasury today.",
			},
		},
		utilities: {
			name: "Tomás Olmedo",
			area: "Utilities",
			voice: "An engineer who started on the crews; practical.",
			quiet: {
				a: "No complaints from the crews. The lines are holding.",
				b: "Nothing to report on power or water.",
				c: "Quiet on the network. I'll call you if that changes.",
			},
		},
		streets: {
			name: "Nora Quiroga",
			area: "Transport",
			voice: "Knows every corner and every pothole; talks like a neighbour.",
			quiet: {
				a: "Nothing from the streets that needs you right now.",
				b: "I walked the rounds; nothing to bring you.",
				c: "All calm on my side. I'll keep an eye on the corners.",
			},
		},
		services: {
			name: "Julián Ibarra",
			area: "Schools, health",
			voice: "A doctor turned administrator; warm and persistent.",
			quiet: {
				a: "Nothing pressing from the schools or the health buildings.",
				b: "No one has come to me with a problem this week. I'll take it.",
				c: "All quiet on my side. Go see to the others.",
			},
		},
		planning: {
			name: "Marta Lezcano",
			area: "Urban planning",
			voice: "An architect; patient, thinks in blocks and decades.",
			quiet: {
				a: "Nothing on the drawing board that needs you.",
				b: "No trouble with land or homes to bring you right now.",
				c: "All calm. The city can grow at its own pace for a while.",
			},
		},
		environment: {
			name: "Bruno Achával",
			area: "Environment",
			voice: "A naturalist who walks the riverbank; calm, notices what others miss.",
			quiet: {
				a: "Nothing to report from my walks.",
				b: "All calm on my side. I'll keep watching.",
				c: "Nothing that needs you today.",
			},
		},
		politics: {
			name: "Esteban Moralejo",
			area: "Politics",
			voice: "A seasoned operator who reads the chamber and the street.",
			quiet: {
				a: "Nothing stirring in the chamber that needs you.",
				b: "Quiet corridors. I don't trust it, but there it is.",
				c: "Nothing to bring you from politics right now.",
			},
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
			"running-cost": {
				first: {
					a: "{$building} opened, and it costs about {$cost} a month to run, staff included. Last month we had {$surplus} left over.",
					b: "The upkeep on the card is the small part. With its staff, {$building} costs {$cost} a month, more than our {$surplus} surplus.",
					c: "I've added {$building} to the monthly bills: {$cost}, wages included. That's more than the {$surplus} we had to spare.",
				},
				advice:
					"Most of what a public building costs is its staff. Taxpayers keep asking how the next one will be paid for when this one already takes more than we have left each month: more of them, a tax a little higher, or waiting until the town grows.",
			},
			"oil-up": {
				first: {
					a: "Oil is up {$change} on the world market. Fuel and gas will cost us more over the coming months.",
					b: "The barrel jumped {$change}. Every generator, truck and car in the city will feel it soon.",
					c: "Bad news from abroad: oil rose {$change}. Our fuel bills follow within a quarter.",
				},
				advice:
					"Every jump in oil lands on our books. The firms that sell power on a fixed contract price, and the neighbours with solar panels, don't seem to notice it.",
			},
			"oil-down": {
				first: {
					a: "Oil fell {$change} on the world market. Fuel and gas will be cheaper for a while.",
					b: "The barrel dropped {$change}. A little relief for every fuel bill in the city.",
					c: "Good news from abroad: oil is down {$change}. Our fuel costs will ease over the coming months.",
				},
				advice:
					"Cheap oil comes and goes. The old hands at the treasury remember the last time a city built its power on it.",
			},
			"families-fuel": {
				first: {
					a: "Families paid {$amount} for fuel last month, {$change} more than three months ago.",
					b: "Filling the tank costs families {$change} more than a season ago. That's money that won't reach the shops.",
					c: "Household fuel bills are up {$change}. People notice that at the pump before anywhere else.",
				},
				advice:
					"Families who live near their work hardly feel it. The ones who cross the city every day ask why there are no jobs or shops closer to home, and some are already looking at electric cars.",
			},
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
					"The money is running out: either more comes in or less goes out. A tax a little higher, or less spent on {$reason}, would close it. A loan buys air, but it won't get us out of the hole.",
			},
			surplus: {
				first: {
					a: "We closed the month in the black. Let's not celebrate too loudly, but it's a relief.",
					b: "More came in than went out this month. I'll sleep well tonight.",
					c: "A month with money left over. Let's keep it that way.",
					d: "The month closed with money to spare. Don't spend it all at once.",
					e: "We came out ahead this month. A little margin is the best thing a treasury can have.",
				},
			},
			"renovation-pays": {
				first: {
					a: "I ran the numbers on renovating a {$building}: it pays for itself. Worth thinking about.",
					b: "The engineers say a {$building} could be renovated. The work takes a while, but the savings stay.",
					c: ".input {$days :number}\n.match $days\none {{A {$building} renovation would take {$days} day and cost less than it saves. Rare to say that.}}\n* {{A {$building} renovation would take {$days} days and cost less than it saves. Rare to say that.}}",
				},
				advice:
					"The caretakers at the {$building} say a renovation would pay for itself, and we have money in the till. The inspector shows what it costs and what it saves.",
			},
			emergency: {
				first: {
					a: "We're in a fiscal emergency: the reserves won't hold the running budget for long.",
					b: "The reserves are thin and the budget still runs a deficit. Let's call it what it is: an emergency.",
					c: "The chamber knows how we stand. Even the other side would vote for a tax rather than see us go broke.",
					d: "Every month in deficit eats into what little we have left.",
				},
				lasting: {
					a: "We're still in an emergency. Every month that passes, the margin gets thinner.",
					b: "Another month in emergency. The reserves haven't recovered.",
				},
				severe: {
					a: "There's less than a month of spending left in the till.",
					b: "If next month goes like this one, we won't be able to pay.",
				},
				advice:
					"The chamber knows the books are broken, and for now it passes taxes even with people angry. A tax raised or spending cut now fixes them; a loan only buys time.",
			},
			"outside-tax": {
				first: {
					a: "{$government} changed {$tax}. It isn't our decision, but our residents may feel it.",
					b: "News from outside: {$government} moved its rate on {$tax}.",
					c: "{$government} touched {$tax}. I'll watch what it does to households' pockets.",
				},
				advice:
					"Families are counting what the new rate takes from them; Laws shows it under the decisions of other governments. Some ask whether the city could ease a tax of its own to soften it.",
			},
		},
		utilities: {
			"sewage-below-outfall": {
				first: {
					a: ".input {$homes :number}\n.input {$neighbourhood :string}\n.match $homes $neighbourhood\none || {{A home sits lower than the outfall, and its sewage comes back up the drain.}}\none * {{A home in {$neighbourhood} sits lower than the outfall, and its sewage comes back up the drain.}}\n* || {{{$homes} homes sit lower than the outfall: the sewer can't carry their sewage uphill, so it comes back up.}}\n* * {{{$homes} homes in {$neighbourhood} sit lower than the outfall: the sewer can't carry their sewage uphill, so it comes back up.}}",
					b: ".input {$people :number}\n.match $people\none {{Sewage doesn't run uphill. One person has it backing up into the street.}}\n* {{Sewage doesn't run uphill. {$people} people have it backing up into their streets.}}",
					c: "The crews found the low end of the sewer full: it lies below the outfall, and nothing pushes it up.",
				},
				lasting: {
					a: "The low streets still have sewage coming back up the drains.",
					b: ".input {$homes :number}\n.match $homes\none {{Still one home with its sewage backing up.}}\n* {{Still {$homes} homes with their sewage backing up.}}",
				},
				severe: {
					a: ".input {$homes :number}\n.input {$neighbourhood :string}\n.match $homes $neighbourhood\none || {{The low ground has sewage standing in the street.}}\none * {{The low ground in {$neighbourhood} has sewage standing in the street.}}\n* || {{{$homes} homes have sewage standing in their streets: the whole low end drains the wrong way.}}\n* * {{{$homes} homes in {$neighbourhood} have sewage standing in their streets: the whole low end drains the wrong way.}}",
					b: ".input {$people :number}\n.match $people\none {{The low sewer is full to the street.}}\n* {{{$people} people live with the low sewer full to the street.}}",
				},
				advice:
					"The families on the low streets ask for a lift station to pump their sewer up to the outfall; the sewer offers show where one fits and what it costs.",
			},
			"groundwater-falling": {
				first: {
					a: ".input {$fall :number}\n.input {$years :number}\n.match $fall $years\none 0 {{The wells have drawn the water down a metre below where it rests.}}\none one {{The wells have drawn the water down a metre below where it rests; at this pace they start giving less in a year.}}\none * {{The wells have drawn the water down a metre below where it rests; at this pace they start giving less in {$years} years.}}\n* 0 {{The wells have drawn the water down {$fall} m below where it rests.}}\n* one {{The wells have drawn the water down {$fall} m below where it rests; at this pace they start giving less in a year.}}\n* * {{The wells have drawn the water down {$fall} m below where it rests; at this pace they start giving less in {$years} years.}}",
					b: "We pump more than the ground puts back, and the water under the city keeps sinking.",
					c: ".input {$fall :number}\n.match $fall\none {{The drillers measured the water a metre deeper than it stood.}}\n* {{The drillers measured the water {$fall} m deeper than it stood.}}",
				},
				lasting: {
					a: ".input {$fall :number}\n.match $fall\none {{The water under the city is still a metre down, and still sinking.}}\n* {{The water under the city is {$fall} m down, and still sinking.}}",
					b: "The pumps still take out more than the ground gives back.",
				},
				severe: {
					a: ".input {$fall :number}\n.input {$years :number}\n.match $fall $years\none 0 {{The water is a metre down and the wells are already giving less.}}\none one {{The water is a metre down; within a year at this pace the wells start giving less.}}\none * {{The water is a metre down; in {$years} years at this pace the wells start giving less.}}\n* 0 {{The water is {$fall} m down and the wells are already giving less.}}\n* one {{The water is {$fall} m down; within a year at this pace the wells start giving less.}}\n* * {{The water is {$fall} m down; in {$years} years at this pace the wells start giving less.}}",
					b: "The pumps work harder every month for the same water, and soon they won't reach it.",
				},
				advice:
					"The engineers ask to spread the new wells away from the old, and to plan the next source before the wells run short: the province's aqueduct, or the estuary if the town reaches the coast.",
			},
			"treatment-full": {
				first: {
					a: ".input {$volume :number}\n.match $volume\none {{The treatment works are full: a cubic metre a day goes out to the water raw.}}\n* {{The treatment works are full: {$volume} m³ a day go out to the water raw.}}",
					b: "The works can't take all the sewage that reaches them, and the rest goes out untreated.",
					c: "The sewers bring the works more than they were built for; the extra goes to the water as it came.",
				},
				lasting: {
					a: "The works are still full, and the extra sewage still goes out raw.",
					b: ".input {$volume :number}\n.match $volume\none {{Still a cubic metre a day leaving untreated.}}\n* {{Still {$volume} m³ a day leaving untreated.}}",
				},
				severe: {
					a: "More than half the sewage goes out raw: the works can't keep up with the city.",
					b: ".input {$volume :number}\n.match $volume\none {{The works treat less than half of what reaches them.}}\n* {{{$volume} m³ a day go out raw, more than the works treat.}}",
				},
				advice:
					"A larger works, or a second one on the network, takes the sewage that goes out raw now; lagoons are cheap where there is land, a plant where there isn't.",
			},
			"fuel-exposed": {
				first: {
					a: "Fuel and gas took {$share} of what the city spent last month: {$amount}.",
					b: "Our plants run on fuel priced abroad. Last month that was {$amount}, {$share} of the spending.",
					c: "If oil jumps tomorrow, {$share} of our spending jumps with it.",
				},
				lasting: {
					a: "Still {$share} of the spending going on fuel and gas.",
					b: "The fuel bill keeps its large share of our spending: {$amount} last month.",
				},
				advice:
					"The cities that buy their power on a fixed grid contract, or from solar, pay the same whatever oil does. Ours rises and falls with every barrel.",
			},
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
					"The crews say the plants are running flat out and still don't cover the demand; they ask for another plant, or solar where there's room. If there's plenty of generation, it's a full line, and the network view shows which.",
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
					"The crews say the sources don't reach: more river pumps only share the same river, while a well or an estuary intake would bring new water. If supply is fine, it's a full main, and the network view shows which.",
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
					"The pump crews worry about the next dry month. Towns with a well field or an estuary intake beside their river pumps kept their taps running last time.",
			},
			"water-inland": {
				first: {
					a: "The river can't keep up, and we have no shore of our own. The estuary is {$distance} km to the {$direction}.",
					b: "We're a city with no coast. The nearest estuary water is {$distance} km {$direction} of here.",
					c: "There's a whole estuary {$distance} km to the {$direction}, and not a metre of shore is ours.",
				},
				lasting: {
					a: "Still short of water, and the estuary is still {$distance} km to the {$direction}.",
					b: "The river still isn't enough, and the nearest shore is still {$distance} km to the {$direction}.",
				},
				advice:
					"People ask why we don't buy coastal land from the province for an estuary plant; its trunk main could cross the province's land by right of way. Others point to bulk water from the province, brought by an aqueduct to a reception station at the edge of the map.",
			},
			"water-apart": {
				first: {
					a: "The new pump isn't connected to the city. It's pumping water nobody can use.",
					b: "We built a water source out where no main reaches it. The city doesn't get a drop of it.",
					c: "The crew says the new pump works fine. Nothing carries its water to town, though.",
				},
				lasting: {
					a: "That pump still isn't joined to the city's mains. All that water goes nowhere.",
					b: "Still paying to run a water source that feeds nobody.",
				},
				advice:
					"The crews ask for a main from the city's network to reach it, or for the next source to stand beside our own streets.",
			},
			"power-apart": {
				first: {
					a: "The new plant isn't connected to the city. Its power has nowhere to go.",
					b: "We built a generator no line reaches. The city doesn't see a watt of it.",
					c: "The new plant is ready to run, but no line takes its power anywhere.",
				},
				lasting: {
					a: "That plant still isn't joined to the city's grid.",
					b: "Still running a plant that powers nobody.",
				},
				advice:
					"The crews ask for a line from the city's grid to reach it, or for the next plant to stand beside our own streets.",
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
					"The pump crews would sleep better with water that doesn't wait for rain before the dry season: a well where the ground allows it, or an intake on the estuary.",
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
					"The linesmen ask for that stretch to be relayed in a bigger design; the network view shows which one. If it's already the biggest, they want a second line from another side.",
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
					"The crews ask for that main to be relayed in a bigger design; the network view shows which one. If it's already the biggest, they want a second main from another side.",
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
					"The linesmen say no bigger line exists. They ask for a second one to the buildings beyond it, from another side of the network.",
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
					"The crews say no bigger main exists. They ask for a second one to the buildings beyond it, from another side of the network.",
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
					"Developers tell us they'll start the moment the network has room for their load: another plant, or solar, and they're ready.",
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
					"Developers plan on what a dry month delivers, and they say the river alone won't carry more than a small city. A well or an estuary intake would get them building.",
			},
			"plant-down": {
				first: {
					a: "A {$building} broke down. The crew is on it, but it'll cost us.",
					b: "We lost a {$building} today. It's being repaired.",
					c: "Bad news: a {$building} stopped. Good news: we already know what's wrong.",
				},
				advice:
					"The crews say repairs come out of the maintenance budget, and a funded budget means fewer breakdowns. They'd also like a spare plant for the next one.",
			},
			"cut-off": {
				first: {
					a: ".input {$people :number}\n.match $people\none {{A breakdown left someone without service until it's repaired.}}\n* {{A breakdown left {$people} people without service until it's repaired.}}",
					b: "A plant broke down and the crews are on it. Meanwhile, part of the city is without service.",
					c: "The phones haven't stopped since the breakdown. People want to know when service is back.",
				},
				advice:
					"Families who went dark ask why one plant carries the whole network. The crews would like a second one, or a link to the region, and a maintenance budget that keeps plants from breaking.",
			},
			"diesel-loss": {
				first: {
					a: "The diesel generators cost more in fuel than the tariff brings in. Every kWh they make loses us money.",
					b: "This month's fuel bill for the generators is in. Diesel isn't cheap.",
					c: "The generators keep the lights on, but they burn money with every litre.",
				},
				lasting: {
					a: "Another month of fuel for the generators. It adds up.",
					b: "We're still selling diesel power for less than it costs us.",
				},
				advice:
					"Diesel was meant for emergencies, and the bills say so. A small grid contract carries up to 10 MW at 0.14 a kWh and runs before the generators; a solar farm carries the day with no fuel at all.",
			},
			"diesel-large": {
				first: {
					a: "The generators are carrying a whole city now. Last month a grid contract would have saved us {$saving}.",
					b: "Last month's diesel bill was {$saving} more than buying the same power from the grid.",
					c: "We're running more than ten megawatts on diesel. That's {$saving} a month we don't need to spend.",
				},
				lasting: {
					a: "Another month on diesel, another {$saving} we could have kept.",
					b: "The generators still carry the city, and the grid would still cost {$saving} less.",
				},
				advice:
					"The generators cost far more than buying power. From 30,000 residents a medium grid contract brings 100 MW at 0.12 a kWh; before that, a gas turbine does the job wherever there's gas. Both run before the generators, and a transmission line helps if the streets along their edge fill up.",
			},
		},
		streets: {
			"bus-suggested": {
				first: {
					a: ".input {$from :string}\n.input {$to :string}\n.match $from $to\n|| || {{Some neighbours lose {$minutes} minutes a trip in the car at rush hour. They're asking for a bus.}}\n|| * {{Some neighbours lose {$minutes} minutes a trip in the car getting to {$to}. They're asking for a bus.}}\n* || {{People in {$from} lose {$minutes} minutes a trip in the car. They're asking for a bus.}}\n* * {{People in {$from} lose {$minutes} minutes a trip in the car getting to {$to}. They're asking for a bus.}}",
					b: ".input {$drivers :number}\n.match $drivers\none {{A driver tells me one person a day would leave the car for a bus there.}}\n* {{A driver tells me {$drivers} people a day would leave the car for a bus there.}}",
					c: "The cars crawl along a route no line covers at rush hour. The neighbours ask for a bus.",
				},
				lasting: {
					a: "The neighbours are still asking for that bus.",
					b: "Still no line there; the people who drive it keep losing {$minutes} minutes a trip.",
				},
				advice:
					"The neighbours have drawn the route in their heads already; it's ready to look at on the map, or to turn down.",
			},
			"bus-none": {
				first: {
					a: ".input {$reason :string}\n.match $reason\nno-depot {{Without a depot there's nowhere for the buses to leave from.}}\nall-served {{The neighbourhoods that asked for a bus already have their line.}}\n* {{Nobody travels far enough today to fill a line.}}",
					b: ".input {$reason :string}\n.match $reason\nno-depot {{The drivers ask where the buses would sleep: the city has no depot yet.}}\nall-served {{I asked at the stops: the trips people make already have a line.}}\n* {{I asked at the stops: no trip today has riders enough for a line.}}",
					c: ".input {$reason :string}\n.match $reason\nno-depot {{A line needs a depot to start from first.}}\nall-served {{Every corridor with riders already has its bus.}}\n* {{No neighbourhood is asking for a bus yet.}}",
				},
				advice:
					".input {$reason :string}\n.match $reason\nno-depot {{The drivers ask for a depot near where the lines would run.}}\n* {{As the city grows and the trips get longer, the neighbours will start asking.}}",
			},
			"bus-crowded": {
				first: {
					a: ".input {$riders :number}\n.match $riders\none {{At the stops on Line {$line}, buses go by full and someone is left behind every day.}}\n* {{At the stops on Line {$line}, buses go by full and {$riders} people a day are left behind.}}",
					b: "Line {$line}'s drivers skip some stops now: nobody else fits.",
					c: "People ride Line {$line} hanging off the step.",
				},
				lasting: {
					a: "Line {$line} is still leaving people at the stops.",
					b: "Those who can't get on Line {$line} go back to the car or walk.",
				},
				advice:
					".input {$buses :number}\n.match $buses\none {{Line {$line}'s riders ask for one more bus.}}\n* {{Line {$line}'s riders ask for {$buses} more buses.}}",
			},
			"bus-empty": {
				first: {
					a: ".input {$riders :number}\n.match $riders\none {{Line {$line} runs almost empty; the drivers say they carry one rider a day.}}\n* {{Line {$line} runs almost empty; the drivers say they carry {$riders} riders a day.}}",
					b: "On Line {$line} the drivers know every rider by name.",
					c: "Line {$line} goes by with its seats empty.",
				},
				advice:
					".input {$buses :number}\n.match $buses\none {{The depot says Line {$line} would run as well with one bus fewer, or along a route where more people live.}}\n* {{The depot says Line {$line} would run as well with {$buses} buses fewer, or along a route where more people live.}}",
			},
			"bus-late": {
				first: {
					a: "At rush hour Line {$line} takes {$minutes} minutes longer to go round.",
					b: "Line {$line}'s riders say the bus gets stuck in the cars' traffic.",
					c: "Line {$line} turns up when it pleases: at the peak it's caught in traffic.",
				},
				lasting: {
					a: "Line {$line} still runs late at rush hour.",
					b: "Line {$line}'s riders have stopped trusting the timetable.",
				},
				advice:
					"The drivers ask for a route that avoids the jammed streets; the line's preview shows where it slows.",
			},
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
					"Developers ask how they're meant to reach those lots: they want a street joined to the rest, all the way to the highway.",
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
					"Neighbours say they saw it coming: worn streets break. The crews ask for the maintenance budget, and the condition view shows which streets are worst.",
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
					"The crews say that with the full budget they resurface a potholed street to new; with part of it they only patch, and a street left to break is rebuilt at full cost. At half the budget or less it ends up costing us more.",
			},
			"truck-wear": {
				first: {
					a: "{$passes} waste trucks a day go down {$street}. It was built for {$built}; that's why it's breaking up.",
					b: "{$street} is on the way to the dump. The trucks are tearing it up.",
					c: "The neighbours on {$street} hear the waste trucks before dawn, and now they see the holes they leave.",
				},
				lasting: {
					a: "The trucks keep breaking up {$street}: {$passes} a day on pavement built for {$built}.",
					b: "We patch {$street} and the trucks open it again within weeks.",
				},
				advice:
					"Widening {$street} to an avenue or an arterial gives it pavement for heavy trucks. Another depot or site would also send fewer of them down it.",
			},
			jammed: {
				first: {
					a: "{$street} backs up every morning: {$cars} cars an hour on a road that carries {$capacity}.",
					b: "Drivers lose {$minutes} min on {$street} alone at rush hour. It's the worst stretch in town.",
					c: "Everybody heading to work seems to end up on {$street}. It can't take them all.",
				},
				lasting: {
					a: "{$street} still queues every morning: {$cars} cars an hour for room for {$capacity}.",
					b: "Same story on {$street}: {$minutes} min lost there each rush hour.",
				},
				advice:
					"Widening {$street} lets it carry more. A parallel road shares the load, a bus line takes cars off it, and jobs zoned nearer the homes shorten the trips that fill it.",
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
					"The crews ask for the full budget: with it a worn street is resurfaced to new, while a broken one has to be rebuilt at full cost.",
			},
		},
		services: {
			"university-offered": {
				first: {
					a: "A university wants to open here: economics and law, computing and medicine, 2,000 seats. Families who can pay have been asking for one.",
					b: "The firm behind a private university came to see me. They'd build it on a site we give them, at no cost to the city.",
					c: "Parents of this year's graduates ask why their children have to study in the region. A private university is offering to come.",
				},
				advice:
					"Families ask for a site where it can stand; the offer stays open six months, and a no keeps the firm away for three years.",
			},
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
					"The families who left say there was no school place near home, or no teacher for it. The services view shows where pupils have no seat or no school within reach.",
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
					"The families who left say the clinic was too far or had nobody to see them. The services view shows where care doesn't reach.",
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
					"The families who left talk about the school and the clinic: too far, or without staff. The services view shows where they don't reach.",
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
					"Parents ask for a school nearer home, or for school buses (in Policies) to carry the children farther. The services view shows who is out of reach.",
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
				advice:
					"Parents say even the bus doesn't get there: they ask for a school nearer home, or for the buses to ride longer in Policies.",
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
					"Families looking at the city ask first about school places near home, and choose elsewhere when there aren't any.",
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
					"People looking at the city ask whether there's a clinic near home, and choose elsewhere when there isn't.",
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
					"Families looking at the city ask about the school and the clinic near home, and choose elsewhere when they're missing.",
			},
			"word-spreading": {
				first: {
					a: "People in the region are starting to hear that families here go without what they need.",
					b: "Word is getting around that there's no school seat or doctor for everyone here.",
					c: "Families still come for now, but what they hear about us is turning.",
				},
				lasting: {
					a: "The word keeps spreading. Each month fewer families will come.",
					b: "What the region hears about us gets worse every week.",
				},
				advice:
					"Families in the region are starting to talk about the missing school or health post. Good news travels back faster than bad, if it comes before the word does.",
			},
			"first-bed": {
				first: {
					a: "For the first time, residents had to travel to another town for a hospital bed.",
					b: "This month we sent patients to another town's hospital for a bed. It's the first time.",
					c: "We've reached the point where the city needs hospital beds of its own.",
				},
				advice:
					"The doctors say a ward needs an emergency department beside it; with both on one campus, residents would get their bed here.",
			},
			"care-unmet": {
				first: {
					a: "Care we couldn't give this month: {$kind}.",
					b: "The health buildings couldn't keep up with {$kind}.",
					c: "I'm getting complaints about waits. Where we fall short is {$kind}.",
					d: "The waiting rooms are full, and some leave without being seen. Where we fall short is {$kind}.",
					e: "Residents needed more {$kind} than we could give.",
				},
				lasting: {
					a: "We're still short on {$kind}.",
					b: "Another month where we couldn't cover {$kind}.",
				},
				advice:
					"Patients still wait for {$kind}. The doctors ask for more of the module that gives it, or staff for the ones we have.",
			},
			"care-referred": {
				first: {
					a: "Residents are getting {$kind} in other towns of the province.",
					b: "The province is covering our {$kind}. It's care, but far from home.",
					c: "Families tell me they have to travel for {$kind}.",
				},
				lasting: {
					a: "We're still sending people elsewhere for {$kind}.",
					b: "Another month of {$kind} given in other towns.",
				},
				advice: "Patients sent to another town for {$kind} ask why it can't be done here.",
			},
			"care-blocked": {
				first: {
					a: "Capacity for {$kind} is standing idle: the module it depends on isn't on the same campus.",
					b: "We have the room for {$kind}, but it can't work on its own.",
					c: "A module for {$kind} was built without what it needs beside it.",
				},
				lasting: {
					a: "The capacity for {$kind} is still idle.",
					b: "Another month with that module idle.",
				},
				advice:
					"The doctors say a theatre needs a ward and diagnostics on the same campus, a ward needs an emergency department, and intensive care needs a ward. Until what's missing stands beside it, it waits.",
			},
			"river-drinkers": {
				first: {
					a: ".input {$people :number}\n.input {$neighbourhood :string}\n.match $people $neighbourhood\none || {{The clinic sees a family that drinks from the river: no pipe reaches their home.}}\none * {{In {$neighbourhood} a family drinks from the river: no pipe reaches their home.}}\n* || {{About {$people} people drink from the river: no pipe reaches their homes, and the clinic sees them more often.}}\n* * {{About {$people} people in {$neighbourhood} drink from the river: no pipe reaches their homes, and the clinic sees them more often.}}",
					b: "The clinics by the river see more stomach bugs and skin rashes. The families there say they have no tap.",
					c: ".input {$people :number}\n.match $people\none {{A mother told the nurses she boils river water for her children; there's nothing else to drink.}}\n* {{{$people} people beside the river drink what it carries. The nurses say you can tell.}}",
				},
				lasting: {
					a: "The families by the river are still drinking from it, and still coming to the clinic.",
					b: ".input {$people :number}\n.match $people\none {{Still one family drinking from the river.}}\n* {{Still {$people} people drinking from the river, and the clinic's queue shows it.}}",
				},
				severe: {
					a: ".input {$people :number}\n.input {$neighbourhood :string}\n.match $people $neighbourhood\none || {{The river beside them is foul, and a family still drinks it.}}\none * {{The river by {$neighbourhood} is foul, and a family still drinks it.}}\n* || {{{$people} people drink from a river that has turned foul. The clinics there can't keep up with the diarrhoea.}}\n* * {{{$people} people in {$neighbourhood} drink from a river that has turned foul. The clinics there can't keep up with the diarrhoea.}}",
					b: "Whole streets by the river drink what it carries, and children are falling ill with it.",
				},
				advice:
					"The families by the river ask for piped water to their homes; the clinics ask for a cleaner river too.",
			},
			"schools-full": {
				first: {
					a: ".input {$pupils :number}\n.match $pupils\none {{A pupil has a school within reach, but every one of them is full.}}\n* {{{$pupils} pupils have a school within reach, but every one of them is full.}}",
					b: "The schools are full. Head teachers are having to turn families away.",
					c: "There are more pupils than seats in the schools nearby.",
				},
				lasting: {
					a: "The schools are still full.",
					b: ".input {$pupils :number}\n.match $pupils\none {{There's still a pupil without a seat.}}\n* {{There are still {$pupils} pupils without a seat.}}",
				},
				advice:
					"Parents where the schools are full ask for another school or a bigger one. What counts is seats with teachers.",
			},
			"teachers-from-region": {
				first: {
					a: ".input {$people :number}\n.match $people\none {{A teacher commutes in from the region: not enough residents are qualified to teach.}}\n* {{{$people} teachers commute in from the region: not enough residents are qualified to teach.}}",
					b: "The schools are hiring teachers from out of town.",
					c: "We don't have enough qualified residents to staff the schools, so we bring teachers from the region.",
				},
				lasting: {
					a: "We're still bringing teachers from the region.",
					b: "The schools still lean on teachers from out of town.",
				},
				advice:
					"The headteachers would rather hire our own. A higher institute trains teachers from our secondary graduates, and from 5,000 residents the province runs it.",
			},
			"clinicians-from-region": {
				first: {
					a: ".input {$people :number}\n.match $people\none {{A health worker commutes in from the region: not enough residents are qualified.}}\n* {{{$people} health workers commute in from the region: not enough residents are qualified.}}",
					b: "The health buildings are hiring staff from out of town.",
					c: "We don't have enough qualified residents for the health posts, so we bring staff from the region.",
				},
				lasting: {
					a: "We're still bringing health staff from the region.",
					b: "The health buildings still lean on staff from out of town.",
				},
				advice:
					"The clinics would rather hire our own. A higher institute trains nurses from the biology track, and from 5,000 residents the province runs it; with a university and a hospital ward, a faculty of medicine trains physicians.",
			},
			"exams-better": {
				first: {
					a: "This year's exams went better than last year's: a larger share of pupils passed.",
					b: "Good news from the schools: the pass rate went up.",
					c: "A larger share of pupils moved up a grade this year than last.",
				},
			},
			"graduates-idle": {
				first: {
					a: ".input {$people :number}\n.match $people\none {{One of our graduates works a job that doesn't ask for what they studied. The school did its part; the jobs haven't caught up.}}\n* {{{$people} of our graduates work jobs that don't ask for what they studied. The schools did their part; the jobs haven't caught up.}}",
					b: "We're training technicians and programmers, and some of them end up stacking shelves.",
					c: ".input {$people :number}\n.match $people\none {{A graduate here earns the basic wage because no post uses what they learned.}}\n* {{{$people} graduates here earn the basic wage because no post uses what they learned.}}",
				},
				lasting: {
					a: ".input {$people :number}\n.match $people\none {{Still a graduate in a job below what they studied. A diploma pays off only where there's work that needs it.}}\n* {{Still {$people} graduates in jobs below what they studied. A diploma pays off only where there's work that needs it.}}",
					b: "Another month of graduates earning what anyone would. That's a good school going to waste.",
				},
				advice:
					"Graduates ask where the jobs that use what they learned are: offices, factories and technical work near them would let their wages follow.",
			},
			"university-struggling": {
				first: {
					a: ".input {$count :number}\n.match $count\none {{The private university filled under 40% of its first-year seats. One more year like this and it announces it closes.}}\n* {{{$count} private universities filled under 40% of their first-year seats. One more year like this and they announce they close.}}",
					b: "Few families enrolled at the private university this year. Its owners are counting.",
					c: "The private university's first year has more empty desks than students.",
				},
				lasting: {
					a: "The private university is still waiting on its next intake. Another short one and it closes.",
					b: "Everyone at the private university is watching next year's enrolment.",
				},
				advice:
					"Its students come from families of the lower middle class up who can pay the fees. The owners say a city with more of those families, and jobs that ask for a degree, would fill its seats.",
			},
			"university-closing": {
				first: {
					a: ".input {$count :number}\n.match $count\none {{The private university has announced it closes in a year. Too few students enrolled two years running.}}\n* {{{$count} private universities have announced they close in a year. Too few students enrolled two years running.}}",
					b: "The private university is taking no new students. In a year its doors close.",
					c: "Families with children at the private university are asking me where they'll study next year.",
				},
				lasting: {
					a: "The private university's closing day is getting closer.",
					b: "Still no reprieve for the private university. Its students will need seats somewhere.",
				},
				advice:
					"When it closes, its students move to public seats with room and the rest leave to study elsewhere. Families ask whether the national university has room, or whether a second one could open.",
			},
			"specialists-untrained": {
				first: {
					a: ".input {$people :number}\n.match $people\none {{Surgery and intensive care need one more specialist, and no hospital here trains them.}}\n* {{Surgery and intensive care need {$people} more specialists, and no hospital here trains them.}}",
					b: "Our physicians can't specialise without a hospital ward to train on.",
					c: ".input {$people :number}\n.match $people\none {{We're a specialist short in the theatres and intensive care.}}\n* {{We're {$people} specialists short in the theatres and intensive care.}}",
				},
				lasting: {
					a: ".input {$people :number}\n.match $people\none {{Still a specialist short, and still nowhere to train one.}}\n* {{Still {$people} specialists short, and still nowhere to train them.}}",
					b: "The theatres keep waiting for specialists we have no way to train.",
				},
				advice:
					"The young physicians say they'd train here if there were a hospital ward: four years of residency, with the region's specialists supervising the first.",
			},
			"specialists-training": {
				first: {
					a: ".input {$people :number}\n.match $people\none {{We're one specialist short. The residents on the wards finish within four years.}}\n* {{We're {$people} specialists short. The residents on the wards finish within four years.}}",
					b: ".input {$residents :number}\n.match $residents\none {{One physician is training on our wards to fill the gap in surgery and intensive care.}}\n* {{{$residents} physicians are training on our wards to fill the gap in surgery and intensive care.}}",
					c: "The theatres are short of specialists, but the next ones are already training here.",
				},
				lasting: {
					a: ".input {$people :number}\n.match $people\none {{Still a specialist short while the residents train.}}\n* {{Still {$people} specialists short while the residents train.}}",
					b: "A specialist takes four years to train, and ours are on the way.",
				},
				advice:
					"The residents say more wards would train more of them. Each new specialist also lets the wards take more, so the gap closes faster as it shrinks.",
			},
			"students-leave": {
				first: {
					a: ".input {$people :number}\n.match $people\none {{One of this year's secondary graduates left to study: there's no university seat within an hour.}}\n* {{{$people} of this year's secondary graduates left to study: there's no university seat within an hour.}}",
					b: ".input {$people :number}\n.match $people\none {{A family saw a child off to study in another city this year.}}\n* {{{$people} families saw a child off to study in another city this year.}}",
					c: "Every March some of our graduates pack for a university city. There's none within an hour of here.",
				},
				lasting: {
					a: ".input {$people :number}\n.match $people\none {{Still one student away for want of a university nearby.}}\n* {{Still {$people} students away for want of a university nearby.}}",
					b: "Our best students keep leaving to study. Some come back; many don't.",
				},
				advice:
					"Families ask why their children have to leave to study, when a national university would keep them here and draw students from the region. Those who go come back only when jobs that ask for their degree stand open.",
			},
			"graduates-drained": {
				first: {
					a: ".input {$people :number}\n.match $people\none {{A university graduate left this year: no job here asks for their degree.}}\n* {{{$people} university graduates left this year: no job here asks for their degree.}}",
					b: "We train engineers and lawyers, and then another city hires them.",
					c: "Our graduates leave with the degree they earned here. The jobs that need them are elsewhere.",
				},
				lasting: {
					a: ".input {$people :number}\n.match $people\none {{Another graduate gone for want of work that uses their degree.}}\n* {{Another {$people} graduates gone for want of work that uses their degree.}}",
					b: "The university keeps graduating people we can't employ.",
				},
				advice:
					"The graduates say they went where the posts were: office towers ask nearly a third of their staff for a degree, and power plants, waterworks and factories hire engineers. Near the university, those posts would keep them.",
			},
			"exams-worse": {
				first: {
					a: "This year's exams went worse than last year's: a smaller share of pupils passed.",
					b: "The pass rate dropped this year.",
					c: "In proportion, fewer pupils moved up a grade than last year.",
				},
				advice:
					"Parents say the classes without a teacher are the ones falling behind; every school fully staffed teaches best.",
			},
		},
		planning: {
			building: {
				first: {
					a: "There are new {$zone} buildings going up. Cranes on the skyline.",
					b: "Developers broke ground today. {$zone} is growing.",
					c: "New {$zone} building sites this week. The city is moving.",
					d: "The {$zone} lots are filling up. There's work on the sites.",
					e: "I signed off new {$zone} plans this week. It's good to see them built.",
				},
			},
			"leaving-waste": {
				first: {
					a: ".input {$people :number}\n.match $people\none {{A family packed up this week: they say they're tired of the rubbish piling up in the street.}}\n* {{{$people} people left this week, tired of the rubbish piling up in the street.}}",
					b: "Neighbours say they're moving somewhere the truck comes: {$dirty} of residents live among rubbish nobody collects.",
					c: "The estate agents tell me the first question now is whether the truck comes to the street.",
				},
				lasting: {
					a: ".input {$people :number}\n.match $people\none {{Another family left over the rubbish this week.}}\n* {{Another {$people} people left over the rubbish this week.}}",
					b: "Families keep leaving the dirtiest districts; those who stay say they're thinking about it.",
				},
				advice:
					"Those who stay ask for the trucks to come back; families come back once the streets are clean.",
			},
			litter: {
				first: {
					a: "Neighbours on {$street} say the litter there gets worse each week.",
					b: "{$street} is the dirtiest street in town these days: wrappers, cans, the lot.",
					c: "Wrappers and cans pile up along {$street} faster than the crews take them away.",
				},
				lasting: {
					a: "{$street} is still the most littered street in town.",
					b: "The shopkeepers on {$street} say the sweeping there falls behind month after month.",
				},
				severe: {
					a: "{$street} is buried in litter, the neighbours say.",
					b: "The shopkeepers on {$street} sweep their own doorways now; the crews can't keep up with the rest.",
				},
				advice:
					".input {$cause :string}\n.match $cause\nunder-swept {{The crews ask for more sweeping where people walk; a clean-streets campaign would, in years, make them need less.}}\nno-bins {{The crews ask for more bins: people drop what they have nowhere to throw.}}\nhabit {{The crews say more sweeping helps today, but only a campaign taught in the schools changes the habit, and that takes years.}}\n* {{The neighbours ask for more sweeping on that street, or bins along it: the crowds there drop more than the crews clear.}}",
			},
			"waste-uncollected": {
				first: {
					a: ".input {$districts :number}\n.match $districts\none {{In one district the bags have sat at the corners for {$days} days. The neighbours want to know when the truck is coming.}}\n* {{In {$districts} districts the bags are piling up at the corners; the worst has {$days} days of rubbish waiting.}}",
					b: "Neighbours send me photos of the bags at their corner. Nobody has come for them.",
					c: "The dogs got into the rubbish again last night, the neighbours say. It's been days since the truck came.",
				},
				lasting: {
					a: ".input {$districts :number}\n.match $districts\none {{The rubbish keeps piling up in one district.}}\n* {{The rubbish keeps piling up in {$districts} districts.}}",
					b: "Still bags at the corners. The clinics there see more children with stomach bugs.",
				},
				severe: {
					a: "After {$days} days with no truck, some neighbours are burning their rubbish in the street.",
					b: "The smell reaches the next block, the neighbours say. Some have taken to burning the bags.",
				},
				advice:
					"The neighbours ask for trucks that come round, and for somewhere to take what they collect. The province collected it before; it would come back by agreement.",
			},
			"site-filling": {
				first: {
					a: "The people at the {$building} say that at this pace it's full in {$years} years.",
					b: "The {$building} is filling up. The operators ask where the rubbish goes once there's no room.",
					c: "The trucks to the {$building} are tipping on the last of its room.",
				},
				lasting: {
					a: "The {$building} is still filling: {$years} years of room left at today's rate.",
					b: "The {$building}'s operators keep asking what comes after it.",
				},
				severe: {
					a: "The {$building} is full. The trucks have nowhere left to tip.",
					b: "There's no room left at the {$building}, and the trucks are coming back loaded.",
				},
				advice:
					"The operators ask for a new site before this one closes, far enough from homes that the neighbours won't mind it, and near enough that the trucks don't spend the day on the road.",
			},
			"waiting-for-sewer": {
				first: {
					a: ".input {$lots :number}\n.match $lots\none {{A developer has plans for a denser building on one lot, and won't start without a sewer in the street.}}\n* {{Developers have plans for denser buildings on {$lots} lots, and won't start without a sewer in the street.}}",
					b: "Builders bring me plans for apartment blocks and take them back: the street has no sewer to carry the waste.",
					c: "The cesspits can't take a block of flats, the builders say. They want a sewer first.",
				},
				lasting: {
					a: ".input {$lots :number}\n.match $lots\none {{One lot is still waiting for a sewer before anything denser goes up.}}\n* {{{$lots} lots are still waiting for a sewer before anything denser goes up.}}",
					b: "Another month of apartment plans in a drawer, waiting on a sewer. Meanwhile they put up houses.",
				},
				advice:
					"Developers ask for sewers under the streets where they want to build denser. If the city has no outfall yet, they ask for that first.",
			},
			"water-near": {
				first: {
					a: "Developers plan on what a dry month delivers, and we're close to that line. New buildings will stop soon.",
					b: "Most of the water developers count on is already spoken for. A few more blocks and they stop drawing plans.",
					c: "I'm watching the water figure more than the zoning map now: we're near what a dry month gives.",
				},
				lasting: {
					a: "We're still near the water developers plan on. When it runs out, building stops with it.",
					b: "Another month close to the edge on water. The plans keep coming, but not for long.",
				},
				advice:
					"Developers say they'll stop when the water runs out, and more river pumps only share the same river. A well or an estuary intake would keep them building.",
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
					"Developers have buyers and no lots. They ask for a couple more blocks zoned along the streets, or more density where buildings already stand.",
			},
			"no-room": {
				first: {
					a: "We're almost out of room inside the city limits. Only {$share} of our land is still free.",
					b: "Every block inside the limits is spoken for, or nearly. {$share} is all that's left.",
					c: "There's hardly a free lot left within the city: {$share} of our land.",
				},
				lasting: {
					a: "Still only {$share} of our land free. Growth will have to go somewhere.",
					b: "The limits haven't moved, and the free land keeps shrinking.",
				},
				severe: {
					a: "There's no free land left inside the limits. The city can't grow without more.",
					b: "Not a free lot left in the city. Every new home now needs land we don't have.",
				},
				advice:
					"Developers say there's nowhere left inside the limits. They ask whether the city could buy land from the province next door, or let buildings rise taller on the lots we have.",
			},
			"shopping-away": {
				first: {
					a: "Families drive to the region to do their shopping. {$share} of what they spend, {$amount} this month, leaves the city.",
					b: "On Saturdays plenty of families head out to shop elsewhere. We're short of shops.",
					c: "{$amount} of our residents' spending went to shops in the region this month, and the turnover tax went with it.",
				},
				lasting: {
					a: "Still {$share} of household spending leaving for the region's shops.",
					b: "Another month of shopping trips out of town. That's money our businesses never see.",
				},
				severe: {
					a: "Most of what families spend goes to the region now: {$share}. Our shops can't serve them.",
					b: "We're a town people sleep in and shop elsewhere: {$amount} left this month.",
				},
				advice:
					"Neighbours say they have to leave the city to shop. Shopkeepers would open near the homes if there were commercial land, and the spending, the jobs and the turnover tax would stay.",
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
				advice:
					"Builders say the ground is too steep there; they ask for it graded level, or for flatter land zoned. The terrain view shows the slope.",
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
					"Developers say they're waiting on their own money, which comes from what leases earn; cheaper land and a growing city refill it, in time.",
			},
			newcomers: {
				first: {
					a: ".input {$people :number}\n.match $people\none {{A new neighbour arrived this week. You can see the moving van.}}\n* {{{$people} new neighbours arrived this week. You can see the moving vans.}}",
					b: "You can tell there are new people around: faces I didn't know.",
					c: ".input {$people :number}\n.match $people\none {{Someone chose this city this week. We must be doing something right.}}\n* {{{$people} people chose this city this week. We must be doing something right.}}",
					d: ".input {$people :number}\n.match $people\none {{A new household moved in this week. The block has one more light on at night.}}\n* {{{$people} new residents moved in this week. The blocks have more lights on at night.}}",
					e: "Estate agents tell me they've handed over keys this week.",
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
					"Families looking for a home find none. Builders say they'd build if more land were zoned for homes, or the density raised.",
			},
			"no-jobs": {
				first: {
					a: "People would come, but there's no work for them.",
					b: "I get asked where the jobs are. I point at the map and there's nothing.",
					c: "Newcomers look around and find no work. They don't stay.",
					d: "The city has homes waiting, but no work to go with them.",
					e: "People ask me about homes, and then about work. On the second, I have nothing to offer.",
				},
				lasting: {
					a: "Still no jobs for newcomers. The city isn't growing.",
					b: "Another month with nowhere to work.",
				},
				advice:
					"Newcomers look around and find no work. Shopkeepers and firms ask for land zoned for shops, offices or industry.",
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
					"Families weighing the move say life costs less elsewhere: taxes, rents and bills. Jobs nearby and good services are what make them stay.",
			},
			"priced-out": {
				first: {
					a: "Rents have grown faster than what some households earn, and they're moving away.",
					b: ".input {$people :number}\n.match $people\none {{Someone moved away this week: the rent had grown beyond what they earn.}}\n* {{{$people} people moved away this week: the rent had grown beyond what they earn.}}",
					c: "People came to tell me they're leaving: the rent no longer fits their pay.",
					d: "Some households looked for something cheaper nearby and found nothing they could pay.",
					e: "Moving vans are leaving, and not by choice: the rent has outgrown their pay.",
				},
				lasting: {
					a: "Rents keep outpacing what people earn, and households keep leaving.",
					b: "Households are still moving away because the rent outgrew their pay.",
				},
				advice:
					"Families priced out say there's nothing they can afford. Builders say that with more homes zoned, or more density, some would stand empty and rents would stop climbing.",
			},
			unemployment: {
				first: {
					a: "There are people without work who are running out of savings. Some are leaving.",
					b: ".input {$people :number}\n.match $people\none {{Someone left this week after their savings ran out.}}\n* {{{$people} people left this week after their savings ran out.}}",
					c: "People tell me they've been looking for work for a while and can't hold on much longer.",
					d: "There are more people looking for work than jobs to fill.",
					e: "Out of work and out of savings: some households are packing up.",
				},
				lasting: {
					a: "Still people out of work and out of money. They leave because they have to.",
					b: "Another month with people who can't find work.",
				},
				advice:
					"The unemployed ask for work near home: shops, offices or industry zoned close to where they live.",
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
				advice:
					"Owners say their buildings cost more to fix the longer the maintenance budget waits.",
			},
			"block-green": {
				first: {
					a: ".input {$neighbourhood :string}\n.match $neighbourhood\n|| {{There's a stretch of zoned land in the middle of a block that no lot reaches. The neighbours mow it themselves.}}\n* {{In {$neighbourhood} there's a stretch of zoned land in the middle of a block that no lot reaches. The neighbours mow it themselves.}}",
					b: ".input {$neighbourhood :string}\n.match $neighbourhood\n|| {{Developers ask about the land inside a block: it's zoned, but no street gets close enough to build on it.}}\n* {{Developers ask about the land inside the blocks of {$neighbourhood}: it's zoned, but no street gets close enough to build on it.}}",
					c: ".input {$neighbourhood :string}\n.match $neighbourhood\n|| {{The neighbours have turned a block's core into a pitch for the kids. Nobody can build there; no street reaches it.}}\n* {{The neighbours in {$neighbourhood} have turned a block's core into a pitch for the kids. Nobody can build there; no street reaches it.}}",
				},
				lasting: {
					a: ".input {$neighbourhood :string}\n.match $neighbourhood\n|| {{The middle of that block is still grass nobody can build on.}}\n* {{The middle of that block in {$neighbourhood} is still grass nobody can build on.}}",
					b: ".input {$neighbourhood :string}\n.match $neighbourhood\n|| {{The neighbours still mow the land no lot reaches.}}\n* {{The neighbours in {$neighbourhood} still mow the land no lot reaches.}}",
				},
				advice:
					"Developers ask for a short street through the middle of the block: it would open lots on both sides.",
			},
			"rents-falling": {
				first: {
					a: "Too many homes stand empty, and rents are coming down with it. Builders are holding off until they fill.",
					b: "Landlords are lowering rents to fill empty homes. Nobody's starting new ones while these sit vacant.",
					c: "We have more homes than families to live in them right now, and the rents show it.",
				},
				lasting: {
					a: "The homes are still empty and rents keep sliding. Builders are still waiting.",
					b: "Another month of empty homes. Cheaper rent hasn't brought the families yet.",
				},
				advice:
					"Landlords ask why families aren't coming: the region may pay better, or jobs, schools or care may be missing. If none of those, the city simply has more homes than it needs for now; they'll fill as it grows.",
			},
			"no-affordable-home": {
				first: {
					a: ".input {$people :number}\n.match $people\none {{A resident couldn't find a home they can afford within reach of work this month.}}\n* {{{$people} residents couldn't find a home they can afford within reach of work this month.}}",
					b: "There are working people who can't find a rent that fits their pay near their job.",
					c: "The homes near the jobs are priced beyond what some households earn.",
					d: "People are looking for something they can afford near work, and it isn't there.",
					e: "Some households are staying where they are for now, paying more than they can, because nothing near work fits their pay.",
				},
				lasting: {
					a: "Still households without an affordable home near work.",
					b: "Another month of people searching for a rent they can pay.",
				},
				advice:
					"Workers ask for homes near their jobs that they can afford: more homes zoned close to where they work, and denser ones.",
			},
		},
		environment: {
			"subsidy-drag": {
				first: {
					a: "The fuel subsidy keeps petrol cheap, and electric cars lose {$drag} of new-car sales to it.",
					b: "People buying a car look at the pump price. With the subsidy, fewer pick electric: {$drag} of sales.",
					c: "Cheap fuel today means more exhaust for years: the subsidy holds back {$drag} of new electric cars.",
				},
				lasting: {
					a: "The subsidy is still holding back electric cars: {$drag} of new-car sales.",
					b: "Every car sold under the subsidy burns fuel for a decade. {$drag} of sales went that way again.",
				},
				advice:
					"Families thank us for the cheaper pump, but the car dealers say nobody switches to electric while fuel is subsidised. Some ask for the subsidy to fade out, or for help to come another way.",
			},
			"flood-storm": {
				first: {
					a: ".input {$buildings :number}\n.match $buildings\none {{After the storm, water got into a building.}}\n* {{After the storm, water got into {$buildings} buildings.}}",
					b: "The storm water has gone down and left the mud. People are carrying out what they could save.",
					c: "The storm filled the low ground faster than it could drain.",
				},
				advice:
					"Families on low ground ask why we keep building where the water reaches; the flood-risk map shows how far. Where homes already stand, they ask for the ground to be raised.",
			},
			"flood-surge": {
				first: {
					a: ".input {$buildings :number}\n.match $buildings\none {{The sea came in and reached a building.}}\n* {{The sea came in and reached {$buildings} buildings.}}",
					b: "The surge is over. The low coast is cleaning up.",
					c: "The sea rose over the low coast and into the streets.",
				},
				advice:
					"Families on the low shore ask why we keep building where the estuary reaches; the flood-risk map shows how far. Where homes already stand, they ask for the ground to be raised.",
			},
			"flood-displaced": {
				first: {
					a: ".input {$people :number}\n.match $people\none {{A resident is staying with family or neighbours until their home dries out.}}\n* {{{$people} residents are staying with family or neighbours until their homes dry out.}}",
					b: "Some families can't go home yet after the water.",
					c: ".input {$people :number}\n.match $people\none {{One resident is out of their home after the flood.}}\n* {{{$people} residents are out of their homes after the flood.}}",
				},
				advice:
					"The families who lost their homes ask that nobody be housed where the water reaches again; the flood-risk map shows how far. Where homes already stand, raising the ground helps.",
			},
			"river-dirty": {
				first: {
					a: "The river smells below the outfall. The fish are gone from that stretch.",
					b: "Neighbours by the river say the water has turned grey and nobody fishes there any more.",
					c: "The river leaves the city dirtier than it came in.",
				},
				lasting: {
					a: "The river is still dirty below the outfall.",
					b: "Another month with the river grey and smelling.",
				},
				severe: {
					a: "The river is foul below the outfall. Nobody goes near the banks.",
					b: "Stretches of the river are dead: black water and the smell reaches the homes.",
				},
				advice:
					"The river cleans itself slowly once sewage stops reaching it raw: treatment works on the outfall are what turn it around. What settled on the bed takes years to go.",
			},
			"river-dirty-upstream": {
				first: {
					a: "The river already comes in dirty: the towns upstream send it their sewage.",
					b: "Where the river enters the city it's grey already. It isn't us; it's the towns upstream.",
					c: "I walked up to where the river comes in. It arrives smelling, before any outfall of ours.",
				},
				lasting: {
					a: "The river still comes in dirty from upstream.",
					b: "Another month with the towns upstream fouling the river before it reaches us.",
				},
				severe: {
					a: "The river comes in foul from upstream, before a single outfall of ours.",
					b: "The towns upstream send it so much sewage that it arrives black.",
				},
				advice:
					"The neighbours ask the city to put in a share of the province's works on the upstream towns' sewage: a river basin agreement. The province asks that our own sewage be treated first.",
			},
			"cleaning-fouled": {
				first: {
					a: ".input {$neighbourhood :string}\n.match $neighbourhood\n|| {{The neighbours ask why we clean the river if the outfall keeps pouring in raw.}}\n* {{The neighbours ask why we clean the river if the outfall in {$neighbourhood} keeps pouring in raw.}}",
					b: "We're cleaning a stretch the sewage will foul again: what comes out of the outfall settles right back on the bed.",
					c: "The crews clean, and the outfall upstream dirties it again behind them.",
				},
				lasting: {
					a: "The outfall still pours into the stretch we're cleaning.",
					b: "Another month cleaning the river below an outfall that hasn't stopped.",
				},
				severe: {
					a: ".input {$neighbourhood :string}\n.match $neighbourhood\n|| {{Below the outfall the river stays foul however much we clean it.}}\n* {{Below the outfall in {$neighbourhood} the river stays foul however much we clean it.}}",
					b: "What we lift out comes back within months: the outfall sends in more than any crew can take.",
				},
				advice:
					"The neighbours ask for what that outfall pours in to be treated first and the river cleaned after, so the bed stays clean.",
			},
			"cesspits-overflow": {
				first: {
					a: ".input {$people :number}\n.match $people\none {{One neighbour says the cesspit beside their home overflows.}}\n* {{About {$people} people live beside cesspits that overflow, the families say: the ground there can't take any more.}}",
					b: "Some neighbours have sewage in the yard. They say the cesspit can't take any more.",
					c: "The clinics near the wet blocks see more stomach bugs: the cesspits there overflow.",
				},
				lasting: {
					a: "The cesspits are still overflowing, and the families there keep getting sick.",
					b: "Another month of sewage in the yards where the blocks are densest or the ground is wet.",
				},
				severe: {
					a: "Whole blocks live with sewage at the door. The clinics there are full of stomach bugs.",
					b: ".input {$people :number}\n.match $people\none {{The overflowing cesspits are making people ill.}}\n* {{{$people} people live beside overflowing cesspits, and the clinics feel it.}}",
				},
				advice:
					"Families with overflowing cesspits ask for a sewer in their street; where there's none to join, they ask for an outfall first.",
			},
			air: {
				first: {
					a: "There's soot on the window sills. The air around the homes is heavy.",
					b: "People mention the air when they talk to me: some days you can taste it.",
					c: "The air where people live is dirtier than the region's around us.",
				},
				lasting: {
					a: "The air hasn't cleared.",
					b: "Still the same heavy air over the homes.",
				},
				advice:
					"Neighbours complain of the dust from the industry and the big roads near their homes, and ask for trees: they take some of it out of the air.",
			},
			"exposure-industry": {
				first: {
					a: "The clinics near the factories see more coughs and chest pain than the rest of the city.",
					b: "People living beside the factories and power plants are getting ill more often.",
					c: "The smoke from the factories and generators is showing up in the clinics.",
				},
				lasting: {
					a: "Still more patients from the homes next to the factories.",
					b: "The air beside the plants keeps sending people to the clinic.",
				},
				severe: {
					a: "Living next to the factories is making people seriously ill. Emergencies there are well above the rest of the city.",
					b: "The homes beside the plants fill the emergency rooms.",
				},
				advice:
					"Families beside the factories and diesel plants ask for some distance: shops or parks in between, or cleaner power instead of the generators. Trees catch some of the dust, not the fumes or the noise.",
			},
			"exposure-traffic": {
				first: {
					a: "People living on the busiest streets come to the clinic more often.",
					b: "The fumes and noise of the main roads are showing up in the clinics.",
					c: "Homes beside heavy traffic are getting ill more than the rest.",
				},
				lasting: {
					a: "The busy streets keep sending people to the clinics.",
					b: "Still more chest and heart cases along the main roads.",
				},
				severe: {
					a: "The traffic is making people seriously ill. The homes along the busiest roads fill the emergency rooms.",
					b: "Living on the main roads has become a health problem.",
				},
				advice:
					"Families on the main roads ask for the heavy traffic to go around them, by a bypass, or for shops and offices to face those roads instead of homes. Trees catch some of the dust, not the fumes or the noise.",
			},
			"exposure-other": {
				first: {
					a: "Something in the air near some homes is making people ill more often.",
					b: "The clinics see more chest cases from a few neighbourhoods.",
					c: "The air and noise near some homes are showing up in the clinics.",
				},
				lasting: {
					a: "Still more patients from the same neighbourhoods.",
					b: "The air in those streets keeps sending people to the clinic.",
				},
				severe: {
					a: "The air near some homes is making people seriously ill.",
					b: "Those neighbourhoods fill the emergency rooms.",
				},
				advice:
					"Families there ask about whatever stands beside their homes, and want one or the other moved apart. Parks and trees catch some of the dust.",
			},
			noise: {
				first: {
					a: "Where people live, it's loud.",
					b: "Neighbours complain they can't open the windows for the noise.",
					c: "On my morning walk I can barely hear the birds over the noise.",
				},
				lasting: {
					a: "It's still loud around the homes.",
					b: "The noise hasn't let up.",
				},
				advice:
					"Neighbours ask for some distance from the noise: parks or offices between the houses and the big roads or industry.",
			},
		},
		politics: {
			"opposition-raise": {
				first: {
					a: "The opposition says the books don't balance and wants to raise {$tax}. It goes to the vote next month.",
					b: "The corridors are talking about a bill to raise {$tax}. The vote is next month.",
					c: "The other side is pushing to raise {$tax}, with the deficit as their banner.",
				},
				advice:
					"The blocs give us a month. If the deficit closes before the vote, the bill falls on its own; if it passes, a veto stops it, but the street makes us pay for it.",
			},
			"opposition-cut": {
				first: {
					a: "The opposition can smell people's anger and proposes cutting {$tax}. It goes to the vote next month.",
					b: "They're tabling a cut to {$tax}. Looks good in the papers; we'll see who pays later.",
					c: "With approval this low, the other side wants to cut {$tax}.",
				},
				advice:
					"The blocs are counting on people's anger. Win them back before the vote and the bill falls on its own; if it passes and the city can't afford it, a veto stops it, at a cost on the street.",
			},
			"opposition-passed": {
				first: {
					a: "The chamber passed the opposition's bill on {$tax}. It takes effect soon unless you veto it.",
					b: "They got the votes on {$tax}. Now it's your move.",
					c: "The bill on {$tax} went through. The veto's in your hands, and so is its cost.",
				},
				advice:
					"A veto costs approval, and two thirds of the chamber can override it. The old hands say to use it only if the city truly can't live with the law.",
			},
			"veto-overridden": {
				first: {
					a: "The chamber overrode your veto. The law stands.",
					b: "Two thirds voted against the veto. That one's lost.",
					c: "They had the numbers: the veto fell.",
				},
				advice:
					"The chamber showed it has two thirds. The old hands say to count the votes before the next veto.",
			},
			"bill-passed": {
				first: {
					a: "The chamber passed our bill.",
					b: "We had the votes. It's law.",
					c: "Passed. Now we have to make it work.",
				},
			},
			"bill-failed": {
				first: {
					a: "The chamber voted down our bill.",
					b: "We didn't have the votes.",
					c: "Our bill failed. The blocs weren't with us.",
				},
				advice:
					"The blocs vote with a popular government; with more approval, the bill could go back next session as it is.",
			},
			"approval-low": {
				first: {
					a: "People are angry. Approval is low enough that the opposition smells blood.",
					b: "The street isn't with us right now.",
					c: "In the chamber they're counting how unpopular we are, and the count favours them.",
				},
				lasting: {
					a: "Approval is still low.",
					b: "Another month with the street against us.",
				},
				advice:
					"Approval follows what people live with. They say plainly what weighs on them most, and fixing that first is what they'd notice.",
			},
			"agreement-offer": {
				first: {
					a: "Another government proposed an agreement and is waiting for our answer.",
					b: "There's an agreement on the table. They want an answer.",
					c: "We've been offered an agreement. Read the terms before you sign.",
				},
				advice:
					"The other government waits for an answer. Who pays and for how long is in the offer.",
			},
			"demand-building": {
				first: {
					a: "The opposition is demanding a building for the people going without: {$building}. It goes to the vote next month.",
					b: "Their bill already names the building and the lot: {$building}, near where people live.",
					c: "Three months of people going unserved, and the other side noticed. They want {$building} built.",
				},
				advice:
					"If the city builds one before the vote, wherever it serves best, the bill falls on its own. If it passes, the money is set aside and we still have three months to build one our way.",
			},
			"demand-set-aside": {
				first: {
					a: "The chamber passed the opposition's demand: {$building}. Once the veto window closes, its cost is set aside.",
					b: "They carried it: {$building}. Either we build one in three months, or it goes up where they chose.",
					c: "The demand is law: {$building}. The money will sit aside until it's built.",
				},
				advice:
					"If we build one where it serves best within three months, the money comes back; otherwise it goes up at their site. A veto before the money is set aside stops it, at a cost on the street.",
			},
			"opposition-policy": {
				first: {
					a: "The opposition has a bill on {$policy}. They say people are unhappy with what it does to them. The vote is next month.",
					b: "The other side picked {$policy} as their fight. They have a bill on it for next month.",
					c: "People are grumbling, and the opposition heard: their bill changes {$policy}.",
				},
				advice:
					"People ask for it to be put right before the vote: if they feel better, or {$policy} changes first, the bill falls on its own. If it passes, a veto stops it, at a cost on the street.",
			},
			"opposition-policy-passed": {
				first: {
					a: "The chamber passed the opposition's bill on {$policy}. It takes effect soon unless you veto it.",
					b: "They carried {$policy}. Now it's your move.",
					c: "The bill on {$policy} went through. The veto's in your hands, and so is its cost.",
				},
				advice: "A veto before it takes effect stops it, at a cost on the street.",
			},
			"demand-maintenance": {
				first: {
					a: "The opposition wants a law to fund maintenance in full. They say we've let the city wear down. The vote is next month.",
					b: "Half a year of short maintenance budgets, and now there's a bill about it.",
					c: "The other side is campaigning on the city's upkeep. Their bill funds all of it.",
				},
				advice:
					"If the maintenance budget goes up before the vote, the bill falls on its own. If it passes, maintenance stays fully funded for a year.",
			},
			"maintenance-fixed": {
				first: {
					a: "The chamber passed full maintenance. Once it's in force, it stays for a year.",
					b: "Maintenance is out of our hands for a year: changing it now takes a vote.",
					c: "They carried the maintenance law. The streets will thank them; the till less so.",
				},
				advice:
					"The year's budget has to fit it. If the city truly can't pay, a veto before it takes effect stops it, at a cost on the street.",
			},
		},
	},
} as const;
