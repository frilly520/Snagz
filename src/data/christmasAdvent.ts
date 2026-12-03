// "25 Days til Christmas" — verified December 2026 advent / daily-deal data.
// Source of truth: workspace/goals/snagz-coupon-app-fixes-and-rebuild/files/christmas-advent-deals-research.md
// (researched Dec 3, 2026, text search/fetch only). NOTHING here was invented:
// if a day/item is not in the research file, it is not in this file.
// Status key:
//   'confirmed'     — verified by the retailer's own site/social or a dated deal source
//   'calendar'      — Casey's Dec 4-25 items from a published calendar graphic;
//                     Casey's itself said it reveals each day's offer in the app each
//                     morning, so these are NOT yet confirmed day-of.
//   'single-source' — one deal blog / social graphic only, not the retailer's official release
//   'local'         — local single-store / franchisee promo, NOT national
//   'surprise'      — program runs that day but the item is revealed in-app that morning

export type AdventDealStatus = 'confirmed' | 'calendar' | 'single-source' | 'local' | 'surprise';

export interface AdventDeal {
  chain: string;
  offer: string;
  terms: string;
  status: AdventDealStatus;
  /** Extra honesty note shown with the deal, e.g. location for local-only promos. */
  note?: string;
}

export interface AdventDay {
  day: number;
  weekday: string;
  deals: AdventDeal[];
}

const KWIK = 'Kwik Rewards; free with any in-store purchase; clip the offer in the app; limit 1/account';
const CASEYS = "Casey's Rewards; free with a qualifying in-store purchase (fuel excluded); save the offer in the app first";

export const ADVENT_DAYS: AdventDay[] = [
  {
    day: 1, weekday: 'Tue', deals: [
      { chain: 'Kwik Trip / Kwik Star', offer: 'FREE The Kwikery Cheese Filled Breadsticks 2-pack', terms: KWIK, status: 'confirmed' },
      { chain: "Casey's", offer: 'FREE Mega Slice of pizza', terms: CASEYS, status: 'confirmed' },
      { chain: 'Murphy USA', offer: '30 Days of Deals began — Dec 1 item not identified in sources', terms: 'Murphy Drive Rewards app; claim daily in-app', status: 'surprise' },
      { chain: 'Starbucks', offer: 'Snowcap Marshmallow Mocha / Matcha / Hot Chocolate launch; Bearista Glass Cold Cup returns ($34.95, limit 2, select stores)', terms: 'No membership needed for the drinks; cup while supplies last', status: 'confirmed' },
      { chain: "McDonald's", offer: "Home Alone Meal launches (entrée + Little Nero's Pizza McShaker Fries + 1 of 4 collectible socks)", terms: 'Participating restaurants; limited time, while supplies last', status: 'confirmed' },
      { chain: 'Burger King', offer: 'Peanuts Holiday Menu launches (Whopper or 10-pc Nuggets, Charlie Brown’s Loaded Tots, Snoopy Cookies & Creme Pie, Snoopy beanies, Woodstock Golden Ranch Sauce, King Jr. Meal toys)', terms: 'Participating locations', status: 'confirmed' },
      { chain: 'Taco Bell', offer: 'Tuesday Drop: Rewards members could enter a free sweepstakes for the Avocado Verde Salsa Spicy Sidekick plush, 2–3 PM PT in the app', terms: 'Taco Bell Rewards; limited quantities', status: 'confirmed' },
      { chain: 'Taco Bell', offer: '20% off eGift cards $50+ begins (runs Dec 1–14)', terms: 'tacobell.com/gift-cards; auto-applied; max $100 off/order', status: 'confirmed' },
      { chain: 'Chick-fil-A', offer: 'Day 1: Cow Calendar Giveaway', terms: 'Local store promo only', status: 'local', note: 'Bensalem, PA location only' },
    ],
  },
  {
    day: 2, weekday: 'Wed', deals: [
      { chain: 'Kwik Trip / Kwik Star', offer: 'FREE Olipop 12 fl oz', terms: KWIK, status: 'confirmed' },
      { chain: "Casey's", offer: 'FREE Hostess single', terms: CASEYS, status: 'confirmed' },
      { chain: 'Murphy USA', offer: 'FREE Sargento String Cheese', terms: 'Murphy Drive Rewards; no purchase required; limit 1/customer, while supplies last', status: 'confirmed' },
      { chain: '7-Eleven', offer: 'FREE 7-Select ice cream pint of your choice (Gold Pass advent calendar)', terms: '7-Eleven Gold Pass ($9.95/mo; free trial counts); free item with a 7NOW delivery order of $20+; limit 1/order', status: 'confirmed' },
      { chain: 'Dairy Queen', offer: '$2 Chicken Biscuit + $1 Classic Hot Dog', terms: 'Valid only at Lynn DQ locations', status: 'local', note: 'Brownsville, California, Centerville, Connellsville, Greensburg, Mount Pleasant, Uniontown, PA' },
      { chain: 'Chick-fil-A', offer: 'Day 2: 50 bonus points for $10+ mobile order', terms: 'Local store promo only', status: 'local', note: 'Bensalem, PA location only' },
    ],
  },
  {
    day: 3, weekday: 'Thu', deals: [
      { chain: 'Kwik Trip / Kwik Star', offer: 'FREE La Colombe 11 fl oz', terms: KWIK, status: 'confirmed' },
      { chain: "Casey's", offer: 'FREE 16 oz BANG Energy drink', terms: CASEYS, status: 'confirmed' },
      { chain: 'Murphy USA', offer: 'FREE candy bar — Butterfinger, Crunch, 100 Grand, or Baby Ruth', terms: 'Murphy Drive Rewards; no purchase required; limit 1/customer', status: 'confirmed' },
      { chain: 'Sonic', offer: '$1.49 Mozzarella Sticks (4-pc)', terms: 'No app needed per source; also listed in app roundups', status: 'confirmed' },
      { chain: 'Dairy Queen', offer: '50% off 8" & 10" Round Cakes', terms: 'Lynn DQ locations only', status: 'local', note: 'Lynn DQ, PA locations only' },
      { chain: 'Chick-fil-A', offer: "Day 3: FREE Kid's Meal with adult meal purchase", terms: 'Local store promo only', status: 'local', note: 'Bensalem, PA location only' },
      { chain: "Dunkin'", offer: '4X points on espresso beverages', terms: "Dunkin' Rewards", status: 'single-source', note: 'Single source (deal graphic) — not confirmed by Dunkin’' },
    ],
  },
  {
    day: 4, weekday: 'Fri', deals: [
      { chain: 'Kwik Trip / Kwik Star', offer: 'FREE Sammich PB&J by Kitchen Fresh Foods', terms: KWIK, status: 'confirmed' },
      { chain: "Casey's", offer: 'FREE Cookie', terms: CASEYS, status: 'calendar' },
      { chain: 'Dairy Queen', offer: '$3 Fish Sandwich', terms: 'Lynn DQ locations only', status: 'local', note: 'Lynn DQ, PA locations only' },
      { chain: "Dunkin'", offer: 'FREE Classic Donut with any beverage purchase (Free Donut Friday)', terms: "Dunkin' Rewards; order ahead in app, scan Rewards ID, or pay with an enrolled card; limit 1/member/Friday; excludes fancies/specialty", status: 'confirmed' },
      { chain: 'Chick-fil-A', offer: 'Day 4: FREE cookie with mobile order, 2–5 PM', terms: 'Local store promo only', status: 'local', note: 'Bensalem, PA location only' },
      { chain: 'Taco Bell', offer: '$1 Chalupa Supreme with $15+ app order — LAST DAY (also $1 Cheesy Gordita Crunch, same terms)', terms: 'Taco Bell Rewards; unlocked via Live Más Open in-app game', status: 'confirmed' },
    ],
  },
  {
    day: 5, weekday: 'Sat', deals: [
      { chain: 'Kwik Trip / Kwik Star', offer: "FREE BUBBL'R 12 fl oz", terms: KWIK, status: 'confirmed' },
      { chain: "Casey's", offer: 'FREE Popcorn', terms: CASEYS, status: 'calendar' },
      { chain: 'Dairy Queen', offer: '$3 Pancake Platter + $2 Original Cheeseburger', terms: 'Lynn DQ locations only', status: 'local', note: 'Lynn DQ, PA locations only' },
      { chain: 'Chick-fil-A', offer: 'Day 5: Late-night Chicken Minis, 9–11 PM', terms: 'Local store promo only', status: 'local', note: 'Bensalem, PA location only' },
    ],
  },
  {
    day: 6, weekday: 'Sun', deals: [
      { chain: 'Kwik Trip / Kwik Star', offer: 'FREE Pedialyte 500 ml', terms: KWIK, status: 'confirmed' },
      { chain: "Casey's", offer: 'FREE Nerds Share Size', terms: CASEYS, status: 'calendar' },
      { chain: "Arby's", offer: 'BOGO Sandwich — LAST DAY', terms: "Arby's app (Loaded Rewards)", status: 'confirmed' },
    ],
  },
  {
    day: 7, weekday: 'Mon', deals: [
      { chain: 'Kwik Trip / Kwik Star', offer: 'FREE Celsius 12 fl oz', terms: KWIK, status: 'confirmed' },
      { chain: "Casey's", offer: 'FREE Mamba Share Size', terms: CASEYS, status: 'calendar' },
      { chain: 'Dairy Queen', offer: '$3 Banana Split', terms: 'Lynn DQ locations only', status: 'local', note: 'Lynn DQ, PA locations only' },
      { chain: "Dunkin'", offer: "Play-Doh x Dunkin' Munchkins Bucket drops — $10.99 (10 Munchkins + 2 Play-Doh containers); $2/item to Dunkin' Joy in Childhood Foundation", terms: 'Limited supply; also tumblers $29.99, donut play set $24.99 online from 10 AM ET', status: 'confirmed' },
      { chain: 'Chick-fil-A', offer: 'Day 6: FREE CFA Biscuit with $10+ mobile order, 6:30–10:30 AM', terms: 'Local store promo only', status: 'local', note: 'Bensalem, PA location only' },
      { chain: "Arby's", offer: '$1 Any Size Fries with $5+ order — LAST DAY (also: $1 fries once a week through December for Rewards members)', terms: "Arby's Loaded Rewards", status: 'confirmed' },
    ],
  },
  {
    day: 8, weekday: 'Tue', deals: [
      { chain: 'Kwik Trip / Kwik Star', offer: 'FREE Planters Super Tube Nuts 2.5 oz', terms: KWIK, status: 'confirmed' },
      { chain: "Casey's", offer: 'FREE Mtn Dew 20 oz', terms: CASEYS, status: 'calendar' },
      { chain: 'Taco Bell', offer: 'Spicy Sidekicks plush mystery bags launch in restaurants — $14.99 each (Mild, Hot, Fire, Diablo), limit 5/order, while supplies last', terms: 'In-store only', status: 'confirmed' },
      { chain: 'Chick-fil-A', offer: 'Day 7: FREE brownie, 2–5 PM', terms: 'Local store promo only', status: 'local', note: 'Bensalem, PA location only' },
    ],
  },
  {
    day: 9, weekday: 'Wed', deals: [
      { chain: 'Kwik Trip / Kwik Star', offer: 'FREE Karuba Nitro Coffee 24 fl oz', terms: KWIK, status: 'confirmed' },
      { chain: "Casey's", offer: 'FREE Nature Valley bar', terms: CASEYS, status: 'calendar' },
      { chain: 'Dairy Queen', offer: '$5 6-Pack DQ Sandwich', terms: 'Lynn DQ locations only', status: 'local', note: 'Lynn DQ, PA locations only' },
      { chain: 'Chick-fil-A', offer: 'Day 8: FREE 8-ct nugget with $12+ DoorDash order', terms: 'Local store promo only', status: 'local', note: 'Bensalem, PA location only' },
      { chain: 'Chick-fil-A', offer: 'FREE medium Waffle Fry with an entrée purchase', terms: 'Lakewood location only', status: 'local', note: 'Lakewood, CA location only' },
    ],
  },
  {
    day: 10, weekday: 'Thu', deals: [
      { chain: 'Kwik Trip / Kwik Star', offer: "FREE Wenzel's PRO Meat Stick 1.9–2 oz", terms: KWIK, status: 'confirmed' },
      { chain: "Casey's", offer: 'FREE 5-Hour Energy', terms: CASEYS, status: 'calendar' },
      { chain: 'Sonic', offer: '99¢ Corn Dogs', terms: 'No app needed per source', status: 'confirmed' },
      { chain: 'Taco Bell', offer: 'Horchata drinks go national (Strawberry + Vanilla Spiced Horchata Refrescas, Vanilla Spiced Horchata Freeze)', terms: 'Menu launch, no price verified', status: 'confirmed' },
      { chain: 'Chick-fil-A', offer: 'Day 9: Buy a milkshake, get FREE medium fry with school ID, 2–5 PM', terms: 'Local store promo only', status: 'local', note: 'Bensalem, PA location only' },
      { chain: 'Chick-fil-A', offer: 'Kids eat FREE with adult meal purchase', terms: 'Lakewood location only', status: 'local', note: 'Lakewood, CA location only' },
      { chain: 'Chick-fil-A', offer: 'FREE medium fry, 2–5 PM (mention the post)', terms: 'Trexlertown location only', status: 'local', note: 'Trexlertown, PA location only' },
    ],
  },
  {
    day: 11, weekday: 'Fri', deals: [
      { chain: 'Kwik Trip / Kwik Star', offer: 'FREE Funyuns Original or Hot 2 oz', terms: KWIK, status: 'confirmed' },
      { chain: "Casey's", offer: 'FREE Medium Fountain drink', terms: CASEYS, status: 'calendar' },
      { chain: '7-Eleven', offer: 'FREE Rockstar Original + Punched Fruit Punch energy drinks (Gold Pass advent calendar)', terms: 'Gold Pass; free item with 7NOW delivery order $20+; limit 1/order', status: 'confirmed' },
      { chain: "Dunkin'", offer: 'FREE Classic Donut with any beverage purchase (Free Donut Friday)', terms: "Dunkin' Rewards; same terms as Dec 4", status: 'confirmed' },
      { chain: 'Chick-fil-A', offer: 'Day 10: Wear ugly Christmas sweater for FREE dessert (DOC Card)', terms: 'Local store promo only', status: 'local', note: 'Bensalem, PA location only' },
      { chain: 'Chick-fil-A', offer: 'BOGO meal — bring a friend', terms: 'Lakewood location only', status: 'local', note: 'Lakewood, CA location only' },
      { chain: 'Chick-fil-A', offer: 'FREE hash brown, 7:30–10 AM (mention the post)', terms: 'Trexlertown location only', status: 'local', note: 'Trexlertown, PA location only' },
    ],
  },
  {
    day: 12, weekday: 'Sat', deals: [
      { chain: 'Kwik Trip / Kwik Star', offer: 'FREE Gatorade 24–28 fl oz OR Gatorlyte 20 fl oz', terms: KWIK, status: 'confirmed' },
      { chain: "Casey's", offer: 'FREE Mini Donuts', terms: CASEYS, status: 'calendar' },
      { chain: 'Chick-fil-A', offer: 'Day 11: FREE gallon of tea with medium nugget tray purchase', terms: 'Local store promo only', status: 'local', note: 'Bensalem, PA location only' },
      { chain: 'Chick-fil-A', offer: 'FREE cookie, 2–5 PM (mention the post)', terms: 'Trexlertown location only', status: 'local', note: 'Trexlertown, PA location only' },
    ],
  },
  {
    day: 13, weekday: 'Sun', deals: [
      { chain: 'Kwik Trip / Kwik Star', offer: 'FREE ZenWTR 700 ml or 1 L', terms: KWIK, status: 'confirmed' },
      { chain: "Casey's", offer: 'FREE Sour Patch Kids King Size', terms: CASEYS, status: 'calendar' },
      { chain: 'Dairy Queen', offer: '$3 Medium Blizzard Treat', terms: 'Lynn DQ locations only', status: 'local', note: 'Lynn DQ, PA locations only' },
    ],
  },
  {
    day: 14, weekday: 'Mon', deals: [
      { chain: 'Kwik Trip / Kwik Star', offer: 'FREE Mojo Energy Pouch', terms: KWIK, status: 'confirmed' },
      { chain: "Casey's", offer: 'FREE Small Coffee', terms: CASEYS, status: 'calendar' },
      { chain: "Dunkin'", offer: 'FREE medium Signature Latte with qualifying purchase, 2–6 PM local', terms: "Dunkin' Rewards; in-store or app", status: 'single-source', note: 'Single source (deal blog) — not confirmed by Dunkin’' },
      { chain: 'Dash In', offer: '12 Days of Dash In Rewards begins (runs Dec 14–25; different surprise offer daily for Rewards members + 12¢/gal off fuel throughout)', terms: 'Dash In Rewards; highlights: $3 cheesesteaks, $5 10-pc wings, $5 Best Splash In car washes', status: 'confirmed', note: 'Mid-Atlantic chain (MD / VA / DC area)' },
      { chain: 'Chick-fil-A', offer: 'Day 12: FREE CFA Sandwich with $10+ mobile order, 11 AM–2 PM', terms: 'Local store promo only', status: 'local', note: 'Bensalem, PA location only' },
      { chain: 'Chick-fil-A', offer: 'FREE any shake, 2–5 PM (mention the post)', terms: 'Trexlertown location only', status: 'local', note: 'Trexlertown, PA location only' },
      { chain: 'Chick-fil-A', offer: 'FREE Mystery Breakfast — check Chick-fil-A app each morning (runs Dec 14–18)', terms: 'Lakewood location only; app reward', status: 'local', note: 'Lakewood, CA location only' },
    ],
  },
  {
    day: 15, weekday: 'Tue', deals: [
      { chain: 'Kwik Trip / Kwik Star', offer: 'FREE BareBells Protein Bar', terms: KWIK, status: 'confirmed' },
      { chain: "Casey's", offer: "FREE Casey's Sparkling Water", terms: CASEYS, status: 'calendar' },
      { chain: 'Dash In', offer: '12 Days of Dash In Rewards — daily surprise offer', terms: 'Dash In Rewards', status: 'surprise', note: 'Daily offer revealed in-app; Mid-Atlantic (MD / VA / DC)' },
      { chain: 'Chick-fil-A', offer: 'FREE Chicken Biscuit, 7:30–10 AM (mention the post)', terms: 'Trexlertown location only', status: 'local', note: 'Trexlertown, PA location only' },
      { chain: "Arby's", offer: 'FREE 4-pc Mozzarella Sticks with $1+ purchase — approx. last day (listed "12 days left" on Dec 3)', terms: "Arby's Rewards; sign up free; online or in-store", status: 'single-source', note: 'End date is approximate — listed as “12 days left” on Dec 3' },
    ],
  },
  {
    day: 16, weekday: 'Wed', deals: [
      { chain: 'Kwik Trip / Kwik Star', offer: 'FREE Nature Valley Granola Bar', terms: KWIK, status: 'confirmed' },
      { chain: "Casey's", offer: 'FREE Trident Gum single', terms: CASEYS, status: 'calendar' },
      { chain: 'Dash In', offer: '12 Days of Dash In Rewards — daily surprise offer', terms: 'Dash In Rewards', status: 'surprise', note: 'Daily offer revealed in-app; Mid-Atlantic (MD / VA / DC)' },
      { chain: 'Chick-fil-A', offer: 'FREE 2-ct Strips, 2–5 PM (mention the post)', terms: 'Trexlertown location only', status: 'local', note: 'Trexlertown, PA location only' },
    ],
  },
  {
    day: 17, weekday: 'Thu', deals: [
      { chain: 'Kwik Trip / Kwik Star', offer: 'FREE Country Fresh Meat & Cheese 3–3.5 oz', terms: KWIK, status: 'confirmed' },
      { chain: "Casey's", offer: 'FREE Electrolit', terms: CASEYS, status: 'calendar' },
      { chain: 'Sonic', offer: '$1.49 Mozzarella Sticks (4-pc)', terms: 'No app needed per source', status: 'confirmed' },
      { chain: 'Dash In', offer: '12 Days of Dash In Rewards — daily surprise offer', terms: 'Dash In Rewards', status: 'surprise', note: 'Daily offer revealed in-app; Mid-Atlantic (MD / VA / DC)' },
      { chain: 'Starbucks', offer: 'Merry Berry Frappuccino launches (white chocolate mocha sauce, strawberry puree, raspberry syrup, whipped cream, vanilla red bow cookie)', terms: 'Limited time; price not announced', status: 'confirmed' },
      { chain: 'Chick-fil-A', offer: 'FREE hash brown, 7:30–10 AM (mention the post)', terms: 'Trexlertown location only', status: 'local', note: 'Trexlertown, PA location only' },
      { chain: '7-Eleven', offer: '$1.25 select snacks begin (7-Select chocolate bars, Rice Krispies Treats, Quaker Chewy Bars) — runs Dec 17–30', terms: 'In-store; plus tax', status: 'confirmed' },
    ],
  },
  {
    day: 18, weekday: 'Fri', deals: [
      { chain: 'Kwik Trip / Kwik Star', offer: 'FREE Liquid Death', terms: KWIK, status: 'confirmed' },
      { chain: "Casey's", offer: 'FREE Hi-Chew Stick', terms: CASEYS, status: 'calendar' },
      { chain: 'Dash In', offer: '12 Days of Dash In Rewards — daily surprise offer', terms: 'Dash In Rewards', status: 'surprise', note: 'Daily offer revealed in-app; Mid-Atlantic (MD / VA / DC)' },
      { chain: "Dunkin'", offer: 'FREE limited-edition holiday tote with purchase of half a dozen donuts or more', terms: "Dunkin' Rewards; limited quantities", status: 'single-source', note: 'Single source (deal blog) — not confirmed by Dunkin’' },
      { chain: 'Chick-fil-A', offer: 'FREE Mystery Breakfast ends (Dec 14–18 run)', terms: 'Lakewood location only; app reward', status: 'local', note: 'Lakewood, CA location only' },
    ],
  },
  {
    day: 19, weekday: 'Sat', deals: [
      { chain: 'Kwik Trip / Kwik Star', offer: 'FREE MTN DEW, PEPSI, or Starry 20 fl oz', terms: KWIK, status: 'confirmed' },
      { chain: "Casey's", offer: 'FREE Planters Nuts', terms: CASEYS, status: 'calendar' },
      { chain: 'Dash In', offer: '12 Days of Dash In Rewards — daily surprise offer', terms: 'Dash In Rewards', status: 'surprise', note: 'Daily offer revealed in-app; Mid-Atlantic (MD / VA / DC)' },
    ],
  },
  {
    day: 20, weekday: 'Sun', deals: [
      { chain: 'Kwik Trip / Kwik Star', offer: 'FREE Liquid I.V.', terms: KWIK, status: 'confirmed' },
      { chain: "Casey's", offer: "FREE Casey's Meat Stick", terms: CASEYS, status: 'calendar' },
      { chain: 'Dash In', offer: '12 Days of Dash In Rewards — daily surprise offer', terms: 'Dash In Rewards', status: 'surprise', note: 'Daily offer revealed in-app; Mid-Atlantic (MD / VA / DC)' },
      { chain: "Dunkin'", offer: '4X points on app orders', terms: "Dunkin' Rewards", status: 'single-source', note: 'Single source (deal graphic) — not confirmed by Dunkin’' },
    ],
  },
  {
    day: 21, weekday: 'Mon', deals: [
      { chain: 'Kwik Trip / Kwik Star', offer: 'FREE The Kwikery Muffin', terms: KWIK, status: 'confirmed' },
      { chain: "Casey's", offer: "FREE BUBBL'R", terms: CASEYS, status: 'calendar' },
      { chain: 'Dash In', offer: '12 Days of Dash In Rewards — daily surprise offer', terms: 'Dash In Rewards', status: 'surprise', note: 'Daily offer revealed in-app; Mid-Atlantic (MD / VA / DC)' },
      { chain: "Dunkin'", offer: 'FREE Classic Donut with any beverage purchase', terms: "Dunkin' Rewards", status: 'single-source', note: 'Unconfirmed — Dec 21 is a Monday, and Dunkin’s official release only lists Nov 27, Dec 4, Dec 11 Free Donut Fridays' },
      { chain: 'Chick-fil-A', offer: 'FREE Cow Plush with $25 purchase', terms: 'Lakewood location only', status: 'local', note: 'Lakewood, CA location only' },
    ],
  },
  {
    day: 22, weekday: 'Tue', deals: [
      { chain: 'Kwik Trip / Kwik Star', offer: 'FREE Sour Patch Kids King Size', terms: KWIK, status: 'confirmed' },
      { chain: "Casey's", offer: 'FREE Neuro Gum', terms: CASEYS, status: 'calendar' },
      { chain: 'Sonic', offer: '99¢ Corn Dogs', terms: 'No app needed per source', status: 'confirmed' },
      { chain: 'Dash In', offer: '12 Days of Dash In Rewards — daily surprise offer', terms: 'Dash In Rewards', status: 'surprise', note: 'Daily offer revealed in-app; Mid-Atlantic (MD / VA / DC)' },
      { chain: 'Dairy Queen', offer: '$1 Medium Cone (listed as $1 Small Cone in the Somerset variant — same day, different franchisee price)', terms: 'Lynn DQ locations only', status: 'local', note: 'Lynn DQ, PA locations only' },
      { chain: "Dunkin'", offer: '3X points on bulk donuts / Munchkins', terms: "Dunkin' Rewards", status: 'single-source', note: 'Single source (deal graphic) — not confirmed by Dunkin’' },
      { chain: 'Chick-fil-A', offer: 'Santa Hat Arts & Crafts, 5–7 PM (event, not a food deal)', terms: 'Lakewood location only', status: 'local', note: 'Lakewood, CA location only' },
    ],
  },
  {
    day: 23, weekday: 'Wed', deals: [
      { chain: 'Kwik Trip / Kwik Star', offer: 'FREE Rip Van Wafels 1.16 oz', terms: KWIK, status: 'confirmed' },
      { chain: "Casey's", offer: 'FREE Lindt Truffle Bar', terms: CASEYS, status: 'calendar' },
      { chain: 'Dash In', offer: '12 Days of Dash In Rewards — daily surprise offer', terms: 'Dash In Rewards', status: 'surprise', note: 'Daily offer revealed in-app; Mid-Atlantic (MD / VA / DC)' },
      { chain: "Dunkin'", offer: '100 bonus points on espresso', terms: "Dunkin' Rewards", status: 'single-source', note: 'Single source (deal graphic) — not confirmed by Dunkin’' },
      { chain: 'Chick-fil-A', offer: 'Wear Santa hat for FREE dessert', terms: 'Lakewood location only', status: 'local', note: 'Lakewood, CA location only' },
    ],
  },
  {
    day: 24, weekday: 'Thu', deals: [
      { chain: 'Kwik Trip / Kwik Star', offer: 'FREE Twix Share Size', terms: KWIK, status: 'confirmed' },
      { chain: "Casey's", offer: 'FREE Flavored UP Water', terms: CASEYS, status: 'calendar' },
      { chain: '7-Eleven', offer: "FREE pint of Ben & Jerry's (Gold Pass advent calendar)", terms: 'Gold Pass; free item with 7NOW delivery order $20+; limit 1/order', status: 'confirmed' },
      { chain: 'Dash In', offer: '12 Days of Dash In Rewards — daily surprise offer (last day)', terms: 'Dash In Rewards', status: 'surprise', note: 'Daily offer revealed in-app; Mid-Atlantic (MD / VA / DC)' },
      { chain: "Dunkin'", offer: '4X points on donuts / Munchkins', terms: "Dunkin' Rewards", status: 'single-source', note: 'Single source (deal graphic) — not confirmed by Dunkin’' },
      { chain: 'Chick-fil-A', offer: 'Rock ugliest Christmas sweater for FREE sandwich', terms: 'Lakewood location only', status: 'local', note: 'Lakewood, CA location only' },
    ],
  },
  {
    day: 25, weekday: 'Fri', deals: [
      { chain: 'Kwik Trip / Kwik Star', offer: 'FREE Karuba Coffee 16 fl oz OR Big Buddy', terms: KWIK, status: 'confirmed' },
      { chain: "Casey's", offer: "FREE Reese's Tree — “Possible Christmas Day Bonus!”", terms: CASEYS, status: 'calendar', note: 'Bonus not guaranteed — listed as a possible Christmas Day bonus on the published calendar' },
      { chain: '7-Eleven', offer: 'FREE king-size Snickers bar OR Snickers Ice Cream Bar (Gold Pass advent calendar)', terms: 'Gold Pass; free item with 7NOW delivery order $20+; limit 1/order', status: 'confirmed' },
      { chain: 'Dairy Queen', offer: 'No deal — “Merry Christmas!” (stores open until 4 PM)', terms: 'Lynn DQ locations only', status: 'local', note: 'Lynn DQ, PA locations only' },
    ],
  },
];

// Ongoing December programs (not tied to a single day). Same verification rules apply.
export interface OngoingProgram {
  chain: string;
  offer: string;
  dates: string;
  terms: string;
  status: AdventDealStatus;
  note?: string;
}

export const ONGOING_PROGRAMS: OngoingProgram[] = [
  { chain: 'Kwik Trip / Kwik Star', offer: 'Holiday Car Wash Card Sale: 10-count Elite Car Wash Card $85 (reg. $97.50)', dates: 'Dec 1–25', terms: 'In-store', status: 'confirmed' },
  { chain: 'Kwik Trip / Kwik Star', offer: '$1.79 Tornados; $2.99 6-pack Glazers; $24.99 Pan of Bars; 2/$15 Pothole Pizza; 4/$5 Kitchen Cravings Bacon Wrapped Pork Loin; 99¢ Kwikery White Bread (limit 2)', dates: 'Dec 1–14', terms: 'In-app / in-store', status: 'confirmed' },
  { chain: "Casey's", offer: 'Free Frozen Fridays: medium frozen drink, up to 4 per day', dates: 'Fridays in December, select stores', terms: "Casey's Rewards", status: 'confirmed' },
  { chain: '7-Eleven / Speedway / Stripes', offer: '$3 large coffee + bakery item', dates: 'Oct 28, 2026 – Jan 5, 2027', terms: '7Rewards / Speedy Rewards members; plus tax', status: 'confirmed' },
  { chain: '7-Eleven / Speedway / Stripes', offer: '2 for $6 7-Select Iced Cappuccinos (incl. new Cinnamon Churro)', dates: 'Oct 28, 2026 – Jan 5, 2027', terms: '7Rewards / Speedy Rewards members', status: 'confirmed' },
  { chain: '7-Eleven / Speedway / Stripes', offer: '2x 12 oz Red Bull Winter Edition for $6.50', dates: 'Oct 28, 2026 – Jan 5, 2027', terms: 'In-store', status: 'confirmed' },
  { chain: '7-Eleven', offer: 'Gold Pass digital advent calendar: a different FREE item daily with 7NOW delivery orders of $20+', dates: 'Dec 1–25', terms: 'Gold Pass only ($9.95/mo; free trial counts); limit 1/order; delivery area limited; most days are surprise items revealed in-app', status: 'confirmed', note: 'Only Dec 2, 11, 24, 25 items are named in sources — the rest are in-app surprises' },
  { chain: 'Circle K', offer: '“31 Days of Circle K” — daily scratch-to-win in the app: instant prizes (65,000 free medium hot coffees, 50,000 free roller grill items, 27,500 free spring waters, 10,000 free car washes, 10,000 free nuts, 5,000 $10 gift cards, 5,000 free chips, 5,000 free popcorn, Polar Pop, Red Bull, Coca-Cola) + 5x weekly $5,000 cash prizes + $25,000 grand prize', dates: 'Dec 1–31', terms: 'Free Circle K app; register with phone number; 1 door/day, cannot open past days; redeem instant prizes within 3 days (car wash 5 days) at register by entering phone number', status: 'confirmed', note: 'CHANCE-BASED GAME, not a guaranteed daily deal — most players will not win the daily instant prize' },
  { chain: 'Murphy USA', offer: '“30 Days of Deals” — a different FREE item daily (30th anniversary)', dates: 'Dec 1–30', terms: 'Murphy Drive Rewards app (free); claim in-app daily; no purchase required per deal blogs; 24 hrs only; while supplies last', status: 'confirmed', note: 'Only Dec 2 (string cheese) and Dec 3 (candy bar) items were identified in sources — later days are revealed in-app daily' },
  { chain: 'Maverik', offer: '15¢/gal off fuel when paying with Nitro (up from everyday 10¢); also 25% off fountain & hot beverages, Instant Price Match', dates: 'Nov 23 – Dec 31', terms: 'Nitro (Maverik Adventure Club, free; Nitro is bank-pay, no credit card/fees)', status: 'confirmed', note: 'Fuel discount only — no Maverik advent calendar exists' },
  { chain: "Wendy's", offer: '$3 Frosty Key Tag = FREE Classic Jr. Frosty with any purchase, every visit', dates: 'Tag on sale Nov 16, 2026 – Jan 31, 2027; redeemable Nov 16, 2026 – Dec 31, 2027', terms: '$3 tag (physical or digital in app); 1 free Frosty per transaction/visit; 90% of tag price benefits Dave Thomas Foundation for Adoption', status: 'confirmed' },
  { chain: "Wendy's", offer: 'Holiday Box $11.99 (Dave’s Double or 10-pc nuggets + small fries + small drink + 1 of 4 collectible retro knit hats, blind bag)', dates: 'Launched Nov 16, 2026; through Jan 11, 2027', terms: 'Participating U.S. restaurants', status: 'confirmed' },
  { chain: "Wendy's", offer: "50% off Dave's Single with purchase, promo code FOXBIGNOON, once/week", dates: 'Through Dec 4', terms: "Wendy's Rewards; online or in app", status: 'confirmed' },
  { chain: "Dunkin'", offer: '$6 meal deal (bacon egg & cheese sandwich + hash browns + coffee)', dates: 'All December, through Dec 31', terms: "Dunkin' Rewards / participating stores", status: 'confirmed' },
  { chain: "McDonald's", offer: '$5 off $20 McDelivery order in app; Rewards points redeemable for 14-day Disney+Hulu bundle trial', dates: 'Seasonal, no end date stated', terms: "McDonald's app", status: 'confirmed' },
  { chain: "McDonald's", offer: 'FREE large Fries with first $1+ purchase for new app users', dates: 'Through end of month', terms: 'New app users only, once', status: 'confirmed' },
  { chain: 'Taco Bell', offer: 'Happier Hour: $1 medium drinks / classic Freezes, 2–5 PM daily', dates: 'Ongoing', terms: 'Participating locations', status: 'confirmed' },
  { chain: "Arby's", offer: '2 for $7 mix-and-match sandwiches; Meat & 3 Box $7.99', dates: 'Limited time, no end date given', terms: 'In-store / app', status: 'confirmed' },
];

/** Countdown target: Christmas Day, Dec 25, 2026, local midnight. */
export const CHRISTMAS_2026 = new Date(2026, 11, 25, 0, 0, 0);

export function getAdventDayStatus(day: number, now: Date = new Date()): 'past' | 'today' | 'upcoming' {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayDate = new Date(2026, 11, day);
  if (dayDate.getTime() < today.getTime()) return 'past';
  if (dayDate.getTime() === today.getTime()) return 'today';
  return 'upcoming';
}
