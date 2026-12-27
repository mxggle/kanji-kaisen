// The gallery on the home page: the kanji whose oracle bone, bronze and seal
// forms are all in lib/core/ancient-forms.json, in the order they are shown
// (by theme, then best known first). Pure; read by the page, the tests and
// scripts/build-gallery-ink.mjs.
//
// The order is also each kanji's place in the ink files (public/gallery), so
// after adding, removing or moving a row run `pnpm data:gallery`.

/** Kanji, one-word meaning, and what its oldest form shows ("" when no source says). */
export type GalleryRow = readonly [char: string, meaning: string, origin: string];

// Origins are shortened from Wiktionary (CC BY-SA 4.0; the page and revision of
// each are in lib/core/etymology.wiktionary.json). Don't add one without a source there.
export const GALLERY: readonly GalleryRow[] = [
    ["山", "mountain", "Three mountain peaks. Oracle bones draw them as triangles."],
    ["川", "river", "Flowing water between banks."],
    ["日", "sun, day", "The sun. The dot or line in the centre keeps it apart from other round shapes."],
    ["月", "moon", "A crescent moon."],
    ["水", "water", "Flowing water."],
    ["火", "fire", "Flames. At the foot of a character it is written 灬."],
    ["木", "tree", "A tree: branches above, roots below."],
    ["雨", "rain", ""],
    ["田", "rice field", "A field divided into four."],
    ["後", "behind", "A foot (夊) held back by a thread (幺)."],
    ["米", "rice", "Grains of rice without their husks."],
    ["示", "show", "An altar."],
    ["土", "earth", "A mound of earth."],
    ["石", "stone", "A stone chime. The 口 was added later as decoration."],
    ["復", "return", ""],
    ["望", "hope", "An eye above a person standing on the ground, looking out."],
    ["谷", "valley", "A valley opening between two mountain walls."],
    ["風", "wind", "A phoenix, 鳳, borrowed for its sound to write “wind”."],
    ["未", "not yet", ""],
    ["林", "grove", "Two trees side by side."],
    ["角", "horn, corner", "A horn."],
    ["礼", "courtesy", ""],
    ["泳", "swim", ""],
    ["鬱", "gloom", ""],
    ["人", "person", "A standing person from the side, with one arm and one leg."],
    ["女", "woman", "A woman with folded arms kneeling or standing."],
    ["子", "child", "A baby with a large head and spread arms, its legs wrapped in a blanket."],
    ["口", "mouth", "An open mouth."],
    ["目", "eye", "An eye, now turned on its end."],
    ["員", "member", ""],
    ["学", "study", "Two hands (𦥑) and a building (六) in the earliest forms. Counting rods came next, then the child."],
    ["氏", "clan", ""],
    ["首", "neck, head", "The head of an animal with a long mouth."],
    ["取", "take", "A hand taking an ear, from an old hunting rite."],
    ["心", "heart", "A heart, now highly stylised."],
    ["先", "ahead", ""],
    ["反", "against", "The palm of a hand turning over."],
    ["任", "duty", "Carrying a load on a shoulder pole."],
    ["係", "connection", ""],
    ["身", "body", "A pregnant woman."],
    ["足", "foot", "A leg."],
    ["備", "provide", ""],
    ["念", "thought", "An upside-down mouth over a heart, in one recent reading."],
    ["商", "trade", "The formation is unclear."],
    ["右", "right", "At first simply 又, a right hand, borrowed for its sound."],
    ["休", "rest", "A man leaning against a tree, resting."],
    ["父", "father", "A hand holding a stone axe."],
    ["老", "old", "A long-haired old man leaning on a cane."],
    ["骨", "bone", "冎 is the original picture. 肉, flesh, was added later."],
    ["歯", "tooth", "A mouth full of teeth. 止 was added later for its sound."],
    ["臣", "retainer", "A man’s eye turned upright, looking down."],
    ["耳", "ear", "An ear."],
    ["妹", "younger sister", ""],
    ["才", "talent", ""],
    ["舌", "tongue", "A snake’s tongue rising from a mouth."],
    ["又", "again", ""],
    ["行", "go", ""],
    ["見", "see", "A kneeling person with one large eye for a head."],
    ["生", "life", ""],
    ["発", "depart", ""],
    ["入", "enter", "An arrowhead, pointing in."],
    ["力", "power", "Either an arm bent out from the body or a wooden plough."],
    ["用", "use", "同 with a handle added."],
    ["正", "correct", ""],
    ["教", "teach", "Teaching a child."],
    ["革", "leather", "A stretched animal hide: head at the top, legs and tail below."],
    ["工", "craft", "A bladed tool for working the ground."],
    ["止", "stop", "A footprint pointing up. It first meant “foot”."],
    ["食", "eat", "A bowl of rice. The bowl has since been worn down into 良."],
    ["黒", "black", "The oracle bone form is uncertain."],
    ["走", "run", "A running man. A foot was added later."],
    ["羽", "feather", "Wings or feathers."],
    ["致", "bring about", ""],
    ["遠", "far", ""],
    ["至", "arrive", "An arrow stuck in the ground."],
    ["麦", "wheat", "Wheat, 來, with a foot beneath it."],
    ["画", "picture", "A brush, 聿, in one recent reading."],
    ["宮", "palace", ""],
    ["門", "gate", "A gate."],
    ["室", "room", "It first meant a house or home."],
    ["戸", "door", "One half of a gate, 門."],
    ["宝", "treasure", ""],
    ["冊", "volume", ""],
    ["文", "writing", "A man with a painted or tattooed chest."],
    ["馬", "horse", "A horse facing left with its mane flying."],
    ["鳥", "bird", "A bird with a long tail."],
    ["牛", "cow", "A bull’s head, with two horns and two ears."],
    ["魚", "fish", "A fish."],
    ["犬", "dog", "A dog seen from the side."],
    ["貝", "shell", "A cowrie shell, once used as money."],
    ["羊", "sheep", "A ram’s head."],
    ["酉", "rooster sign", "A wine vessel with a pointed base."],
    ["方", "direction", "Possibly the first form of 旁, “side”."],
    ["車", "cart, car", "A carriage seen from above, with its large wheels."],
    ["王", "king", "A ritual axe, the sign of a king’s power."],
    ["玉", "jewel", "Once almost the same shape as 王. The dot was added to tell them apart."],
    ["矢", "arrow", "An arrow."],
    ["干", "dry", "A shield with feathers on top."],
    ["舟", "boat", "A boat."],
    ["刀", "sword", "A knife."],
    ["弓", "bow", "A bow."],
    ["皿", "dish", "An empty vessel."],
    ["斤", "axe", "An axe."],
    ["言", "say", "A mouth (口) with a mark above it."],
    ["比", "compare", "Built from two 匕, in one reading."],
    ["疑", "doubt", ""],
    ["竹", "bamboo", "Two bamboo stalks with their leaves."],
    ["香", "incense", "Millet (黍) over a mouth (口)."],
    ["衣", "clothes", "The outline of an upper garment."],
    ["豆", "bean", "A container. The bean only borrowed its sound."],
    ["糸", "thread", ""],
    ["巾", "cloth", "A hanging piece of cloth."],
    ["大", "big", "A standing person facing forward."],
    ["長", "long", "An old man with long hair."],
    ["高", "tall", "A tall building."],
    ["小", "small", ""],
    ["百", "hundred", ""],
    ["非", "not", "Two wings facing opposite ways."],
    ["白", "white", ""],
    ["赤", "red", "A person by a fire."],
    ["契", "pledge", ""],
    ["黄", "yellow", ""],
    ["甘", "sweet", "Something sweet held in an open mouth."],
    ["辛", "spicy", "Young shoots, in one reading of the oldest forms."],
    ["斗", "dipper", "A ladle for measuring grain."],
    ["一", "one", ""],
    ["十", "ten", "A single upright stroke on oracle bones."],
    ["二", "two", "Two parallel strokes."],
    ["自", "oneself", "A nose. It was later borrowed to mean “oneself”."],
    ["八", "eight", "Two lines bending apart: “to divide”."],
    ["午", "noon", "A pestle."],
    ["南", "south", "A tube-shaped vessel with a lid."],
    ["夕", "evening", "A crescent moon."],
    ["己", "self", "Silk cord for tying things together."],
    ["辰", "dragon sign", "A farming tool for clearing the fields."],
    ["乙", "second", "The origin is unclear."],
    ["丙", "third", ""],
];

/** Kanji per full-size ink file: the file of a kanji loads when it is opened on its own. */
export const INK_BATCH = 6;
/** Kanji per row of the GPU texture the files are copied into. */
export const INK_COLS = 12;
/** Side of one glyph cell in px: ancient forms, and today's (denser, so finer). */
export const ANCIENT_CELL = 208;
export const TODAY_CELL = 320;
/** The same for the wall, whose one small sheet of each kind holds every kanji. */
export const ANCIENT_TILE = 72;
export const TODAY_TILE = 96;
/** Served with a one-year cache (next.config.ts): change it whenever the files change. */
export const INK_VERSION = "v1";

// Only the modern layer varies by writing system. Never overwrite Japanese ink.
const directory = (kind: "ancient" | "today", script?: "simplified" | "traditional") =>
    `/gallery/${INK_VERSION}${script && kind === "today" ? "/" + script : ""}`;

export const wallFile = (kind: "ancient" | "today", script?: "simplified" | "traditional") =>
    `${directory(kind, script)}/wall-${kind}.webp`;
export const inkFile = (kind: "ancient" | "today", batch: number, script?: "simplified" | "traditional") =>
    `${directory(kind, script)}/${kind}-${String(batch).padStart(2, "0")}.webp`;
