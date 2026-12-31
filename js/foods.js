// Works out rough calories from what you type for a meal, on the device, with no lookup online.
// Each line: names (first is the one shown) ; kcal in one serving ; grams in one serving ; what a serving is.
// "*" marks a dish: in "chicken taco" the taco already includes the chicken, so chicken is not counted again.
const TABLE = `
egg|boiled egg|poached egg|scrambled egg;74;50;
fried egg;92;46;
egg white;17;33;
*omelette|omelet|masala omelette;190;120;
*scrambled eggs on toast|egg on toast;250;150;
bread|toast|white bread|brown bread|whole wheat bread;80;30;slice
sourdough;110;45;slice
garlic bread;150;45;slice
banana bread;200;60;slice
bagel;270;100;
croissant;270;65;
bun|dinner roll|pav|burger bun;130;50;
english muffin;135;57;
muffin|blueberry muffin;380;113;
butter;36;5;tsp
ghee;45;5;tsp
oil|olive oil|cooking oil;40;4.5;tsp
jam|jelly;50;20;tbsp
honey|maple syrup;62;21;tbsp
sugar;16;4;tsp
peanut butter|almond butter|nut butter;95;16;tbsp
nutella;100;19;tbsp
cream cheese;50;15;tbsp
mayo|mayonnaise;95;14;tbsp
ketchup|tomato sauce;17;17;tbsp
hummus;50;30;tbsp
guacamole;45;30;tbsp
oat|oatmeal|porridge|overnight oat;160;240;cup
cereal|cornflakes;150;40;bowl
granola;240;50;bowl
muesli;200;55;bowl
*pancake;90;40;
*waffle;220;75;
*french toast;150;65;slice
*avocado toast;250;120;slice
*peanut butter and jelly sandwich|pbj;380;110;
vada|medu vada;135;50;
dosa|plain dosa;170;90;
masala dosa;330;180;
uttapam;200;120;
upma;250;200;cup
poha;250;180;cup
pongal;300;200;cup
pesarattu;150;90;
*paratha|plain paratha;210;70;
*aloo paratha;290;120;
*paneer paratha|gobi paratha;310;130;
puri|poori;100;25;
naan;260;90;
butter naan|garlic naan;310;95;
kulcha;250;90;
sambar;130;240;cup
rasam;50;240;cup
chutney|coconut chutney;45;30;tbsp
pickle|achar;20;15;tbsp
rice|white rice|steamed rice|boiled rice;205;160;cup
brown rice;215;195;cup
*fried rice|egg fried rice|veg fried rice|chicken fried rice;330;200;cup
*jeera rice|palak rice|methi rice|carrot rice|onion rice|mushroom rice|beetroot rice|pudina rice|lemon rice|tamarind rice|pulihora|tomato rice|coconut rice;270;180;cup
*curd rice;230;220;cup
*pulao|pulav|pilaf;270;190;cup
*biryani|chicken biryani|mutton biryani;400;230;cup
*veg biryani|vegetable biryani;320;220;cup
*khichdi;220;220;cup
*rice bowl|poke bowl|burrito bowl|buddha bowl;600;420;bowl
quinoa;220;185;cup
couscous;175;155;cup
dal|daal|lentil|pappu|dal tadka;180;220;cup
*dal makhani;280;230;cup
rajma|chole|chana masala|chickpea curry;250;220;cup
chickpea|chana;270;165;cup
bean|black bean|kidney bean|baked bean;230;200;cup
*curry|veg curry|vegetable curry|sabzi;200;220;cup
*chicken curry|egg curry;300;240;cup
*mutton curry|lamb curry|beef curry;380;240;cup
*fish curry|prawn curry|shrimp curry;260;240;cup
*butter chicken|chicken tikka masala|tikka masala;440;250;cup
*palak paneer|matar paneer;320;230;cup
*paneer butter masala|shahi paneer;430;230;cup
*thai curry|green curry|red curry;400;260;cup
paneer;265;100;
*paneer tikka;300;150;
tofu;145;150;
tempeh;195;100;
chicken|chicken breast|grilled chicken|roast chicken;200;120;
chicken thigh;210;100;
*fried chicken|chicken 65;320;130;
*chicken wing|wing;90;32;
*chicken nugget|nugget;48;16;
*tandoori chicken|chicken tikka;260;150;
turkey;160;100;
beef|ground beef|mince;250;100;
steak;400;170;
pork|pork chop;240;110;
lamb|mutton;290;110;
bacon;45;9;slice
ham;40;28;slice
sausage;180;65;
fish|grilled fish|white fish;160;150;
*fried fish;260;130;
salmon;300;150;
tuna;130;110;
prawn|shrimp;100;100;
*sushi|sushi roll|california roll;260;170;
*sandwich|veg sandwich;300;160;
*egg sandwich|chicken sandwich|tuna sandwich|club sandwich;400;180;
*grilled cheese|cheese sandwich|cheese toast;370;120;
*wrap|kathi roll|frankie|shawarma|gyro;450;230;
*burrito;650;320;
*quesadilla;500;180;
*taco;210;100;
*nacho;350;110;
*burger|hamburger|cheeseburger|veggie burger;500;220;
*hot dog;300;100;
*pizza|margherita|pepperoni pizza;285;107;slice
fries;365;117;
*pasta|spaghetti|penne|macaroni;350;250;cup
*alfredo|carbonara|white sauce pasta;500;260;cup
*lasagna;400;250;
*mac n cheese;450;230;cup
*noodle|rice noodle|rice vermicelli|hakka noodle|chow mein;330;220;cup
*instant noodle|maggi|ramen noodle;320;75;
*ramen;500;500;bowl
*pho;420;500;bowl
*pad thai;450;250;cup
*momo|dumpling|gyoza;45;25;
*spring roll|egg roll;150;65;
*soup|tomato soup|vegetable soup;120;240;cup
*chicken soup|chicken noodle soup;110;240;cup
*salad|green salad|side salad;80;150;bowl
*caesar salad|chicken salad|grilled chicken salad;400;280;bowl
*greek salad|pasta salad|potato salad;300;230;bowl
raita;90;150;cup
potato|baked potato|boiled potato;160;170;
mashed potato;220;210;cup
*aloo gobi|aloo sabzi|aloo fry;210;200;cup
sweet potato;115;130;
corn|sweetcorn;90;100;
broccoli;30;90;cup
carrot;25;60;
cucumber;15;100;
tomato;22;120;
onion;44;110;
spinach|palak|palakura;10;30;cup
mushroom;15;70;cup
pea|green pea;120;145;cup
veg|vegetable|veggie|mixed vegetable|stir fry vegetable;80;150;cup
avocado;240;150;
apple;95;180;
banana;105;118;
orange;65;140;
mango;200;330;
grape;105;150;cup
strawberry;50;150;cup
blueberry;85;150;cup
raspberry|berry;65;125;cup
watermelon|melon;45;150;cup
pineapple;80;165;cup
papaya;60;145;cup
pomegranate;145;175;cup
guava;37;55;
kiwi;42;70;
pear;100;180;
peach;60;150;
date|medjool date;66;24;
raisin;45;15;tbsp
fruit|fruit salad|fruit bowl;100;160;cup
milk|whole milk;150;245;cup
skim milk|low fat milk;90;245;cup
almond milk;40;240;cup
oat milk;120;240;cup
soy milk;100;240;cup
chocolate milk|hot chocolate|cocoa;200;250;cup
yogurt|yoghurt|curd;150;245;cup
greek yogurt|greek yoghurt;130;170;cup
buttermilk|chaas;60;240;glass
lassi|sweet lassi|mango lassi;220;250;glass
cheese|cheddar|mozzarella;110;28;slice
feta;75;28;
cottage cheese;110;113;
coffee|black coffee|americano|espresso;5;240;cup
milk coffee|filter coffee;70;200;cup
latte|iced latte;190;350;cup
cappuccino|flat white;120;240;cup
mocha|frappuccino;330;400;cup
cold coffee|iced coffee;150;350;glass
tea|black tea|green tea|herbal tea;2;240;cup
chai|milk tea|masala chai;90;200;cup
bubble tea|boba;350;500;cup
matcha latte|matcha;150;350;cup
juice|orange juice|apple juice;110;240;glass
lemonade|nimbu pani;100;240;glass
coconut water;45;240;glass
coke|cola|pepsi|soda|sprite|soft drink;140;355;can
diet coke|coke zero|diet soda|water|sparkling water;0;250;glass
energy drink|red bull;110;250;can
smoothie|fruit smoothie;220;350;glass
*milkshake|shake;400;350;glass
*protein shake;160;350;glass
protein powder|whey|protein;120;30;scoop
beer;150;355;can
wine|red wine|white wine;125;150;glass
*cocktail|margarita|mojito;200;200;glass
almond;7;1.2;
cashew;9;1.6;
walnut;26;4;
peanut|groundnut;160;28;handful
nut|mixed nut|trail mix;170;28;handful
seed|chia seed|flax seed|pumpkin seed;60;12;tbsp
protein bar;200;60;
granola bar|energy bar;130;35;
chip|crisp|potato chip;155;28;bag
popcorn;31;8;cup
cracker;16;4;
biscuit|marie biscuit;45;10;
cookie|chocolate chip cookie;80;16;
brownie;240;60;
*cake|chocolate cake|birthday cake;350;100;slice
*cupcake;300;75;
*cheesecake;400;125;slice
*pie|apple pie;300;120;slice
donut|doughnut;260;60;
ice cream|gelato|kulfi;200;95;scoop
frozen yogurt;160;120;
chocolate|dark chocolate|milk chocolate;55;10;piece
candy;25;6;
samosa;260;100;
*pakora|bhajji|bhaji|onion ring|bajji;75;25;
*kachori;190;55;
*vada pav;290;130;
*pav bhaji;400;300;
*pani puri|golgappa;36;20;
*bhel|bhel puri|chaat;220;120;
*mixture|namkeen|bhujia|sev;160;30;handful
murukku|chakli;80;16;
gulab jamun;150;50;
jalebi;150;40;
laddu|ladoo;180;40;
rasgulla|rasmalai;130;60;
kheer|payasam|rice kheer|rice payasam|double ka meetha|qubani ka meetha|shahi tukda;250;180;cup
halwa;300;120;
barfi|burfi|kaju katli;100;25;
falafel;57;17;
fish n chips;800;400;
idli|idly;60;40;
chapati|chapathi|chappati|chapatti|roti|rotti|phulka|pulka;105;40;
jowar roti|bajra roti|ragi roti|missi roti;120;50;
bhatura|bhature;290;90;
*chole bhature;600;350;
*puri bhaji|poori bhaji|puri sabji;400;250;
*thali|meal|south indian meal|north indian thali|full meal;850;600;
rava dosa|set dosa|ragi dosa|onion dosa;200;100;
egg dosa;250;130;
ragi mudde|ragi ball|sangati;220;200;
ragi|ragi java|ragi porridge|ragi malt|ambali;120;240;cup
millet|foxtail millet|jowar|bajra;205;170;cup
*egg bhurji|egg burji|egg roast;200;120;
*chicken fry|pepper chicken|chicken roast|gongura chicken|chilli chicken|chicken manchurian;300;150;
*mutton fry|mutton roast|keema|kheema;350;150;
*fish fry;230;120;
bhindi|okra|bendakaya|bendakai|benda kaya|vendakkai|lady finger|ladies finger|bhindi masala|okra fry|bhindi fry|bendakaya fry;140;150;cup
brinjal|eggplant|baingan|brinjal curry|baingan bharta|vankaya|vankaya curry|gutti vankaya|aubergine;140;180;cup
cabbage|cabbage fry|cabbage curry;90;150;cup
cauliflower|gobi;60;120;cup
green bean|beans fry|beans curry;90;150;cup
bitter gourd|karela|kakarakaya|kakara kaya;100;120;cup
bottle gourd|lauki|sorakaya|anapakaya|ridge gourd|turai|beerakaya|snake gourd|potlakaya|zucchini|squash|pumpkin|kaddu|gummadikaya|tinda|dosakaya|ash gourd;60;180;cup
drumstick|munagakaya|mulakkada;40;100;cup
beetroot|beet;60;135;cup
radish|mooli|mullangi|celery|lettuce|kale|asparagus|bell pepper|capsicum;25;90;cup
pappu|tomato pappu|palakura pappu|mango pappu;180;220;cup
potato curry|potato fry|aloo curry|aloo masala|tomato curry;210;200;cup
*manchurian|gobi manchurian|veg manchurian|chilli paneer|paneer 65;330;200;cup
*kadai paneer|kadhai paneer|paneer curry|malai kofta|paneer bhurji;380;220;cup
*korma|kurma|veg korma|vindaloo|rogan josh;330;240;cup
*bisibelebath|bisi bele bath|vangi bath|puliyodarai|puliyodharai|ghee rice|sambar rice;320;220;cup
*rasam rice;240;250;cup
*paneer roll|paneer wrap|chicken roll|chicken wrap;430;200;
*egg puff|veg puff|chicken puff|puff|curry puff;280;90;
dhokla;80;40;
khakhra;70;15;
*thepla;120;45;
*dahi puri|sev puri|dahi vada|papdi chaat;250;150;
*mirchi bajji|punugu|bonda|mysore bonda|cutlet|aloo tikki|tikki;130;50;
makhana|fox nut|lotus seed;105;30;handful
roasted chana|puffed chana;110;30;handful
sprout|moong sprout;60;100;cup
soya chunk|soya|soy chunk|meal maker;170;50;cup
papad|pappad|appadam|papadum;45;13;
podi|gunpowder|karam podi;40;10;tbsp
*chikki|peanut chikki;130;25;
mysore pak|badusha|balushahi|kakinada kaja|bobbatlu|puran poli|soan papdi;200;50;
badam milk|rose milk|horlicks|boost|bournvita|milo|malted milk;190;250;cup
sugarcane juice;180;250;glass
puffed rice|murmura|borugulu;55;14;cup
sabudana khichdi|sabudana;340;200;cup
vermicelli|semiya|semiya upma;240;200;cup
appam|aappam;120;60;
puttu;190;120;
idiyappam|string hopper;130;80;
pistachio|pista;4;.7;
hazelnut|pecan|macadamia;14;2;
fig|anjeer;40;40;
apricot;17;35;
plum;30;66;
cherry;5;8;
lychee|litchi;7;10;
sapota|chikoo;140;170;
custard apple|sitaphal;150;160;
jackfruit;155;165;cup
dragon fruit;100;200;
passion fruit;17;18;
grapefruit;80;240;
lemon|lime;15;60;
olive;5;4;
coconut;100;28;piece
hash brown;140;55;
tater tot|potato wedge;18;9;
*blt|breakfast sandwich|breakfast burrito|panini|philly cheesesteak;500;220;
*subway|sub|footlong half|turkey sandwich;400;230;
*big mac|mcdonald|mcdonald's burger|whopper;590;215;
*kfc|chicken popcorn|popcorn chicken|chicken strip|chicken tender;300;110;
*chipotle|chipotle bowl|chicken bowl|salmon bowl|grain bowl;650;450;bowl
*acai bowl|smoothie bowl;400;350;bowl
*mozzarella stick|mozz stick;90;28;
*meatball;60;28;
*mac;450;230;cup
*pasta with red sauce|red sauce pasta|pasta marinara|bolognese|spaghetti bolognese;400;300;cup
*pesto pasta|vodka pasta|gnocchi|ravioli|tortellini;420;250;cup
*risotto|paella;360;240;cup
*chili|beef chili|stew|beef stew|gumbo;290;240;cup
gravy;45;60;
*bibimbap;560;450;bowl
*lo mein|udon|soba|singapore noodle|schezwan noodle|drunken noodle;380;220;cup
*orange chicken|kung pao chicken|general tso chicken|teriyaki chicken|sesame chicken|sweet and sour chicken;400;200;
*katsu curry|chicken katsu|tonkatsu;550;300;
*bao|bao bun;160;70;
*spring onion pancake|okonomiyaki;300;150;
kimchi|sauerkraut;20;100;
edamame;190;155;cup
miso soup;40;240;cup
clam chowder|cream soup|mushroom soup;200;240;cup
*enchilada|tamale|tostada|empanada;250;130;
*fajita|chimichanga;420;250;
salsa|pico de gallo;10;30;tbsp
queso;50;30;tbsp
ranch|salad dressing|dressing|caesar dressing|tahini|alfredo sauce|aioli;70;15;tbsp
soy sauce|hot sauce|sriracha|mustard|vinegar;8;15;tbsp
whipped cream|cream|sour cream;40;15;tbsp
syrup|chocolate syrup|condensed milk;60;20;tbsp
crab|lobster|clam|scallop|octopus|squid;110;100;
oyster;10;15;
calamari;250;100;
duck;290;100;
egg benedict|eggs benedict;600;250;
shakshuka;300;300;
labneh|skyr;60;60;
halloumi;320;100;
parmesan;22;5;tbsp
protein pancake;110;50;
protein oat;300;300;bowl
chia pudding;250;220;cup
tortilla|pita|flatbread|lavash;150;50;
rice cake;35;9;
pretzel|soft pretzel;380;120;
churro;120;40;
scone|danish|pastry|cinnamon roll|cinnamon bun|pain au chocolat|turnover;350;100;
tiramisu|mousse|chocolate mousse|creme brulee|panna cotta;350;130;
pudding|custard|rice pudding;160;130;cup
macaron;75;18;
marshmallow;23;7;
gummy|gummy bear|skittle|m m;8;2.5;
jello|jelly cup;80;120;
popsicle|sorbet|ice pop;80;70;
oreo;53;11;
kitkat|kit kat|snickers|twix|dairy milk|chocolate bar|mars bar|reese|ferrero;220;45;bar
lays|kurkure|dorito|cheeto|taki|pringle|chips packet;155;28;bag
hide and seek|good day|parle g|digestive|bourbon biscuit;50;11;
starbucks|caramel latte|pumpkin spice latte|macchiato|chai latte|vanilla latte;240;470;cup
nescafe|instant coffee|cold brew;10;240;cup
kombucha;40;240;glass
sports drink|gatorade|thums up|fanta|7up|7 up|mountain dew|dr pepper|root beer|ginger ale;140;355;can
whiskey|whisky|vodka|rum|gin|tequila;100;44;
dondakaya|donda kaya|dondakai|tindora|tendli|ivy gourd|kundru|kovakkai|dondakaya fry|dondakaya curry;110;150;cup
chikkudukaya|broad bean|cluster bean|goru chikkudu|gavar|guar|parwal|pointed gourd;90;150;cup
aratikaya|raw banana|plantain|arbi|taro|colocasia|chamagadda|chama dumpa|yam|suran|kanda|cassava|tapioca;200;150;cup
saag|sarson ka saag|methi|thotakura|amaranth|gongura|bachalikura|greens|keerai|aakukura;110;180;cup
*sabji|kura|poriyal|thoran|vepudu|palya|iguru;180;180;cup
*pulusu|charu|kadhi|majjiga pulusu|kuzhambu|avial|kootu;130;220;cup
*pachadi|thokku;60;40;tbsp
moong dal|toor dal|masoor dal|chana dal|urad dal|pesarapappu|mudda pappu|kandi pappu;180;220;cup
black eyed pea|lobia|alasandalu|kala chana|senagalu|sundal|guggillu;200;170;cup
chawal|annam;205;160;cup
anda|guddu;74;50;
kodi|kodi kura|kodi vepudu|natu kodi;300;200;cup
chepala pulusu|royyala|royyala vepudu;250;200;cup
perugu|dahi|majjiga;120;220;cup
perugu annam;230;220;cup
kela;105;118;
seb;95;180;
aam;200;330;
kebab|kabab|seekh kebab|galouti kebab;220;100;
haleem;400;300;bowl
nihari|paya;350;300;bowl
*dum aloo|aloo matar|aloo palak|aloo methi|jeera aloo;230;200;cup
*mushroom masala|mushroom curry|soya curry|gatte ki sabzi;240;220;cup
*baingan fry|mixed vegetable curry|navratan korma;200;200;cup
*egg biryani|paneer biryani|prawn biryani|fish biryani;370;220;cup
*egg noodle|chicken noodle|veg noodle|chilli garlic noodle;360;220;cup
mithai|ariselu|gavvalu|sunnundalu|pootharekulu|ladduu;170;45;
champagne|prosecco|sangria|sake|soju;110;150;glass
`;
const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, dozen: 12, half: .5, quarter: .25, couple: 2, few: 3 };
const SIZES = { small: .75, mini: .5, medium: 1, large: 1.35, big: 1.35, double: 2 };
const WEIGHT = { g: 1, gm: 1, gram: 1, ml: 1, kg: 1000, l: 1000, litre: 1000, liter: 1000, oz: 28.35, ounce: 28.35 };
const CUPS = { cup: 1, katori: .75, bowl: 1.5, plate: 2, glass: 1, mug: 1.2, handful: .25, tbsp: 1 / 16, tsp: 1 / 48 };
const SPOONS = { tbsp: 1, tsp: 1 / 3, cup: 16 };
const SAME = { tablespoon: 'tbsp', teaspoon: 'tsp', spoon: 'tbsp', pc: 'piece', serving: 'piece', portion: 'piece' };
const PLAIN = ['slice', 'piece', 'scoop', 'can', 'bottle', 'bag', 'packet', 'bar', 'pack', 'shot'];
const SKIP = new Set(['a', 'an', 'the', 'of', 'some', 'my', 'x', 'in', 'on', 'little', 'bit', 'fresh', 'homemade', 'plain', 'had', 'ate', 'i', 'for']);

// One form for singular and plural, so "berries", "sandwiches" and "eggs" all find their food.
const root = w => w.length < 4 ? w : w.replace(/s$/, '').replace(/sse$/, 's').replace(/(..)ie$/, '$1y').replace(/oe$/, 'o').replace(/(ch|sh|x)e$/, '$1');
const plain = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').replace(/\b(?:french )?fries\b/g, 'frenchfry').replace(/½/g, ' 1/2').replace(/¼/g, ' 1/4').replace(/¾/g, ' 3/4');
const tokens = t => (plain(t).match(/\d+\/\d+|\d+(?:\.\d+)?|\p{L}+/gu) || []).map(root).filter(w => !SKIP.has(w));
export const foodKey = t => tokens(t).join(' ');
const UNITS = new Set([...Object.keys(CUPS), ...PLAIN, ...Object.keys(SAME)].map(root));
const unitOf = w => { const u = [...Object.keys(CUPS), ...PLAIN, ...Object.keys(SAME)].find(x => root(x) === w); return SAME[u] || u; };

// Cooked into these, a vegetable is part of the dish: "palak dal" is one dal, while "rice dal" is two foods.
const BASE = new Set(['dal', 'moong dal', 'pappu', 'sambar', 'rasam', 'raita', 'chutney', 'pickle', 'idli', 'dosa', 'rava dosa', 'uttapam', 'upma', 'poha', 'chapati', 'jowar roti', 'puri', 'naan', 'vada', 'dhokla', 'thepla', 'pesarattu', 'juice']);
const MIXED_IN = new Set(['spinach', 'saag', 'tomato', 'onion', 'potato', 'carrot', 'cabbage', 'cauliflower', 'bottle gourd', 'bitter gourd', 'drumstick', 'beetroot', 'radish', 'pea', 'mushroom', 'mango', 'aam', 'lemon', 'coconut', 'peanut', 'cucumber', 'corn', 'broccoli', 'veg', 'dondakaya', 'chikkudukaya', 'aratikaya', 'green bean', 'brinjal', 'ragi', 'millet', 'oat', 'apple', 'pineapple', 'grape', 'pomegranate', 'watermelon', 'guava', 'papaya', 'sweet potato']);
const STAPLE = new Set(['rice', 'brown rice', 'chawal', 'chapati', 'jowar roti', 'naan', 'puri', 'idli', 'dosa', 'paratha']); // eaten beside a dish, so always counted
const partOf = (x, f) => !x.dish && !STAPLE.has(x.main) && (f.dish || (BASE.has(f.main) && MIXED_IN.has(x.main)));

const FOODS = new Map();
for (const line of TABLE.trim().split('\n')) {
  const [names, kcal, grams, unit] = line.split(';'), all = names.replace('*', '').split('|');
  for (const n of all) FOODS.set(foodKey(n), { name: n, kcal: +kcal, grams: +grams, unit, dish: names[0] === '*', main: all[0] });
}
// One letter out is still the same food: "bananna", "avacado".
function near(key) {
  if (key.length < 5) return null;
  for (const [k, f] of FOODS) {
    if (Math.abs(k.length - key.length) > 1 || k[0] !== key[0]) continue;
    let i = 0, a = k.length, b = key.length;
    while (i < a && k[i] === key[i]) i++;
    while (a > i && b > i && k[a - 1] === key[b - 1]) { a--; b--; }
    if (a - i <= 1 && b - i <= 1) return f;
  }
  return null;
}
// What one of these weighs, for foods usually measured by the cup or handful: "5 strawberries".
const ONE = { strawberry: 12, grape: 5, blueberry: 1.5, raspberry: 4, mushroom: 18, peanut: .8, nut: 1.3, chip: 2, fries: 5, nacho: 8, chickpea: 1 };
const BUNCH = new Set(['almond', 'cashew', 'walnut', 'pistachio', 'hazelnut', 'cherry', 'lychee', 'olive', 'tater tot', 'gummy']); // named without a number, these are a handful
const servings = (f, n, unit) => {
  if (!unit && n > 1 && ONE[f.name]) return n * ONE[f.name] / f.grams;
  if (f.unit !== 'cup' && f.unit !== 'handful' && f.grams && f.grams < 12 && !SPOONS[f.unit] && (CUPS[unit] || 0) >= .25) return n * (unit === 'handful' ? 28 : 130 * CUPS[unit]) / f.grams;
  if (WEIGHT[unit]) return n * WEIGHT[unit] / (f.grams || 100);
  if (!unit && n >= 30 && f.grams >= 30) return n / (f.grams || 100); // "rice 200" means grams
  if (!unit || unit === f.unit) return n;
  if (f.unit === 'cup' && CUPS[unit]) return n * CUPS[unit];
  if ((f.unit === 'tbsp' || f.unit === 'tsp') && SPOONS[unit]) return n * SPOONS[unit] / SPOONS[f.unit];
  if (unit === 'tbsp') return n * 15 / (f.grams || 100);
  if (unit === 'tsp') return n * 5 / (f.grams || 100);
  return n;
};
const tidy = n => String(+n.toFixed(2));

// "2 eggs, toast and coffee" -> [{ key, name, label, kcal, each, unit }]. guess: the food is not known.
// mine: foods you have set yourself, { key: { name, kcal, grams, unit } }; they win over the list above.
// A food that is not known still counts, as a guess you can correct. While you are typing, a half-written word waits.
const GUESS = { kcal: 200, grams: 130, unit: '' };
const NOTHING = new Set(['nothing', 'none', 'skip', 'skipped', 'lunch', 'dinner', 'breakfast', 'snack', 'food', 'leftover', 'n', 'na', 'fasting', 'fast'].map(root));
export function readFood(text, mine = {}, typing = false) {
  const out = [], max = Math.max(5, ...Object.keys(mine).map(k => k.split(' ').length));
  const get = k => Object.hasOwn(mine, k) ? mine[k] : FOODS.get(k);
  const t = plain(text).replace(/\b(mac|fish|peanut butter) (?:and|&) (cheese|chips|jelly)/g, (_, x, y) => y === 'jelly' ? 'pbj' : `${x} n ${y}`).replace(/\b(coffee|tea) with milk\b/g, 'milk $1').replace(/\bsweet and sour\b/g, 'sesame').replace(/\bpasta with (red|white) sauce/g, '$1 sauce pasta');
  for (const part of t.split(/[,;+&\n]|\b(?:and|with|plus|then)\b/)) {
    const said = part.match(/(\d+(?:\.\d+)?)\s*(?:k?cals?|calories?)\b/), rest = said ? part.replace(said[0], ' ') : part, ws = tokens(rest);
    if (said) { const name = rest.replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim() || 'food'; out.push({ key: '', name, label: name, kcal: Math.round(+said[1]), said: true }); continue; }
    const found = [], lost = []; let n = null, unit = '', size = 1, no = false;
    const reset = () => { n = null; unit = ''; size = 1; };
    for (let i = 0; i < ws.length;) {
      let f = null, len = Math.min(max, ws.length - i);
      for (; len > 0; len--) { f = get(ws.slice(i, i + len).join(' ')); if (f) break; }
      if (f) {
        if (no) no = false;
        else { let own = ws.slice(i, i + len).join(' '), at = i; while (n === null && !unit && found.length && found.at(-1).end === at && partOf(found.at(-1).f, f) && (at === i || MIXED_IN.has(found.at(-1).f.main))) { const was = found.pop(); ({ n, unit } = was); size *= was.size; at = was.at; f = { ...f, name: `${was.f.name} ${f.name}` }; own = `${was.key} ${own}`; } // "3 chicken tacos" is three tacos
          found.push({ f, key: own, n, unit, size, at, end: i + len }); }
        reset(); i += len; continue;
      }
      const w = ws[i++];
      if (w === 'no' || w === 'without') no = true;
      else if (/^\d/.test(w)) { const [p, q] = w.split('/'), v = q ? p / (+q || 1) : +p; n = q && n >= 1 ? n + v : v; }
      else if (WORDS[w]) n = (n ?? 1) * WORDS[w];
      else if (SIZES[w]) size = SIZES[w];
      else if (n !== null && WEIGHT[w]) unit = w;
      else if (UNITS.has(w)) unit = unitOf(w);
      else if (WORDS[Object.keys(WORDS).find(k => root(k) === w)]) n = (n ?? 1) * WORDS[Object.keys(WORDS).find(k => root(k) === w)];
      else lost.push(w);
    }
    const last = found.at(-1);
    if (last && last.n === null && !last.unit && (n !== null || unit)) { last.n = n; last.unit = unit; } // "rice 1 cup"
    if (found.length) for (const w of lost) { const f = near(w); if (f) found.push({ f, key: foodKey(f.name), n: null, unit: '', size: 1 }); } // a slip among foods typed in a row
    if (!found.length && lost.some(w => !NOTHING.has(w))) {
      const key = lost.join(' '), f = near(key);
      if (f) found.push({ f, key: foodKey(f.name), n, unit, size });
      else { const name = rest.trim().replace(/\s+/g, ' ').replace(/^[\d./ ]+/, ''); found.push({ f: { ...GUESS, name }, key, n, unit, size, guess: true }); }
    }
    for (const { f, key, n: q, unit: u, size: s, guess } of found) {
      const grams = !u && q >= 30 && f.grams >= 30 && !ONE[f.name], amount = q ?? 1;
      out.push({ key, name: f.name, guess, each: guess ? undefined : f.kcal, grams: f.grams, unit: f.unit, mine: Object.hasOwn(mine, key), kcal: Math.round(servings(f, amount, q === null && !u && BUNCH.has(f.name) ? 'handful' : u) * s * f.kcal),
        label: `${u ? `${tidy(amount)} ${u}${amount > 1 && !WEIGHT[u] && !SPOONS[u] || amount > 1 && u === 'cup' ? u === 'glass' ? 'es' : 's' : ''} ` : grams ? `${tidy(amount)} g ` : amount !== 1 ? `${tidy(amount)} × ` : ''}${f.name}` });
    }
  }
  if (typing && out.at(-1)?.guess && !/[,;+&\n]\s*$/.test(text)) out.at(-1).kcal = null;
  return out;
}
export const sumFood = items => items.reduce((n, x) => n + (x.kcal || 0), 0);
