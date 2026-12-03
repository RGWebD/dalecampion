# Curated Travel Buddy picks around High Springs, FL. Every fact below is from the source URL on each entry
# (official sites, Florida State Parks, Alachua County, Visit Gainesville, UF) and coordinates are from
# OpenStreetMap (Nominatim/Overpass) or the place listing. No ratings or reviews are stored.
P = []
def add(**k): P.append(k)
FSP='https://www.floridastateparks.org/parks-and-trails/'
# ---------- Springs, river & paddling ----------
add(id='ginnie', name='Ginnie Springs', cats=['water','outdoor'], roles=['spring','adventure','picnic'], vibes=['adventurous','romantic'],
    blurb='World-famous for its clear water: swim, snorkel, tube or just sit on the Santa Fe River bank. Certified divers come from all over for the underwater caves.',
    addr='7300 NE Ginnie Springs Rd, High Springs, FL 32643', lat=29.83621, lng=-82.70028, web='https://ginniespringsoutdoors.com', phone='(386) 454-7188',
    fee='Admission varies by season', wiki='Ginnie Springs', src='https://www.visitgainesville.com/blog/splash-into-the-springs/', season=['summer','spring','fall'])
add(id='poe', name='Poe Springs Park', cats=['water','outdoor','trails'], roles=['spring','picnic','walk','adventure'], vibes=['relaxed','romantic','adventurous'],
    blurb="Alachua County's largest spring, with a shallow swimming area, picnic pavilions, nature trails and a boat ramp on the Santa Fe River.",
    addr='28800 NW 182nd Ave, High Springs, FL 32643', lat=29.82436, lng=-82.6495, web='https://alachuacounty.us/Depts/Parks/Pages/PoeSprings.aspx', phone='(352) 264-6868',
    fee='$6 per vehicle, $1 on foot or bike', wiki='Poe Springs', src='https://www.visitgainesville.com/blog/splash-into-the-springs/', season=['summer','spring','fall'])
add(id='aoa', name="8 Springs in 8 Miles paddle (Anderson's Outdoor Adventures)", cats=['water','outdoor'], roles=['adventure','paddle'], vibes=['adventurous','romantic'],
    blurb="Their most popular trip: paddle downriver from Poe Springs past Rum Island, Gilchrist Blue and Ginnie Springs, then ride the shuttle back. About 4 hours. The shorter Blue Springs Hopper has less paddling and more spring time.",
    addr='Check in at Poe Springs boat ramp, 28800 NW 182nd Ave, High Springs, FL', lat=29.8248, lng=-82.6489, web='https://www.aoafun.com/hswh', phone='(352) 507-0059',
    fee='Single kayak $45–$55 · tandem or canoe $75–$85', hours='Thu–Mon · check-in 9:00 and 10:45 AM', src='https://www.aoafun.com/hswh', season=['spring','summer','fall'])
add(id='gilchrist', name='Ruth B. Kirby Gilchrist Blue Springs State Park', cats=['water','outdoor'], roles=['spring','camp'], vibes=['relaxed','adventurous'],
    blurb='A second-magnitude spring pumping about 44 million gallons a day down a quarter-mile run to the Santa Fe. Day use is closed during park construction; camping is open.',
    addr='7450 NE 60th St, High Springs, FL 32643', lat=29.82578, lng=-82.67885, web=FSP+'ruth-b-kirby-gilchrist-blue-springs-state-park', phone='(386) 454-1369',
    fee='$6 per vehicle', hours='8 a.m. to sunset', wiki='Ruth B. Kirby Gilchrist Blue Springs State Park', src=FSP+'ruth-b-kirby-gilchrist-blue-springs-state-park', closed_note='Day use closed for construction')
add(id='oleno', name="O'Leno State Park", cats=['outdoor','trails','water','history'], roles=['walk','adventure','picnic','sunset'], vibes=['romantic','adventurous','relaxed'],
    blurb="The Santa Fe River disappears underground here at the River Sink. Walk the river trail, cross the historic suspension bridge and picnic under the oaks.",
    addr="410 SE O'Leno Park Rd, High Springs, FL 32643", lat=29.91786, lng=-82.58589, web=FSP+'oleno-state-park', phone='(386) 454-1853',
    wiki="O'Leno State Park", src='https://www.ichetuckneespringscampground.com/springs', season=['fall','winter','spring'])
add(id='riverrise', name='River Rise Preserve State Park', cats=['outdoor','trails','wildlife'], roles=['walk','adventure'], vibes=['adventurous','relaxed'],
    blurb='The Santa Fe goes underground at O\'Leno and comes back up 3 miles away as a round pool here. Over 35 miles of trails for hiking, horses and fat-tire bikes.',
    addr='373 US-27, High Springs, FL 32643', lat=29.8573, lng=-82.62268, web='https://www.floridastateparks.org/RiverRise', phone='(386) 454-1853',
    fee='$5 per vehicle', hours='8 a.m. to sunset', wiki='River Rise Preserve State Park', src='https://www.floridastateparks.org/RiverRise', season=['fall','winter','spring'])
add(id='ichetucknee', name='Ichetucknee Springs State Park', cats=['water','outdoor','wildlife'], roles=['spring','adventure','paddle'], vibes=['adventurous','relaxed'],
    blurb='Float the Ichetucknee under cypress and hardwoods and watch for turtles, otters and wading birds. Blue Hole, the biggest spring, puts out about 67 million gallons a day.',
    addr='12087 SW US Hwy 27, Fort White, FL 32038', lat=29.96821, lng=-82.76837, web=FSP+'ichetucknee-springs-state-park', phone='(386) 497-4690',
    fee='$6 per vehicle', wiki='Ichetucknee Springs State Park', src='https://www.visitgainesville.com/blog/splash-into-the-springs/', season=['summer','spring','fall'])
add(id='rumisland', name='Rum Island Park', cats=['water','outdoor'], roles=['spring','picnic','paddle'], vibes=['relaxed','romantic'],
    blurb="Columbia County's little park on the Santa Fe, with its own spring. Rent a boat at Rum 138 on the way in.",
    addr='Rum Island Park, SW Rum Island Terrace, Fort White, FL', lat=29.83384, lng=-82.68253, web='https://rum138.com/', src='https://rum138.com/', season=['summer','spring','fall'])
add(id='rum138', name='Rum 138', cats=['water','shopping','outdoor'], roles=['paddle','market'], vibes=['relaxed','adventurous'],
    blurb='Kayak, canoe and paddleboard rentals with upstream shuttles, local springs art, an outdoor stage and a Sunday farmers market from 1 to 5 PM.',
    addr='2070 SW County Road 138, Fort White, FL 32038', lat=29.85258, lng=-82.67435, web='https://rum138.com/', phone='(386) 454-4247',
    hours='Farmers market Sundays 1–5 PM', src='https://rum138.com/')
add(id='canoeoutpost', name='Santa Fe Canoe Outpost Park', cats=['water','outdoor'], roles=['paddle','picnic','sunset'], vibes=['relaxed','romantic'],
    blurb='A High Springs city park right on the Santa Fe River at the US 441 bridge. Easy put-in for a paddle or a quiet sit by the water.',
    addr='21410 US-441, High Springs, FL 32643', lat=29.85131, lng=-82.60905, web='https://www.highsprings.gov/parksrec/park/santa-fe-canoe-outpost', phone='(386) 454-1416',
    hours='Daily 7 AM–11 PM', wiki='Santa Fe River (Florida)', src='https://www.highsprings.gov/parksrec/park/santa-fe-canoe-outpost')
add(id='devilsden', name="Devil's Den Prehistoric Spring", cats=['water','outdoor','history'], roles=['adventure'], vibes=['adventurous'],
    blurb='Snorkel or dive a spring inside a 120-foot-wide underground cave, among rock formations and fossil beds. Reservations are required to snorkel.',
    addr='5390 NE 180th Ave, Williston, FL 32696', lat=29.40704, lng=-82.47611, web='https://devilsden.com/', phone='(352) 528-3344', src='https://devilsden.com/')
add(id='bluegrotto', name='Blue Grotto', cats=['water','outdoor'], roles=['adventure'], vibes=['adventurous'],
    blurb="A deep, clear spring-fed cavern in Williston, set up for scuba divers and snorkelers.",
    addr='3852 NE 172 Ct, Williston, FL 32696', lat=29.38771, lng=-82.48561, web='http://www.divebluegrotto.com/', phone='(352) 528-5770', src='https://www.divebluegrotto.com/')
add(id='manatee', name='Manatee Springs State Park', cats=['water','wildlife','outdoor','trails'], roles=['spring','walk','adventure','wildlife'], vibes=['romantic','relaxed','adventurous'],
    blurb='A first-magnitude spring that flows into the Suwannee River. In the cool months manatees swim up the spring run; a boardwalk runs through the cypress to the river.',
    addr='11650 NW 115 St, Chiefland, FL 32626', lat=29.49035, lng=-82.96831, web=FSP+'manatee-springs-state-park', wiki='Manatee Springs State Park',
    src=FSP+'manatee-springs-state-park', season=['winter'])
add(id='fanning', name='Fanning Springs State Park', cats=['water','wildlife','outdoor'], roles=['spring','walk','wildlife'], vibes=['relaxed','romantic'],
    blurb='A spring on the Suwannee River with a boardwalk and swimming area, and a spot manatees visit in winter.',
    addr='18020 NW Hwy 19, Fanning Springs, FL 32693', lat=29.5881, lng=-82.93258, web=FSP+'fanning-springs-state-park', wiki='Fanning Springs State Park', src=FSP+'fanning-springs-state-park', season=['winter'])
add(id='silver', name='Silver Springs State Park', cats=['water','wildlife','history','rainy'], roles=['adventure','romantic','wildlife'], vibes=['romantic','relaxed'],
    blurb="Ride the famous glass-bottom boats over one of the largest artesian springs in the world, in Florida's first tourist attraction.",
    addr='5656 E Silver Springs Blvd, Silver Springs, FL 34488', lat=29.20021, lng=-82.03812, web=FSP+'silver-springs-state-park', wiki='Silver Springs State Park', src=FSP+'silver-springs-state-park')
add(id='rainbow', name='Rainbow Springs State Park', cats=['water','outdoor','trails'], roles=['spring','walk','waterfall','picnic'], vibes=['romantic','relaxed'],
    blurb='Clear headspring, garden paths and the small waterfalls left from its days as a roadside attraction. Swim, tube or paddle the Rainbow River.',
    addr='19158 SW 81st Pl Rd, Dunnellon, FL 34432', lat=29.10289, lng=-82.43498, web=FSP+'rainbow-springs-state-park', wiki='Rainbow Springs State Park', src=FSP+'rainbow-springs-state-park')
# ---------- Food & drink in High Springs ----------
add(id='greatoutdoors', name='The Great Outdoors Restaurant', cats=['food','music'], roles=['dinner','datenight','lunch','music'], vibes=['romantic','relaxed'],
    blurb='Hand-cut steaks, fresh seafood and craft cocktails inside the restored High Springs Opera House, with a patio and free live music. Reservations strongly recommended.',
    addr='18587 High Springs Main St, High Springs, FL 32643', lat=29.82668, lng=-82.5969, web='https://www.gohighsprings.com/', phone='(386) 454-1288',
    hours='Tue–Thu 11–9 · Fri–Sat 11–10 · Sun 11–9 · closed Mon', src='https://www.gohighsprings.com/')
add(id='steakout', name='The Steak-Out', cats=['food'], roles=['lunch','dinner'], vibes=['relaxed','adventurous'],
    blurb='Cheesesteaks, pizza, salads and sandwiches on Main Street. A good, filling stop after a day on the river.',
    addr='18617 High Springs Main St, High Springs, FL 32643', lat=29.82701, lng=-82.59658, web='https://steakouths.com/', phone='(386) 454-4000', src='https://www.staygainesville.com/things-to-do-in-downtown-high-springs-fl')
add(id='station', name='The Station Bakery & Cafe', cats=['food','rainy'], roles=['coffee','breakfast','lunch','dessert'], vibes=['romantic','relaxed'],
    blurb='A small, family-owned bakery and cafe. Grab lunch and something sweet for the road.',
    addr='19327 NW US Hwy 441, High Springs, FL 32643', lat=29.83232, lng=-82.59668, web='http://www.stationbakery.com/', phone='(386) 454-4943',
    hours='Mon–Sat 11–4', src='https://www.staygainesville.com/things-to-do-in-downtown-high-springs-fl')
add(id='pinkflamingo', name='Pink Flamingo Diner', cats=['food','moto'], roles=['breakfast','lunch'], vibes=['relaxed','adventurous'],
    blurb='A classic diner on Santa Fe Blvd for a big breakfast before the river or a ride.',
    addr='19726 NW US Hwy 441, High Springs, FL 32643', lat=29.83585, lng=-82.60008, web='https://www.pinkflamingodiner.com/', phone='(386) 454-5775', src='https://www.pinkflamingodiner.com/')
add(id='hsbrewing', name='High Springs Brewing Company', cats=['food','music'], roles=['brewery','evening'], vibes=['adventurous','relaxed'],
    blurb="High Springs' first craft brewery, family owned, with a casual taproom, outdoor space and rotating food trucks. A stop on the Alachua County Ale Trail.",
    addr='18562 NW 237th St, High Springs, FL 32643', lat=29.82676, lng=-82.59869, web='https://highspringsbrewing.com/', src='https://www.staygainesville.com/things-to-do-in-downtown-high-springs-fl')
add(id='prohibition', name='Prohibition Pizza', cats=['food'], roles=['dinner','lunch'], vibes=['relaxed','adventurous'],
    blurb='New York-style pizza from 72-hour fermented dough, right across from the brewery. Pizza here, a pint over there.',
    addr='18559 NW 237th St, High Springs, FL 32643', lat=29.826652, lng=-82.59819, src='https://www.staygainesville.com/things-to-do-in-downtown-high-springs-fl')
add(id='watershed', name='Watershed Restaurant', cats=['food'], roles=['lunch','dinner'], vibes=['relaxed','adventurous'],
    blurb='Relaxed pub-style tacos, nachos, burgers and baskets near downtown.',
    addr='23591 NW 184th Rd, High Springs, FL 32643', lat=29.82505, lng=-82.59805, src='https://www.staygainesville.com/things-to-do-in-downtown-high-springs-fl')
add(id='bevs', name="Bev's Better Burgers", cats=['food','moto'], roles=['lunch'], vibes=['relaxed','adventurous'],
    blurb='A classic casual burger stop on Santa Fe Blvd.',
    addr='639 NE Santa Fe Blvd, High Springs, FL 32643', lat=29.824123, lng=-82.590075, src='https://www.staygainesville.com/things-to-do-in-downtown-high-springs-fl')
add(id='colsie', name='Colsie Coffee & Bakeshop', cats=['food','rainy'], roles=['coffee','breakfast','dessert'], vibes=['romantic','relaxed'],
    blurb='Espresso, baked goods and gifts in downtown High Springs.',
    addr='23519 W US Hwy 27, High Springs, FL 32643', lat=29.826405, lng=-82.596112, src='https://www.staygainesville.com/things-to-do-in-downtown-high-springs-fl')
add(id='creamery', name='Florida Creamery', cats=['food'], roles=['dessert'], vibes=['romantic','relaxed'],
    blurb='A vintage-style ice cream shop on US 27 downtown. Two spoons, one sundae.',
    addr='23629 US-27, High Springs, FL 32643', lat=29.82703, lng=-82.59726, src='https://www.staygainesville.com/things-to-do-in-downtown-high-springs-fl')
add(id='serendipity', name='Serendipity Soda & Sweets', cats=['food','shopping','rainy'], roles=['dessert'], vibes=['romantic','relaxed'],
    blurb='Homemade ice cream, handcrafted sodas and candy with an old-fashioned soda fountain feel, inside Heritage Row.',
    addr='18581 High Springs Main St, Suite 30, High Springs, FL 32643', lat=29.826521, lng=-82.596961, web='https://www.visitgainesville.com/dine/restaurant/serendipity-soda-sweets/', src='https://www.visitgainesville.com/dine/restaurant/serendipity-soda-sweets/')
add(id='sams', name="Sam's Pizza and Subs", cats=['food'], roles=['lunch','dinner'], vibes=['relaxed'],
    blurb='Hometown pizza and subs on the south end of Main Street.',
    addr='18213 High Springs Main St, High Springs, FL 32643', lat=29.8214, lng=-82.6002, src='https://www.staygainesville.com/things-to-do-in-downtown-high-springs-fl')
# ---------- Shopping, antiques & history ----------
add(id='decades', name='Decades on Main', cats=['shopping','rainy'], roles=['shop'], vibes=['relaxed','romantic'],
    blurb='Sixteen rooms and 6,000 square feet of antiques and vintage from 16 dealers: mid-century lighting, garden iron, ceramics, jewelry, books and toys.',
    addr='18559 High Springs Main St, High Springs, FL 32643', lat=29.82655, lng=-82.59683, web='https://www.decadesonmain.com/', phone='(352) 575-3633', src='https://www.decadesonmain.com/')
add(id='birdnest', name='The Bird Nest Vintage Market', cats=['shopping','rainy'], roles=['shop'], vibes=['relaxed','romantic'],
    blurb='Vintage market across Main Street from Decades. Make it a two-shop browse.',
    addr='18568 High Springs Main St, High Springs, FL 32643', lat=29.82662, lng=-82.59655, src='https://www.staygainesville.com/things-to-do-in-downtown-high-springs-fl')
add(id='heritagerow', name='Heritage Row Gifts & Antiques', cats=['shopping','rainy'], roles=['shop'], vibes=['relaxed','romantic'],
    blurb='A row of little gift and antique shops on Main Street, home to Serendipity Soda & Sweets.',
    addr='18581 High Springs Main St, High Springs, FL 32643', lat=29.82667, lng=-82.59695, src='https://www.staygainesville.com/things-to-do-in-downtown-high-springs-fl')
add(id='market', name='High Springs Farmers Market', cats=['shopping','food'], roles=['market'], vibes=['relaxed','romantic'],
    blurb='The weekly town market by the railroad. Local produce, baked goods and makers.',
    addr='NE Railroad Ave & NW 185th Rd, High Springs, FL 32643', lat=29.83191, lng=-82.61059, web='https://www.highsprings.gov/farmers', phone='(352) 275-6346',
    hours='Fridays 3–7 PM', src='https://www.staygainesville.com/things-to-do-in-downtown-high-springs-fl')
add(id='hsmuseum', name='High Springs Museum', cats=['history','rainy'], roles=['museum'], vibes=['relaxed'],
    blurb="The town's history, from the railroad days on, with a small gift shop.",
    addr='23760 NW 187th Ave, High Springs, FL 32643', lat=29.82909, lng=-82.59771, web='http://www.highspringsmuseum.com/', phone='(352) 474-1297',
    hours='Saturdays 11–4', src='http://www.highspringsmuseum.com/')
add(id='odum', name='Howard T. Odum Florida Springs Institute', cats=['history','rainy','water'], roles=['museum'], vibes=['relaxed'],
    blurb='The nonprofit that studies and protects the springs, with a springs education center on Main Street. Learn what makes the water so blue.',
    addr='18645 High Springs Main St, High Springs, FL 32643', lat=29.8277, lng=-82.5966, web='https://floridaspringsinstitute.org/', src='https://floridaspringsinstitute.org/')
# ---------- Day trips: Gainesville, Micanopy, Cross Creek, Cedar Key ----------
add(id='millhopper', name="Devil's Millhopper Geological State Park", cats=['outdoor','trails','history'], roles=['walk','waterfall'], vibes=['romantic','adventurous','relaxed'],
    blurb='Take the boardwalk stairs down into a 120-foot-deep sinkhole where little waterfalls trickle through ferns. A cool, green surprise.',
    addr='4732 Millhopper Rd, Gainesville, FL 32653', lat=29.70668, lng=-82.3951, web=FSP+'devils-millhopper-geological-state-park', wiki="Devil's Millhopper Geological State Park", src=FSP+'devils-millhopper-geological-state-park')
add(id='kanapaha', name='Kanapaha Botanical Gardens', cats=['outdoor','trails'], roles=['garden','walk'], vibes=['romantic','relaxed'],
    blurb='Gardens and walking paths on Lake Kanapaha, famous for its bamboo groves and giant water lilies.',
    addr='4700 SW 58th Dr, Gainesville, FL 32608', lat=29.61105, lng=-82.40778, web='https://www.kanapaha.org/', phone='(352) 372-4981', wiki='Kanapaha Botanical Gardens', src='https://www.kanapaha.org/')
add(id='cedarlakes', name='Cedar Lakes Woods and Gardens', cats=['outdoor','trails'], roles=['garden','walk','waterfall'], vibes=['romantic','relaxed'],
    blurb='Terraced gardens, waterfalls and footbridges around old quarry lakes in Williston. Easy to pair with Devil\'s Den.',
    addr='4990 NE 180th Ave, Williston, FL 32696', lat=29.40337, lng=-82.47768, web='https://cedarlakeswoodsandgardens.org/', phone='(352) 529-0055', hours='Daily 9:30–5', src='https://cedarlakeswoodsandgardens.org/')
add(id='sweetwater', name='Sweetwater Wetlands Park', cats=['wildlife','trails','outdoor'], roles=['walk','wildlife'], vibes=['relaxed','romantic','adventurous'],
    blurb='Boardwalks and trails through restored wetlands, one of the best places in the state to see alligators and wading birds up close.',
    addr='325 SW Williston Rd, Gainesville, FL 32601', lat=29.61914, lng=-82.32449, web='https://www.sweetwaterwetlands.org/', src='https://www.sweetwaterwetlands.org/', season=['winter','fall','spring'])
add(id='lachua', name='La Chua Trail, Paynes Prairie', cats=['wildlife','trails','outdoor'], roles=['walk','wildlife','sunset'], vibes=['adventurous','romantic'],
    blurb='About a mile round trip onto the prairie to the Alachua Lake overlook, with gators, wading birds and sometimes wild horses and bison. Foot traffic only, no pets.',
    addr='4270 SE 15th St, Gainesville, FL 32641', lat=29.60185, lng=-82.30722, web=FSP+'paynes-prairie-preserve-state-park', hours='8 a.m. to one hour before sunset',
    wiki='Paynes Prairie Preserve State Park', src=FSP+'paynes-prairie-preserve-state-park/experiences-amenities', season=['winter','fall','spring'])
add(id='paynestower', name='Paynes Prairie observation tower', cats=['wildlife','outdoor','drives'], roles=['sunset','walk','wildlife'], vibes=['romantic','relaxed'],
    blurb='Climb the tower near the visitor center for a wide view over the prairie. Bring binoculars for the horses and bison.',
    addr='100 Savannah Blvd, Micanopy, FL 32667', lat=29.54939, lng=-82.29184, web=FSP+'paynes-prairie-preserve-state-park', src=FSP+'paynes-prairie-preserve-state-park')
add(id='micanopy', name='Historic Micanopy', cats=['shopping','history','rainy','moto'], roles=['shop','walk'], vibes=['romantic','relaxed'],
    blurb='A tiny old Florida town of live oaks and Spanish moss, lined with antique shops and bookstores along Cholokka Boulevard.',
    addr='Cholokka Blvd, Micanopy, FL 32667', lat=29.50893, lng=-82.27993, wiki='Micanopy, Florida', src='https://en.wikipedia.org/wiki/Micanopy,_Florida')
add(id='rawlings', name='Marjorie Kinnan Rawlings Historic State Park', cats=['history','outdoor'], roles=['museum','walk'], vibes=['romantic','relaxed'],
    blurb="The Cross Creek farmhouse where the author of The Yearling lived and wrote, kept as it was in the 1930s, with her orange grove and garden.",
    addr='18700 S County Road 325, Cross Creek, FL 32640', lat=29.48012, lng=-82.15544, web=FSP+'marjorie-kinnan-rawlings-historic-state-park', wiki='Marjorie Kinnan Rawlings Historic State Park', src=FSP+'marjorie-kinnan-rawlings-historic-state-park')
add(id='flmuseum', name='Florida Museum & Butterfly Rainforest', cats=['history','wildlife','rainy'], roles=['museum'], vibes=['relaxed','romantic'],
    blurb="The state's natural history museum, with a screened tropical Butterfly Rainforest full of free-flying butterflies.",
    addr='3215 Hull Rd, Gainesville, FL 32611', lat=29.63594, lng=-82.37038, web='https://www.floridamuseum.ufl.edu/', hours='Mon–Sat 10–5 · Sun 11–5 · last entry 4:30',
    wiki='Florida Museum of Natural History', src='https://www.floridamuseum.ufl.edu/pressroom/2026/09/30/reopens-nov-23/')
add(id='bats', name='UF Bat Houses at sunset', cats=['wildlife'], roles=['sunset','wildlife'], vibes=['romantic','adventurous'],
    blurb='Across from Lake Alice, hundreds of thousands of bats pour out of the bat houses about 15–20 minutes after sunset on calm, warm evenings. Benches line the fence.',
    addr='2664 Museum Rd, Gainesville, FL 32611', lat=29.64424, lng=-82.36277, web='https://bats.ufl.edu/plan-your-visit/', src='https://bats.ufl.edu/plan-your-visit/', season=['spring','summer','fall'])
add(id='harn', name='Harn Museum of Art', cats=['history','rainy'], roles=['museum'], vibes=['romantic','relaxed'],
    blurb="UF's art museum, next door to the Florida Museum, with Asian art, modern works and quiet gardens.",
    addr='3259 Hull Rd, Gainesville, FL 32611', lat=29.63693, lng=-82.37042, web='https://harn.ufl.edu/', wiki='Samuel P. Harn Museum of Art', src='https://harn.ufl.edu/')
add(id='cedarkey', name='Cedar Key', cats=['food','history','drives','moto','water'], roles=['sunset','walk','dinner','datenight'], vibes=['romantic','relaxed'],
    blurb="An old Gulf fishing village on the islands at the end of SR 24. Walk Dock Street, eat clams over the water and stay for the sunset.",
    addr='Dock Street, Cedar Key, FL 32625', lat=29.13511, lng=-83.03018, wiki='Cedar Key, Florida', src='https://en.wikipedia.org/wiki/Cedar_Key,_Florida')
add(id='stephenfoster', name='Stephen Foster Folk Culture Center State Park', cats=['history','outdoor','rainy'], roles=['museum','walk'], vibes=['relaxed','romantic'],
    blurb='On the banks of the Suwannee in White Springs, with a museum of Stephen Foster dioramas and a tall carillon tower that rings across the river.',
    addr='11016 Lillian Saunders Dr, White Springs, FL 32096', lat=30.3305, lng=-82.77002, web=FSP+'stephen-foster-folk-culture-center-state-park', wiki='Stephen Foster Folk Culture Center State Park', src=FSP+'stephen-foster-folk-culture-center-state-park')
add(id='bigshoals', name='Big Shoals State Park', cats=['outdoor','trails','water'], roles=['walk','adventure'], vibes=['adventurous'],
    blurb="Home to Florida's largest whitewater rapids on the Suwannee River, with miles of trails along the high limestone bluffs.",
    addr='11330 SE County Road 135, White Springs, FL 32096', lat=30.34404, lng=-82.71501, web=FSP+'big-shoals-state-park', wiki='Big Shoals State Park', src=FSP+'big-shoals-state-park')
# ---------- Scenic drives (motorcycle friendly) ----------
add(id='heritagehwy', name='Old Florida Heritage Highway', cats=['drives','moto','history'], roles=['drive'], vibes=['romantic','adventurous','relaxed'],
    blurb='A designated Florida Scenic Highway that winds past Paynes Prairie, Micanopy, Cross Creek and the old canopy roads southeast of Gainesville.',
    addr='Starts near Paynes Prairie, Gainesville, FL', lat=29.5600, lng=-82.3000, web='https://floridascenichighways.com/', src='https://floridascenichighways.com/')
add(id='springsloop', name='Santa Fe River springs loop', cats=['drives','moto','water'], roles=['drive'], vibes=['relaxed','adventurous','romantic'],
    blurb='From downtown take US 27 north over the river to the Ichetucknee, swing back along CR 138 past Rum 138, then CR 340 by Ginnie and Poe Springs. A short loop that strings the best springs together.',
    addr='Downtown High Springs, FL', lat=29.8269, lng=-82.5968, route=[[29.8269,-82.5968],[29.96821,-82.76837],[29.85258,-82.67435],[29.83621,-82.70028],[29.82436,-82.6495],[29.8269,-82.5968]],
    src='https://www.openstreetmap.org/')
