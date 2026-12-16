/**
 * The words a generated password is made of: common English nouns and adjectives of four to
 * six letters, easy to read, spell and remember. There are exactly 1,024, so each one
 * picked adds 10 bits of randomness, and the list was written for this package.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Every word, lowercase and in alphabetical order. */
export const WORDS: readonly string[] = `
abbey acorn actor adapt adobe agent agile alarm album alert alley almond alpine amaze amber
amount anchor angle animal ankle anthem antler anvil apple apron arcade arch arena armor arrow
artist aspen asset atlas atom attend attic aunt author autumn avenue awake award axis azure
baby bacon badge bagel baker bakery ballet bamboo banana banjo banner barber barge bark barley
barn barrel basil basin basket batch bazaar beach beacon beam bean bear beaver beech beetle
bell belt bench bento berry bingo birch bird birdie blaze blend blink bloom blue blush board
boast boat bobcat bonnet bonus book boot border bottle bottom bounce bounty bowl branch brass
bread breath breeze brick bridge bright brisk broad bronze brook broom brown brunch brush
bubble bucket buckle budget buffet bugle bumper bundle bunny burger butler butter button cabin
cable cactus cake camel camera camp canal canary candle candy canoe canvas canyon cape card
cargo carpet carrot cart carve cashew castle casual cave cedar celery cellar cello cement
center cereal chain chair chalk charm chart cheer cheese chef cherry chess chest chief chilly
chime choir chorus chrome cider cinema circle circus citrus city civic clam clap clay clean
clerk clever cliff climb clinic clock cloth cloud clover clue coach coast coat cobalt cocoa
coffee coil coin collar collie colony color column combo comet comic copper copy coral cork
corn corner cosmic cotton couch cougar count cousin cover coyote cozy crab cradle craft crane
crate crater crayon cream creek crest crisp crop crown crumb cube cuckoo curl curry curve
cycle cymbal daisy dance dawn decade deck decor deer delta denim dental depot desert design
desk detail dial diary diesel dinghy dingo dinner direct dish disk ditch diver dock doctor
dome domino donkey door dough dove dozen draft dragon drama drawer dream dress drift drill
drive drum duck duet dune dusk dust duty eager eagle early earth easel east easy echo edge
editor eight elbow elder ember emblem empire enamel energy engine entry epic equal equip
errand escape estate event exact exit expert fabric fair falcon family famous fancy farmer
favor feast fence fern ferry fiber fiddle field fifty figure film filter finch finger finish
fire fish flag flame flash fleet flight flint float flock floor floral flour flower fluffy
flute foam focus folder forest fork formal fort forty fossil frame fresh friend fringe frog
frond frost fruit fudge fuel funnel funny future gadget galaxy gallon game garage garden
garlic garnet gate gazebo gecko gentle geyser giant gift ginger glass glider globe glove glow
gnome goat gold golf goose gopher grace grain grand grape graph grass gravel gravy green grid
grill grin groove grove guest guide guitar gull habit halo hammer handle happy harbor harp
hatch hawk hazel header heart heat heavy hedge helium helmet herb heron hiking hill hinge
hobby hockey hollow honest honey honor hood hook hopper horn horse hotel hour house human
humble humor husky icicle igloo image impact inch index indigo inlet insect inside invite iris
iron island item ivory jacket jaguar jazz jelly jester jewel jigsaw jogger joke jolly judge
juggle juice juicy jumbo jump jungle junior jury karate kayak keeper kernel kettle kind king
kiosk kite kitten kiwi knee knight knot koala label lace ladder ladle lagoon lake lamp lapel
laptop large laser lasso latch latte lava lawn leader leaf ledger legend lemon lens lesson
letter level lilac lily lime linen lion liquid listen little lively lizard llama lobby local
locker locket lodge logic lotus loyal lucky lumber lunar lunch lush lyric magic magnet magpie
major mallet mango manor mantle maple marble margin marina market maroon marsh mascot matrix
meadow medal medium melody melon memory menu metal meteor meter metro middle mild milk mill
minute mirror mitten mixer mobile mocha model modern moment monkey month moon moose mosaic
moss motion motor mouse movie muffin mulch mural museum music nacho napkin narrow nature navy
nebula nectar needle nephew nest nickel nine noble noodle north novel number nutmeg oasis
object ocean office olive omelet onion onyx opal open opera orange orbit orchid organ orient
otter oval oven oxygen oyster paddle page paint palace palm panda panel papaya paper parade
parcel parent park parrot party pasta pastel pastry patch path patio peach peanut pear pearl
pebble pecan pedal pencil pepper petal phone photo piano pickle picnic pigeon pillow pilot
pine pink pixel pizza planet plank plant plate plaza plum pocket poem poet polar polish pollen
pond pony poplar poppy porch portal potato powder prince prism prize puffin pulley puppet
purple puzzle quail quarry quartz queen quick quiet quill quilt quiver quota rabbit racket
radar radio radish raft rail rain raisin ramp ranch ranger rapid raven recipe record reef
region relay remote rescue resort ribbon rice ridge river road robin robot rocket roller roof
root rope rose round route royal rubber ruby rudder rumble runner runway rustic saddle safari
sailor salad salmon salon salsa salt sandal satin sauce scarf scenic school scout screen
script scroll season second secret seed senior seven shadow shark sheep shelf shell shield
ship shirt shore shovel shrimp silent silk silver simple singer siren sister sketch skirt
slate sled sleeve slice slogan slope smart smile smooth snack snail snow soap soccer sock sofa
soft solar solid sonnet soup south spark spice spider spiral sponge spoon spring sprout spruce
square squash squid stable stage stamp star statue steam steel stem stereo stone stool storm
story stove straw stream street string studio sturdy subway sugar suit summer summit sunset
supper surf swan swift swim symbol syrup table tablet taco tailor talent tango tape target
tavern taxi teacup team teapot temple tennis tent thread ticket tide tiger timber tiny toast
toffee tomato topaz torch toucan towel tower town trail train travel tree trophy tropic truck
trunk tulip tuna tundra tunnel turkey turnip turtle tuxedo twelve twig twin uncle union upper
urban vacuum valley vapor vase vault velvet vendor verse vessel vine violet violin vivid
volume voyage wafer waffle wagon waiter wallet walnut walrus warm water wave weaver wedge
whale wheat wheel white widget willow wind window winter wisdom wizard wolf wonder wood wool
world wreath yacht yard yarn yellow yodel yogurt young zebra zenith zero zigzag zinc zipper
`
	.trim()
	.split(/\s+/);
