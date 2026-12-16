/**
 * The words a generated password is made of: common English nouns and adjectives of four to
 * eight letters, easy to read, spell and remember. There are exactly 1,024, so each one
 * picked adds 10 bits of randomness, and the list was written for this package.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Every word, lowercase and in alphabetical order. */
export const WORDS: readonly string[] = `
acorn actor adapt adobe agent alarm album alert alley almond alpine amber amount anchor angle
animal ankle antler anvil apple apron arcade arch arena armor arrow artist aspen atlas atom
attic aunt author autumn avenue award axis azure baby bacon badge bagel baker balcony ballet
balloon bamboo banana banjo banner barber bark barley barn barrel basil basin basket beach
beacon beam bean bear beaver beech beetle bell belt bench berry bicycle birch bird biscuit
blanket blaze blend blossom blue board boat bonus book boot border bottle boulder bounce bowl
bracket branch brass bread breeze brick bridge bright brisk bronze brook broom brother brown
brush bubble bucket buckle budget buffet bugle builder bumper bundle burger butter button
cabbage cabin cable cactus cake camel camera camp canal candle candy canoe canvas canyon
captain caramel caravan card cargo carpet carrot cart carve castle catalog cave cedar ceiling
celery cellar cello cement center cereal chain chair chalk channel chapter charm chart cheese
cherry chess chest chicken chief chilly chimney choir cider cinema circle circus citrus city
clam clay clean clerk clever cliff climb clinic clock cloth cloud clover coach coast coat
cobalt cocoa coconut coffee coil coin collar color comet comfort comic compass copper copy
coral cork corn corner cosmic cotton couch cougar council count cousin cover coyote cradle
craft crane crater crayon cream creek crest cricket crisp crop crown crumb crystal cube cuckoo
cupcake curtain curve cushion custard cycle cymbal daisy dance dawn decade decimal deck deer
delta denim dental depot desert design desk dessert detail dial diamond diary diesel dinner
diploma direct dish disk diver dock doctor dolphin donkey door dough dove dozen draft dragon
drama drawer dream dress drift drill drum duck duet dune dusk dust duty eager eagle early
earth east easy echo eclipse edge editor eight elastic elbow elder elegant ember emerald
empire enamel energy engine epic equal errand escape estate evening event exact exit expert
explore eyebrow fabric factory falcon family famous fancy farmer fashion feast feather fence
fern ferry fiber fiction field fifteen film filter finch finger fire fish flag flame flannel
flash fleet flight flint float flock floor flour flower fluffy flute foam focus folder forest
fork formal fort fossil frame freckle freezer fresh friend fringe frog frost fruit fudge
funnel funny future galaxy gallery gallon game garage garden garlic garnet gate gazelle gentle
geyser giant gift ginger giraffe glacier glass glider globe glove glow goat gold golf goose
gourmet grain grand granite grape graph grass gravel gravy green grid grill grocery grove
guest guide guitar gull gymnast habit hammer hammock hamster handle harbor harmony harp
harvest hatch hawk hazel header heart heat hedge helmet herb heron hickory highway hiking hill
hinge hobby hockey holiday hollow honest honey hood hook horizon horn horse hotel hour house
humble humor hundred husky iceberg icicle igloo image impact inch index indigo inlet insect
inside iris iron island item ivory jacket jaguar jasmine jazz jelly jewel jigsaw jogger joke
journal journey judge juggle juice jumbo jump jungle junior juniper jury kayak kernel kettle
kind king kiosk kitchen kite kitten kiwi knee knight knot koala label lace ladder ladle lagoon
lake lamp landing lantern lapel laptop large laser lasso latch laundry lava lawn leader leaf
ledger legend lemon lens leopard lesson letter level library lilac lily lime linen lion liquid
listen little lizard llama lobby lobster local locker lodge logic lotus lucky lumber lunar
lunch lyric machine magnet magpie mailbox major mallet mammoth manager mango manor mantle
maple marble margin marina market marsh mascot meadow medal medium melody melon memory menu
metal meteor metro middle milk mill mineral minute mirror mitten mixer mobile model modern
moment monkey month moon moose mosaic moss motor mouse movie muffin mural museum music mustard
mystery napkin narrow nature navy nebula nectar needle nephew nest nickel nine noble noodle
north novel number nutmeg oasis oatmeal object ocean octagon octopus office olive omelet onion
onyx opal open opera orange orbit orchard orchid organ orient origami ostrich otter outdoor
oval oven oxygen oyster paddle page paint palace palm pancake panda panel panther papaya paper
parade parcel parent park parrot parsley party pasta pastel pastry patch path patio pattern
peach peacock peanut pear pearl pebble pecan pedal pelican pencil penguin pepper perfume petal
phone photo piano pickle picnic picture pigeon pillow pilot pine pink pioneer pixel pizza
planet plank plant plate plaza plum pocket poem poet polar polish pollen pond pony poplar
poppy porch portal potato pottery powder prince prism prize puffin pulley puppet purple puzzle
quail quarry quartz queen quick quiet quill quilt quiver quota rabbit racket radar radio
radish raft rail rain raisin ramp ranch ranger rapid raven recipe record reef region relay
remote rescue resort ribbon rice ridge river road robin robot rocket roller roof root rope
rose round route royal rubber ruby rudder rumble runner runway rustic saddle safari sailor
salad salmon salon salsa salt sandal satin sauce scarf scenic school scout screen script
scroll season second secret seed senior seven shadow shark sheep shelf shell shield ship shirt
shore shovel shrimp silent silk silver simple singer siren sister sketch skirt slate sled
sleeve slice slogan slope smart smile smooth snack snail snow soap soccer sock sofa soft solar
solid sonnet soup south spark spice spider spiral sponge spoon spring sprout spruce square
squash squid stable stage stamp star statue steam steel stem stereo stone stool storm story
stove straw stream street string studio sturdy subway sugar suit summer summit sunset supper
surf swan swift swim symbol syrup table tablet taco tailor talent tango tape target tavern
taxi teacup team teapot temple tennis tent thread ticket tide tiger timber tiny toast toffee
tomato topaz torch toucan towel tower town trail train travel tree trophy tropic truck trunk
tulip tuna tundra tunnel turkey turnip turtle tuxedo twelve twig twin uncle union upper urban
vacuum valley vapor vase vault velvet vendor verse vessel vine violet violin vivid volume
voyage wafer waffle wagon waiter wallet walnut walrus warm water wave weaver wedge whale wheat
wheel white widget willow wind window winter wisdom wizard wolf wonder wood wool world wreath
yacht yard yarn yellow yodel yogurt young zebra zenith zero zigzag zinc zipper
`
	.trim()
	.split(/\s+/);
