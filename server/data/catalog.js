// The sample catalogue. Every product is paired with a real photograph (see shared/photos.js).
// Names come from the photo's own title or description on Pexels or Unsplash. A real brand and model
// is used only where that title or description names it. Everything else gets a plain name such as
// "Black Backpack" and the brand "Generic", so no brand is ever invented.
// Prices, discounts, ratings and stock are sample figures, not the brands' own.
// To add a product: add one line to the list at the bottom, then restart the server.

export const departments = [
  {
    key: 'mobiles',
    name: 'Mobiles & Tablets',
    tagline: 'Phones, tablets and the power to keep them going.',
    accent: '#2747E8',
    cover: '30930310',
    categories: ['Smartphones', 'Tablets', 'Power Banks'],
  },
  {
    key: 'electronics',
    name: 'Electronics',
    tagline: 'Sound, cameras, computers and smart gadgets.',
    accent: '#FFB400',
    cover: '30428608',
    categories: ['Headphones', 'Earbuds', 'Speakers', 'Smartwatches', 'Cameras', 'Computers', 'Computer Accessories', 'Drones & Security'],
  },
  {
    key: 'fashion',
    name: 'Fashion',
    tagline: 'Footwear, watches, bags and everyday clothing.',
    accent: '#D7263D',
    cover: '5526492',
    categories: ['Footwear', 'Watches', 'Sunglasses', 'Bags & Wallets', 'Clothing', 'Accessories'],
  },
  {
    key: 'home',
    name: 'Home & Kitchen',
    tagline: 'Kettles, coffee, lamps and little comforts.',
    accent: '#0F7B4F',
    cover: '7439756',
    categories: ['Coffee & Tea', 'Kitchen Appliances', 'Drinkware', 'Lighting'],
  },
  {
    key: 'grocery',
    name: 'Grocery',
    tagline: 'Drinks, snacks, spreads and kitchen staples.',
    accent: '#D9480F',
    cover: 'aV7yo29mC5s',
    categories: ['Beverages', 'Snacks & Sweets', 'Breakfast & Spreads', 'Staples & Cooking'],
  },
  {
    key: 'beauty',
    name: 'Beauty',
    tagline: 'Skincare, makeup, fragrance and grooming.',
    accent: '#AE3EC9',
    cover: 'Yh9FrbN5Bts',
    categories: ['Skincare', 'Makeup', 'Fragrance', 'Hair & Grooming'],
  },
  {
    key: 'books',
    name: 'Books & Stationery',
    tagline: 'Books, notebooks, planners and pens.',
    accent: '#0B7285',
    cover: 'LUGuCtvlk1Q',
    categories: ['Books', 'Notebooks & Planners', 'Pens & Pencils'],
  },
  {
    key: 'toys',
    name: 'Toys',
    tagline: 'Blocks, soft toys, puzzles and model cars.',
    accent: '#7048E8',
    cover: 'kn-UmDZQDjM',
    categories: ['Building & Blocks', 'Soft Toys', 'Games & Puzzles', 'Cars & Vehicles'],
  },
  {
    key: 'sports',
    name: 'Sports',
    tagline: 'Balls, bats, rackets and home gym gear.',
    accent: '#5C940D',
    cover: 'qWs_Wa1JrKM',
    categories: ['Team Sports', 'Racquet Sports', 'Gym & Fitness'],
  },
  {
    key: 'furniture',
    name: 'Furniture',
    tagline: 'Chairs, sofas, shelves and decor for the home.',
    accent: '#8D5524',
    cover: 'fZuleEfeA1Q',
    categories: ['Chairs', 'Sofas', 'Tables & Storage', 'Decor'],
  },
];

const blurbs = {
  Smartphones: 'A phone that keeps up with a full day of calls, maps, photos and video.',
  Tablets: 'A bright screen for reading, learning, sketching and streaming on the sofa.',
  'Power Banks': 'Carry extra charge in your bag so your phone is never the reason you cannot call.',
  Headphones: 'Comfortable cushions and clear sound for long listening sessions.',
  Earbuds: 'Small, light and always ready, with a charging case for the trip home.',
  Speakers: 'Fill a room, a balcony or a picnic with music, no wires needed.',
  Smartwatches: 'Notifications, workouts and sleep on your wrist, with a screen that is easy to read.',
  Cameras: 'Sharp pictures and steady video, whether it is a festival, a trip or a family lunch.',
  Computers: 'Light enough for the commute, quick enough for the whole workday.',
  'Computer Accessories': 'The small upgrades that make a desk comfortable to work at.',
  'Drones & Security': 'Keep an eye on what matters, from the air or from the front door.',
  Footwear: 'Made to be worn all day, with a fit that feels right from the first step.',
  Watches: 'A watch that looks sharp at work and at weddings alike.',
  Sunglasses: 'Cut the glare and finish the outfit.',
  'Bags & Wallets': 'Roomy, sturdy and easy to carry from the morning bus to the evening out.',
  Clothing: 'Soft, well-cut and easy to wear on repeat.',
  Accessories: 'The finishing touch that pulls an outfit together.',
  'Coffee & Tea': 'Start the morning with a proper cup, whether it is espresso, filter coffee or hot water for tea.',
  'Kitchen Appliances': 'Makes everyday cooking quicker and tidier.',
  Drinkware: 'Pour, sip and serve in style.',
  Lighting: 'Warm, steady light for desks, bedsides and reading corners.',
  Beverages: 'Something to sip, for the fridge or the kitchen shelf.',
  'Snacks & Sweets': 'Something to nibble between meals, on a trip or with friends.',
  'Breakfast & Spreads': 'Makes toast, bread and breakfast a little more fun.',
  'Staples & Cooking': 'Pantry basics for everyday home cooking.',
  Skincare: 'Everyday care for skin that feels soft and looks fresh.',
  Makeup: 'Add colour and finish a look in minutes.',
  Fragrance: 'A scent for the office, for weddings and everything in between.',
  'Hair & Grooming': 'Keep hair neat and fresh with simple everyday care.',
  Books: 'Pick up something to read on the commute, at the weekend or on a long train ride.',
  'Notebooks & Planners': 'A place for notes, lists, sketches and plans.',
  'Pens & Pencils': 'Write, sketch and colour with tools that feel good in the hand.',
  'Building & Blocks': 'Build it, knock it down and build it again.',
  'Soft Toys': 'Soft and huggable, from first birthdays to bedtime.',
  'Games & Puzzles': 'Screen-free fun for one player or the whole family.',
  'Cars & Vehicles': 'Roll, race, collect and display.',
  'Team Sports': 'Gear for weekend matches and evening games in the park.',
  'Racquet Sports': 'Rackets for the court, the lawn or the street.',
  'Gym & Fitness': 'Simple equipment for working out at home.',
  Chairs: 'A seat for the desk, the dining table or a quiet corner.',
  Sofas: 'A comfortable place to sit, talk and put your feet up.',
  'Tables & Storage': 'Furniture for meals, books and everything you want within reach.',
  Decor: 'Small touches that make a room feel like yours.',
};

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

// Spread `count` ratings over 1 to 5 stars so that the average comes out at `mean`.
function distribution(mean, count) {
  let lo = -2;
  let hi = 4;
  let weights = [];
  for (let step = 0; step < 30; step++) {
    const mid = (lo + hi) / 2;
    weights = [1, 2, 3, 4, 5].map((s) => Math.exp(mid * s));
    const total = weights.reduce((a, b) => a + b, 0);
    const avg = weights.reduce((a, w, i) => a + w * (i + 1), 0) / total;
    if (avg < mean) lo = mid;
    else hi = mid;
  }
  const total = weights.reduce((a, b) => a + b, 0);
  const counts = weights.map((w) => Math.round((w / total) * count));
  return counts.reverse(); // index 0 = five stars
}

const base = new Date('2026-11-01T00:00:00Z').getTime();
const deptByKey = Object.fromEntries(departments.map((d) => [d.key, d]));
const used = new Set();

function make(dept, category, name, brand, price, mrp, photos, highlights, opts = {}) {
  let slug = slugify(name);
  while (used.has(slug)) slug += '-2';
  used.add(slug);
  const h = hash(slug);
  const rating = opts.rating ?? Math.round((3.7 + (h % 9) / 10) * 10) / 10;
  const ratingCount = opts.count ?? 120 + ((h >>> 3) % 5200);
  const stock = opts.stock ?? (h % 11 === 0 ? 3 + (h % 5) : 20 + (h % 90));
  const discountPct = Math.round(((mrp - price) / mrp) * 100);
  const gallery = Array.isArray(photos) ? photos : [photos];
  const d = deptByKey[dept];
  // Say "from <brand>" only when the name does not already carry it.
  const intro = brand === 'Generic' || name.toLowerCase().includes(brand.toLowerCase()) ? name : `${name} from ${brand}`;
  return {
    slug,
    name,
    brand,
    department: dept,
    departmentName: d.name,
    category,
    price,
    mrp,
    discountPct,
    rating,
    ratingCount,
    ratingDist: distribution(rating, ratingCount),
    stock,
    sold: (h >>> 5) % 900,
    popularity: Math.round((ratingCount * rating) / 10 + (h % 100)),
    photo: gallery[0],
    photos: gallery,
    highlights,
    description: `${intro}. ${blurbs[category] ?? ''} ${highlights[0]}.`.replace(/\s+/g, ' ').trim(),
    specs: [
      { k: 'Brand', v: brand },
      { k: 'Category', v: category },
      { k: 'Warranty', v: '1 year, sample policy' },
      { k: 'Returns', v: '7 days, sample policy' },
    ],
    tags: [category, d.name, brand, ...(opts.tags ?? [])],
    deal: discountPct >= 40,
    featured: !!opts.featured,
    createdAt: new Date(base - (h % 90) * 86400000).toISOString(),
  };
}

const M = 'mobiles';
const E = 'electronics';
const F = 'fashion';
const H = 'home';
const GR = 'grocery';
const BE = 'beauty';
const BK = 'books';
const TY = 'toys';
const SP = 'sports';
const FU = 'furniture';

// make(department, category, name, brand, price, mrp, photo or photos, [3 highlights], options)
// Highlights are kept to things that are true of every model the name could mean.
export const products = [
  // Mobiles and tablets
  make(M, 'Smartphones', 'Apple iPhone 15 Pro', 'Apple', 119900, 134900, '19060954', ['6.1-inch Super Retina XDR display', 'A17 Pro chip', 'Titanium body with a USB-C port'], { featured: true }),
  make(M, 'Smartphones', 'Apple iPhone 15 Pro Max, Natural Titanium', 'Apple', 144900, 159900, '18525574', ['6.7-inch Super Retina XDR display', '5x telephoto camera', 'Natural Titanium finish']),
  make(M, 'Smartphones', 'Apple iPhone 14 Pro Max', 'Apple', 99900, 129900, '16004744', ['6.7-inch Super Retina XDR display', '48 MP main camera', 'Dynamic Island']),
  make(M, 'Smartphones', 'Samsung Galaxy S25 Ultra', 'Samsung', 109999, 129999, '30466731', ['6.9-inch Dynamic AMOLED 2X display', '200 MP main camera', 'Built-in S Pen'], { featured: true }),
  make(M, 'Smartphones', 'Samsung Galaxy S22', 'Samsung', 39999, 72999, '13780425', ['6.1-inch Dynamic AMOLED 2X display', '120 Hz smooth scrolling', 'Triple rear camera']),
  make(M, 'Smartphones', 'Touchscreen Smartphone', 'Generic', 12999, 19999, '30930310', ['Touchscreen display', 'Front and rear cameras', 'Slim body']),
  make(M, 'Tablets', 'Apple iPad with Apple Pencil', 'Apple', 39900, 44900, '16150335', ['Works with Apple Pencil', 'Bright Retina display', 'Runs iPadOS']),
  make(M, 'Tablets', 'Digital Tablet', 'Generic', 8999, 14999, '8533349', ['Large touchscreen', 'Slim, light body', 'Good for reading and video']),
  make(M, 'Power Banks', 'Ambrane Power Bank, Black', 'Ambrane', 1299, 2499, '8137314', ['Pocket-friendly size', 'Charges phones and other USB devices', 'Black finish']),

  // Electronics
  make(E, 'Headphones', 'Sony Headphones, Black', 'Sony', 4990, 8990, '33481395', ['Cushioned ear cups', 'Adjustable headband', 'Black finish'], { featured: true }),
  make(E, 'Headphones', 'Sony Headphones, White and Pink', 'Sony', 3990, 6990, '7333176', ['White and pink finish', 'Cushioned ear cups', 'Adjustable headband']),
  make(E, 'Headphones', 'Bose QuietComfort 45, White', 'Bose', 24990, 32900, '17664053', ['Noise-cancelling Bluetooth headphones', 'Up to 24 hours of battery life', 'Quiet and Aware listening modes'], { featured: true }),
  make(E, 'Headphones', 'Vintage Brown Headphones', 'Generic', 1999, 3999, '30428608', ['Retro brown finish', 'Padded ear cups', 'Adjustable headband'], { featured: true }),
  make(E, 'Headphones', 'Black and Silver Headphones', 'Generic', 1499, 2999, '12266868', ['Black and silver finish', 'Padded ear cups', 'Adjustable headband'], { featured: true }),
  make(E, 'Earbuds', 'Apple AirPods', 'Apple', 11900, 12900, '16149965', ['Charging case included', 'Pairs easily with iPhone, iPad and Mac', 'Built-in microphone for calls']),
  make(E, 'Earbuds', 'Apple AirPods Pro', 'Apple', 21900, 26900, '13034999', ['Active Noise Cancellation', 'Transparency mode', 'Wireless charging case'], { featured: true }),
  make(E, 'Speakers', 'JBL Flip 6 Portable Bluetooth Speaker', 'JBL', 9999, 11999, '27129211', ['Waterproof and dustproof (IP67)', 'Up to 12 hours of playtime', 'PartyBoost pairing with other speakers'], { featured: true }),
  make(E, 'Speakers', 'JBL Portable Bluetooth Speaker', 'JBL', 3999, 5999, '4917455', ['Wireless Bluetooth streaming', 'Rechargeable battery', 'Easy to carry from room to room']),
  make(E, 'Speakers', 'JBL Wireless Speaker, Teal', 'JBL', 2999, 4999, '11031429', ['Teal finish', 'Wireless Bluetooth streaming', 'Rechargeable battery']),
  make(E, 'Speakers', 'Portable Speaker', 'Generic', 1799, 2999, '7772558', ['Compact, portable body', 'Textured exterior', 'Easy to carry']),
  make(E, 'Smartwatches', 'Apple Watch, Silver with Black Sport Band', 'Apple', 34900, 41900, '5081420', ['Heart rate and activity tracking', 'Notifications from your iPhone', 'Water resistant'], { featured: true }),
  make(E, 'Smartwatches', 'Black Smartwatch', 'Generic', 2499, 5999, '3646165', ['Black finish', 'Touchscreen display', 'Comfortable strap']),
  make(E, 'Cameras', 'Canon EOS 3000 Camera', 'Canon', 24990, 31990, '6837904', ['Interchangeable-lens SLR body', 'Optical viewfinder', 'Black and silver finish']),
  make(E, 'Cameras', 'Sony Alpha 7 Mirrorless Camera', 'Sony', 109990, 129990, '37668073', ['Full-frame sensor', 'Interchangeable lenses', 'Electronic viewfinder'], { featured: true }),
  make(E, 'Cameras', 'GoPro Hero 4 Action Camera', 'GoPro', 8999, 14999, '92723', ['Compact action camera', 'Wi-Fi and Bluetooth connectivity', 'Waterproof with the included housing']),
  make(E, 'Cameras', 'DSLR Camera with Lens', 'Generic', 21999, 29999, '6891485', ['DSLR body with a lens fitted', 'Optical viewfinder', 'Neck strap']),
  make(E, 'Computers', 'Apple MacBook Air', 'Apple', 94900, 99900, '812264', ['Thin, light aluminium body', 'Backlit keyboard', 'Runs macOS'], { featured: true }),
  make(E, 'Computers', 'Slim Laptop', 'Generic', 38999, 54999, '10655906', ['Slim, light body', 'Full keyboard and trackpad', 'Easy to carry in a bag']),
  make(E, 'Computer Accessories', 'Logitech MX Master 3 Wireless Mouse', 'Logitech', 7495, 9995, '7151694', ['Bluetooth and USB receiver connection', 'Easy-Switch between up to three devices', 'Sculpted, comfortable grip']),
  make(E, 'Computer Accessories', 'Apple Magic Keyboard', 'Apple', 9500, 10900, '9097374', ['Wireless Bluetooth keyboard', 'Rechargeable battery', 'Slim, low-profile keys']),
  make(E, 'Computer Accessories', 'White Keyboard', 'Generic', 1299, 1999, '18114576', ['White finish', 'Clean, simple design', 'Comfortable typing']),
  make(E, 'Computer Accessories', 'Gaming Keyboard, White and Red', 'Generic', 2499, 3999, '13094372', ['Built for gaming', 'White and red colours', 'Raised, easy-to-find keys']),
  make(E, 'Computer Accessories', 'Drawing Tablet with Stylus, Black', 'Generic', 3299, 4999, '7987849', ['Comes with a stylus', 'Slim black body', 'For sketching and note-taking']),
  make(E, 'Drones & Security', 'DJI Mavic Drone', 'DJI', 74990, 89990, '9182739', ['Folding arms for easy carrying', 'Camera on a stabilised gimbal', 'Remote-controlled flight']),
  make(E, 'Drones & Security', 'DJI Mini 2 Drone', 'DJI', 39990, 49990, '13456575', ['Folds small and weighs under 250 g', '4K video camera', '3-axis gimbal'], { featured: true }),
  make(E, 'Drones & Security', 'Foldable Drone, White and Black', 'Generic', 6999, 12999, '3945684', ['Folding arms', 'White and black body', 'Four-propeller quadcopter']),
  make(E, 'Drones & Security', 'Smart Home Security Camera', 'Generic', 1999, 3499, '24347621', ['Smart home camera', 'Compact body', 'Easy to place on a shelf or wall']),

  // Fashion
  make(F, 'Footwear', 'Nike Air Force 1', 'Nike', 8495, 9495, '9853355', ['Classic low-top design', 'Nike Air cushioning', 'Durable rubber cupsole'], { featured: true }),
  make(F, 'Footwear', 'Adidas Superstar Sneakers', 'Adidas', 8999, 9999, '18368102', ['Classic shell-toe design', 'Three-stripe styling', 'Rubber cupsole']),
  make(F, 'Footwear', 'Converse All Star Move Hi Sneakers', 'Converse', 5499, 6499, '27971672', ['High-top, lace-up fit', 'Platform sole', 'Converse All Star styling']),
  make(F, 'Footwear', 'Converse Sneakers, White', 'Converse', 4999, 5999, '18188521', ['White finish', 'Converse logo at the heel', 'Lace-up fit']),
  make(F, 'Footwear', 'Puma Low-Top Sneakers, Black', 'Puma', 4499, 6999, '2057318', ['Black low-top design', 'Puma branding', 'Lace-up fit']),
  make(F, 'Footwear', 'Grey Sneakers', 'Generic', 1799, 2999, '5526492', ['Grey, everyday colour', 'Lace-up fit', 'Rubber sole'], { featured: true }),
  make(F, 'Footwear', 'White Athletic Shoes with Black Stripes', 'Generic', 2299, 3999, '33378887', ['White with black stripes', 'Running-style shoe', 'Lace-up fit']),
  make(F, 'Footwear', 'Black Formal Shoes', 'Generic', 2499, 3999, '15557047', ['Classic black leather look', 'Lace-up fit', 'Made for the office and weddings']),
  make(F, 'Footwear', 'Brown Leather Shoes', 'Generic', 2799, 4499, '15059774', ['Brown leather', 'Lace-up oxford style', 'Smart enough for the office']),
  make(F, 'Watches', 'Casio F-91W Digital Watch', 'Casio', 1195, 1495, '39102103', ['Alarm, stopwatch and LED light', 'Splash resistant', 'Lightweight resin strap'], { featured: true }),
  make(F, 'Watches', 'Casio Silver Wristwatch', 'Casio', 3295, 4995, '9413426', ['Silver-tone case', 'Easy-to-read display', 'Made for everyday wear']),
  make(F, 'Watches', 'Fossil Round Analog Watch, Gold-Tone', 'Fossil', 6995, 9995, '3419331', ['Round gold-tone case', 'Analog dial', 'Everyday dress watch']),
  make(F, 'Watches', 'Fossil Black Chronograph Watch', 'Fossil', 8995, 12995, '4801853', ['Chronograph dials', 'Black finish', 'Analog display']),
  make(F, 'Watches', 'Black and White Wristwatch', 'Generic', 2999, 5499, '20197656', ['Black and white dial', 'Analog display', 'Made for everyday wear'], { featured: true }),
  make(F, 'Watches', "Men's Wristwatch, Black", 'Generic', 3499, 6499, '16739804', ['Black case with a metallic dial', 'Analog display', 'Strap made for daily wear']),
  make(F, 'Sunglasses', 'Ray-Ban Sunglasses', 'Ray-Ban', 8990, 10990, '7858515', ['UV-protective lenses', 'Classic Ray-Ban frame', 'Lightweight and comfortable'], { featured: true }),
  make(F, 'Sunglasses', 'Black Sunglasses', 'Generic', 699, 1499, '8360292', ['Black frame', 'Tinted lenses', 'Lightweight']),
  make(F, 'Bags & Wallets', 'Blue and Tan Tote Bags', 'Generic', 1499, 2499, '36367488', ['Blue and tan colours', 'Roomy tote shape', 'Handles for hand or shoulder']),
  make(F, 'Bags & Wallets', 'Leather Handbags', 'Generic', 1999, 3299, '22434759', ['Leather handbags', 'Structured shape', 'Top handles']),
  make(F, 'Bags & Wallets', 'Brown and Black Handbags', 'Generic', 2499, 3999, '27046143', ['Brown and black colours', 'Textured finish', 'Structured shape']),
  make(F, 'Bags & Wallets', 'Leather Wallet, Brown', 'Generic', 699, 1199, '27467367', ['Leather wallet', 'Slim, minimalist design', 'Card and note slots']),
  make(F, 'Bags & Wallets', 'Black Backpack', 'Generic', 1299, 2199, '3731256', ['Simple black design', 'Top handle and shoulder straps', 'Zip closure']),
  make(F, 'Clothing', "Levi's Denim Jeans", "Levi's", 2799, 3999, '5729403', ['Classic five-pocket styling', 'Hard-wearing denim', 'Everyday fit']),
  make(F, 'Clothing', 'Blue Denim Jeans', 'Generic', 1499, 2799, '13976002', ['Blue denim', 'Button detailing', 'Five-pocket styling']),
  make(F, 'Clothing', 'Brown Hoodie', 'Generic', 1299, 2199, '6786666', ['Brown colour', 'Hooded top', 'Comfortable everyday fit']),
  make(F, 'Accessories', 'Mesh Baseball Cap', 'Generic', 399, 799, '26956136', ['Breathable mesh back', 'Green brim with a patch', 'Adjustable fit']),
  make(F, 'Accessories', 'Set of Leather Belts', 'Generic', 899, 1599, '31959216', ['A set of belts', 'Leather belts', 'Buckle closure']),

  // Home and kitchen
  make(H, 'Coffee & Tea', 'Nespresso Coffee Machine', 'Nespresso', 12990, 16990, '36983004', ['Brews from Nespresso capsules', 'Modern, compact design', 'One-touch brewing'], { featured: true }),
  make(H, 'Coffee & Tea', 'Nespresso Coffee Capsules', 'Nespresso', 899, 1199, '15631162', ['Capsules for Nespresso machines', 'One capsule makes one serving', 'Comes in a box']),
  make(H, 'Coffee & Tea', 'Espresso Coffee Machine', 'Generic', 7999, 12499, '38274449', ['Makes espresso at home', 'Sleek, modern body', 'Fits on a kitchen counter']),
  make(H, 'Coffee & Tea', 'Silver and Black Coffee Machine', 'Generic', 3499, 5499, '6032792', ['Silver and black finish', 'Makes coffee at home', 'Stainless steel look']),
  make(H, 'Coffee & Tea', 'Electric Glass Kettle', 'Generic', 1299, 2199, '10965749', ['Clear glass body', 'See the water boil', 'Electric heating']),
  make(H, 'Kitchen Appliances', 'KitchenAid Stand Mixer, Black and Silver', 'KitchenAid', 42990, 52990, '1450907', ['Stand mixer for batters and doughs', 'Mixing bowl and beater attachments', 'Black and silver finish']),
  make(H, 'Kitchen Appliances', 'KitchenAid Stand Mixer, Yellow', 'KitchenAid', 42990, 52990, '1450903', ['Stand mixer for batters and doughs', 'Mixing bowl and beater attachments', 'Yellow finish']),
  make(H, 'Kitchen Appliances', 'Stainless Steel Pressure Cooker', 'Generic', 1899, 2899, '35041643', ['Stainless steel body', 'Cooks rice, vegetables and curries faster', 'Locking pressure lid']),
  make(H, 'Drinkware', 'Stanley Cup, Pink', 'Stanley', 3295, 3995, '31516324', ['Insulated to keep drinks cold or hot', 'Pink finish', 'Bows in the photo are decoration']),
  make(H, 'Drinkware', 'Stanley Vacuum Bottle', 'Stanley', 2995, 3495, '8330506', ['Vacuum-insulated steel', 'Keeps drinks hot or cold for hours', 'Made for the outdoors']),
  make(H, 'Drinkware', 'White Ceramic Mugs', 'Generic', 499, 899, '6312177', ['Two plain white mugs', 'Ceramic', 'Comfortable handles']),
  make(H, 'Lighting', 'Black Geometric Table Lamp', 'Generic', 1199, 1999, '8263851', ['Geometric black frame', 'Metal construction', 'Table lamp for desks and bedsides']),
  make(H, 'Lighting', 'Table Lamp with Glass Ball', 'Generic', 1599, 2499, '8534172', ['Table lamp for reading', 'Glass ball and book in the photo are props', 'Plain, minimal design']),
  make(H, 'Lighting', 'Black and Silver Table Lamps', 'Generic', 1999, 3299, '7439756', ['Black and silver finish', 'Slim bodies', 'Matching table lamps'], { featured: true }),

  // Grocery
  make(GR, 'Beverages', 'Coca-Cola Can, Red', 'Coca-Cola', 38, 40, 'g1vbQXOy0cI', ['Red can with the Coca-Cola logo', 'Fizzy cola drink', 'Best served chilled']),
  make(GR, 'Beverages', 'Coca-Cola Bottle', 'Coca-Cola', 65, 75, '8-AJzZqlnXQ', ['Coca-Cola in a bottle', 'Fizzy cola drink', 'Best served chilled']),
  make(GR, 'Snacks & Sweets', 'Golden Oreo Cookies', 'Oreo', 85, 110, 'xdZASg5djeA', ['Golden sandwich cookies', 'Creme filling', 'Easy to pack for school or work']),
  make(GR, 'Snacks & Sweets', 'Pringles Chips Tube', 'Pringles', 110, 135, 'OlkVCHbPDao', ['Stacked crisps in a tube', 'Tube comes with a plastic lid', 'Good for sharing']),
  make(GR, 'Breakfast & Spreads', 'Nutella Chocolate Spread', 'Nutella', 349, 429, 'zJ7il5zfAdQ', ['Hazelnut and cocoa spread', 'Spreads on bread, toast and pancakes', 'Comes in a jar'], { featured: true }),
  make(GR, 'Staples & Cooking', 'Instant Noodles, Pack of 3', 'Generic', 45, 75, 'Zo-ngH5XqhY', ['Three packs together', 'Instant noodles that cook in minutes', 'Easy to store in a cupboard']),
  make(GR, 'Staples & Cooking', 'Olive Oil Bottles', 'Generic', 599, 899, 'W1OjZrc7XAo', ['Bottled olive oil', 'For cooking and dressing salads', 'Keep away from direct sunlight']),
  make(GR, 'Breakfast & Spreads', 'Honey Jars', 'Generic', 269, 399, 'aV7yo29mC5s', ['Honey in jars', 'Spread on bread or stir into tea', 'A natural sweetener']),
  make(GR, 'Beverages', 'T2 Five Caramel Brownie Box', 'T2', 599, 799, 'toNsBIX1B-4', ['Boxed tea from T2', 'Caramel brownie flavour', 'Brew a cup at home']),
  make(GR, 'Staples & Cooking', 'Assorted Spices', 'Generic', 269, 449, 'NPrWYa69Mz0', ['A range of spices', 'For curries, rice and snacks', 'Keep sealed to stay fresh']),
  make(GR, 'Snacks & Sweets', 'Chocolate Bars', 'Generic', 119, 165, 'LkL_SShz8as', ['Bars of chocolate', 'A snack or a gift', 'Keep in a cool place']),

  // Beauty
  make(BE, 'Skincare', 'Nivea Body Milk', 'Nivea', 329, 449, '5EIC9E9Strw', ['Body milk lotion', 'Smooth on after a bath', 'For daily skin care']),
  make(BE, 'Skincare', 'Nivea Creme Tin', 'Nivea', 189, 249, 'EbEMX_BIkaA', ['Cream in a round tin', 'For face, hands and body', 'Easy to carry in a bag']),
  make(BE, 'Makeup', 'Red Lipstick', 'Generic', 299, 599, 'Yh9FrbN5Bts', ['Bold red colour', 'Compact and easy to carry', 'For touch-ups through the day'], { featured: true }),
  make(BE, 'Makeup', 'Makeup Brush Set, Pink and Brown', 'Generic', 549, 999, 'xwM61TPMlYk', ['A set of makeup brushes', 'Pink and brown colours', 'Fits in a makeup bag']),
  make(BE, 'Fragrance', 'Bleu de Chanel Perfume', 'Chanel', 9990, 11500, '2b0JeJTEclQ', ['Fragrance from the Bleu de Chanel line', 'Spray bottle', 'Comes in a glass bottle'], { featured: true }),
  make(BE, 'Fragrance', 'Chanel N5 Eau de Parfum', 'Chanel', 11990, 13500, 'potCPE_Cw8A', ['Classic Chanel fragrance', 'Spray bottle', 'Comes in a glass bottle']),
  make(BE, 'Fragrance', 'Black and Gold Perfume Bottle', 'Generic', 899, 1499, '4sKdeIMiFEI', ['Black and gold bottle', 'Spray bottle', 'Fits on a dressing table']),
  make(BE, 'Skincare', 'Dropper Bottle', 'Generic', 449, 699, 'GjJZ5HBl2qQ', ['Bottle with a dropper', 'Easy to measure in drops', 'Small enough to carry']),
  make(BE, 'Hair & Grooming', 'Moisturising Shampoo Bottle', 'Generic', 299, 449, 'K1k8M_bb2bM', ['Moisturising shampoo', 'Comes in a bottle', 'For daily hair wash']),
  make(BE, 'Hair & Grooming', 'Hair Clipper', 'Generic', 999, 1699, 'GPsT7qrkHjw', ['Hand-held hair clipper', 'For home haircuts and trims', 'Easy to clean']),

  // Books and stationery
  make(BK, 'Books', 'Book Stack with Colourful Covers', 'Generic', 899, 1299, 'RCQ3OFg1hQA', ['Several books together', 'Colourful covers', 'Good for gifting']),
  make(BK, 'Books', 'Paperback Books', 'Generic', 449, 699, 'LUGuCtvlk1Q', ['Paperback format', 'Light enough to carry everywhere', 'Easy to read on the commute'], { featured: true }),
  make(BK, 'Notebooks & Planners', 'White Spiral Notebook', 'Generic', 139, 199, '2q_frVRXWfQ', ['White cover', 'Spiral binding', 'Lies flat while you write']),
  make(BK, 'Notebooks & Planners', 'Black Notebook', 'Generic', 199, 349, 'rtuIemEGvRU', ['Black cover', 'For notes, lists and sketches', 'Easy to slip into a bag']),
  make(BK, 'Notebooks & Planners', 'Yearly Planner Notebook, White and Black', 'Generic', 399, 599, 'mexeVPlTB6k', ['White and black cover', 'Planner for the year', 'Room for plans and to-do lists']),
  make(BK, 'Pens & Pencils', 'Gold Fountain Pen', 'Generic', 799, 1299, '8XddFc6NkBY', ['Gold-coloured pen', 'Fountain pen with a nib', 'Writes with ink']),
  make(BK, 'Pens & Pencils', 'Fountain Pen Set in Grey Case', 'Generic', 1399, 2199, 'fW3GPYI4q4s', ['Fountain pens in a grey case', 'The case keeps the pens together', 'Good for gifting']),
  make(BK, 'Pens & Pencils', 'Colour Pencils', 'Generic', 199, 299, 'Fe3xy9C9wow', ['A set of colour pencils', 'Many shades in one pack', 'For colouring and sketching']),

  // Toys
  make(TY, 'Building & Blocks', 'LEGO Building Blocks, Yellow Red Blue and Green', 'LEGO', 1499, 1999, 'kn-UmDZQDjM', ['Interlocking bricks', 'Yellow, red, blue and green', 'Build, take apart and build again'], { featured: true }),
  make(TY, 'Building & Blocks', 'Colourful Wooden Building Blocks', 'Generic', 649, 999, 'DJSJVSTOHp0', ['Wooden blocks', 'Bright colours', 'Stack, sort and build']),
  make(TY, 'Cars & Vehicles', 'Wooden Alphabet Train', 'Generic', 799, 1299, 'ijSX7T_JDwQ', ['Wooden toy train', 'Alphabet letters on the carriages', 'Helps little ones learn letters']),
  make(TY, 'Soft Toys', 'Fluffy Brown Teddy Bear', 'Generic', 549, 899, 'bDlIr4OCqS0', ['Fluffy brown fur', 'Soft, cuddly teddy bear', 'Sits up on a bed or shelf']),
  make(TY, 'Soft Toys', 'Teddy Bear with Bow Tie', 'Generic', 499, 799, '75IgLbgqRls', ['Teddy bear wearing a bow tie', 'Soft toy', 'Good for gifting']),
  make(TY, 'Games & Puzzles', "Rubik's Cube 3x3", "Rubik's", 399, 599, 'Lvy_S3ELzIs', ['Classic 3x3 twisting puzzle', 'Six faces in six colours', 'Twist until every side matches']),
  make(TY, 'Games & Puzzles', 'Parcheesi Board Game, Vintage Set', 'Generic', 999, 1499, '3WceTBlUoMs', ['Parcheesi board game', 'Board and playing pieces', 'Played in turns with family or friends']),
  make(TY, 'Cars & Vehicles', 'Ferrari Toy Car, Red', 'Ferrari', 899, 1299, 'C09NUA6aM2o', ['Red finish', 'Ferrari toy car', 'For play or display']),
  make(TY, 'Cars & Vehicles', 'Remote Control Drift Car, Orange and Blue', 'Generic', 1699, 2999, '2G9inL8M1VE', ['Remote-controlled car', 'Orange and blue body', 'Built for sliding round corners']),
  make(TY, 'Cars & Vehicles', 'Volkswagen Beetle Coupe Scale Model, White', 'Volkswagen', 1099, 1699, 'p0OlRAAYXLY', ['White scale model', 'Volkswagen Beetle coupe shape', 'For display or collecting']),

  // Sports
  make(SP, 'Team Sports', 'Adidas Football, White and Grey', 'Adidas', 1299, 1999, 'qWs_Wa1JrKM', ['White and grey football', 'Adidas branding', 'Panelled outer cover'], { featured: true }),
  make(SP, 'Team Sports', 'White and Black Football', 'Generic', 649, 999, 'dKCKiC0BQtU', ['White and black panels', 'Football for kickabouts', 'Inflate before use']),
  make(SP, 'Team Sports', 'Cricket Bat with Green Grip', 'Generic', 1799, 2999, 'KGrQ_DNABik', ['Cricket bat', 'Green grip on the handle', 'Wooden blade']),
  make(SP, 'Team Sports', 'Red Cricket Ball', 'Generic', 399, 599, 'oDs_AxeR5g4', ['Red cricket ball', 'Raised stitched seam', 'For matches and net practice']),
  make(SP, 'Team Sports', 'Basketball, Brown and Black', 'Generic', 999, 1499, 'BfaBLVCBTI8', ['Brown and black colours', 'Black channel lines for grip', 'Inflate before use']),
  make(SP, 'Racquet Sports', 'Yonex EZONE Tennis Racket, White and Blue', 'Yonex', 13990, 17990, 'eLZwsPO8cCQ', ['Part of the Yonex EZONE series', 'White and blue frame', 'Made for tennis']),
  make(SP, 'Racquet Sports', 'Badminton Racket with Shuttlecocks', 'Generic', 649, 999, 'VRqmHMYMq1c', ['Badminton racket', 'Comes with shuttlecocks', 'Ready to play in a park or hall']),
  make(SP, 'Gym & Fitness', 'Dumbbells, Pair', 'Generic', 1599, 2499, 'vDkKAbY__v4', ['A pair of dumbbells', 'For home strength workouts', 'Handle in the middle']),
  make(SP, 'Gym & Fitness', 'Rolled Yoga Mats, Set of 2', 'Generic', 899, 1599, 'YmaOkRjoBVc', ['Two yoga mats', 'Rolled up for carrying', 'For yoga, stretching and floor workouts']),
  make(SP, 'Gym & Fitness', 'Black Boxing Gloves', 'Generic', 1099, 1799, 'XmvuWRDimrg', ['Black gloves', 'Padded for punching practice', 'Wrist closure']),

  // Furniture
  make(FU, 'Chairs', 'Wooden Chair with White Cushion', 'Generic', 2499, 3999, 'JSUUbTs_UZ0', ['Wooden frame', 'White cushion on the seat', 'Fits at a dining or study table']),
  make(FU, 'Chairs', 'Office Chair, Yellow Seat and Mesh Back', 'Generic', 4999, 8499, '144LTaRYmo8', ['Yellow seat', 'Breathable mesh back', 'Made for long hours at a desk']),
  make(FU, 'Chairs', "Black Director's Chair", 'Generic', 2199, 3499, 'lmpwNdCEIVI', ["Director's chair style", 'Black finish', 'Armrests on both sides']),
  make(FU, 'Sofas', 'Green Sofa with Wooden Legs', 'Generic', 18999, 29999, 'fZuleEfeA1Q', ['Green upholstery', 'Wooden legs', 'Cushioned seat'], { featured: true }),
  make(FU, 'Sofas', 'Brown Leather Sofa', 'Generic', 24999, 39999, '4Co4l84sJWg', ['Brown leather', 'Cushioned seat and back', 'For the living room']),
  make(FU, 'Tables & Storage', 'Brown Wooden Bookshelf with Books', 'Generic', 6999, 10999, 'BEEyeib-am8', ['Brown wooden bookshelf', 'Open shelves', 'Books in the photo are props']),
  make(FU, 'Tables & Storage', 'Wooden Dining Table with Six Chairs', 'Generic', 29999, 46999, 'h_BP6DlGOvo', ['Wooden dining table', 'Six chairs included', 'Seats six at mealtimes']),
  make(FU, 'Decor', 'Round Analog Wall Clock', 'Generic', 549, 899, 'L0xOtAnv94Y', ['Round clock face', 'Analog hands', 'Hangs on the wall']),
  make(FU, 'Decor', 'Ceramic Vases, Neutral Tones', 'Generic', 899, 1399, 'R0qthXq3jec', ['Ceramic vases', 'Neutral colours', 'Hold flowers or stand alone as decor']),
  make(FU, 'Decor', 'Terracotta Plant Pot with Monstera', 'Generic', 449, 699, 'TSKYvXf1d4M', ['Terracotta plant pot', 'Monstera in the photo is for display', 'Fits a windowsill or a corner']),
];
