# Santhai

Santhai (Tamil for "market") is a demo online marketplace in the style of Amazon and Flipkart: ten departments (Mobiles & Tablets, Electronics, Fashion, Home & Kitchen, Grocery, Beauty, Books & Stationery, Toys, Sports and Furniture) with 137 products, search, filters, product pages, a cart, checkout and order tracking. Every picture is a real photograph, and the whole site moves as you scroll.

It is a demo. Prices, discounts, ratings and stock are sample figures, and no real order or payment is ever taken: checkout has a payment window, but it runs in test mode only. Products are named after what each photograph shows: a real brand and model where the photographer's title or description names one, and a plain name with the brand "Generic" where it does not. Brand names only describe the item in the picture and the brands have no connection with this project.

## Run it

You need Node.js 20.19 or newer. In this folder, run:

```
npm install
npm run dev
```

Then open http://localhost:5173

The first run downloads the photos (a few minutes for all 137). After that they are kept on your computer and it starts quickly. If a photo cannot be downloaded, the downloader tries that product's backup photos before giving up. If the internet is down the first time, the products show a grey picture for now. Run `npm run photos` later to fetch them.

Without any setup the shop saves its data in a local file (`server/.data/store.json`), so it works straight away.

## Use MongoDB Atlas (optional)

```
npm run setup
```

It asks for your Atlas connection string, saves it in a private `.env` file together with a fresh login secret, and then checks the connection. You can run `npm run check:db` at any time to test it again.

If the check fails, look at these in Atlas:

1. Database Access: the user exists and has permission to read and write any database. Create a new user with a simple password if you are not sure.
2. Network Access: your current IP address is allowed (or allow access from anywhere while you are learning).
3. The connection string points at your own cluster.

The `.env` file is ignored by git. Never share it or upload it.

## What you can try

- Scroll the home page: the hero changes colour, the department walk slides sideways, the deals row can be dragged, and the picks grid reshuffles when you tap a chip.
- Open a department, then use the filters. The grid animates into its new order.
- Open a product: move the mouse over the photo to zoom, scroll to the big pinned scene, add to cart and watch the photo fly into the cart.
- Create an account, check out in three steps (address, order summary, payment) and follow the order. You can pay on delivery, or with UPI, a card, net banking or a wallet in the test payment window (see "Payments" below). Orders move from placed to delivered within about fifteen minutes so you can watch the tracker change.
- Visit /credits to see every photographer, on Pexels and on Unsplash.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the site (port 5173) and the API (port 5000) |
| `npm run setup` | Creates your private `.env` file |
| `npm run check:db` | Tests the Atlas connection |
| `npm run photos` | Downloads and prepares all photos again (and retries any that failed) |
| `npm run seed -- --reset` | Puts prices, ratings and stock back to the sample values (the server loads the sample products by itself on start) |
| `npm test` | Runs the API tests, the photo-downloader tests, the payment tests and the Vercel tests (no internet needed) |
| `npm run build` | Builds the site into `dist` |
| `npm start` | Runs the API and serves the built site |

## Payments (test mode only)

Checkout works like the big marketplaces: 1. Delivery address, 2. Order summary, 3. Payment options, with the price details beside it. Choose a way to pay and press Pay. Every online payment is a test, so no real money ever moves.

**The built-in "Santhai Pay" window** needs no setup. It only accepts these test values:

| Method | What to use |
| --- | --- |
| Card | `4111 1111 1111 1111` works. `4000 0000 0000 0002` is declined by the bank. `4000 0000 0000 9995` has too little balance. Use any expiry date in the future and any 3-digit security code. |
| One-time password (card) | `123456` |
| UPI | The ID `success@santhai`, then press Approve (or Decline) in the window |
| Net banking and wallets | Pick one, then press Approve payment (or Cancel payment) |

Any other card number or UPI ID is refused, so a real card number can never be typed in by mistake. To see a failed payment, use the Declined or Low balance card, press Decline on the UPI screen, or type a wrong one-time password three times.

How an order is paid, so you can follow it in the code (`server/payments/` and `server/store/store.js`):

1. Pressing Pay creates the order as "pending" and holds its stock for 15 minutes. Pay on delivery skips this and places the order at once.
2. The payment window finishes and gives back a payment ID and a signature.
3. The server checks the signature itself. Only then is the order marked paid and placed. A payment that is cancelled, declined or left unfinished gives the stock back.

**Razorpay's own window (optional).** Make a free account at razorpay.com, switch the dashboard to Test Mode, create test API keys, and put them in `.env`:

```
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxx
RAZORPAY_KEY_SECRET=your_test_secret
```

Restart `npm run dev` and checkout opens Razorpay's test window instead of Santhai Pay. Only keys that start with `rzp_test_` are used. Live keys are ignored, and the secret stays on the server. Use `npm run dev` for this: when the site is served by `npm start`, the page's security rules may block the Razorpay window.

## Add your own products

- Departments and products live in `server/data/catalog.js`. Add one line to the product list at the bottom and restart the server.
- Each product needs a photo. Add an entry to `shared/photos.js`, then run `npm run photos`.
  - A Pexels photo: its number, the photographer's name and `mode: 'cutout'` (product on a plain white background) or `mode: 'scene'` (any other background).
  - An Unsplash photo: the 11-character code from its page address (`unsplash.com/photos/<code>`), the photographer's name, `mode`, `site: 'unsplash'`, and `cdn`, which is the picture's file name on `images.unsplash.com` (right-click the photo, copy the image address, and keep the part after `images.unsplash.com/` up to the `?`, for example `photo-1527960392543-80cd0fa46382`). Only free photos work. A paid "Unsplash+" photo has an address that starts with `plus.unsplash.com` or `premium_photo`, and the tests reject it.
  - Optional `backups: ['<Unsplash code>', ...]`: other free Unsplash photos of the same kind of product. They are used only if the main photo cannot be downloaded, and the first one that works is saved under the main photo's name.
- Name the product after what the photo shows. Use a real brand and model only when the photo's own title or description names it. Otherwise use a plain name such as "Black Backpack" with the brand `Generic`.
- When the server starts, products that are no longer in the catalogue are removed from the local file store, and from a MongoDB database called `santhai`. A database with any other name is never cleaned.
- Departments appear on the home page, the header menu and the shop filters automatically.

## Where things are

| Folder | Contents |
| --- | --- |
| `src/` | The React front end: pages, components, animation helpers and styles |
| `src/lib/motion.js` | Smooth scrolling and the shared animation setup |
| `server/` | The Express API, the data store and the sample catalogue |
| `shared/photos.js` | The list of photographs and their credits |
| `scripts/` | The photo downloader (`fetch-images.mjs`, with the Pexels and Unsplash lookups in `photo-sources.mjs`) and the setup command |
| `server/payments/` | The payment gateways: the built-in test one, the optional Razorpay one, and the signature check |
| `src/components/PaymentSheet.jsx` | The "Santhai Pay" test window |
| `api/` and `vercel.json` | How the server runs on Vercel (`server/serverless.js` does the work) |
| `test/` | API tests, photo-downloader tests, payment tests and Vercel tests |

## Put it online

Any host that runs Node works (for example Render or Railway).

1. Build command: `npm install --include=dev && npm run build`
2. Start command: `npm start`
3. Environment variables: `NODE_ENV=production`, `JWT_SECRET` (a long random text) and `MONGODB_URI` (your Atlas connection string). Allow the host's address in Atlas Network Access.

### On Vercel (site and server together)

Vercel serves the built site and runs the server beside it: `vercel.json` sends everything under `/api` to `api/index.js`, which starts the same Express server (the work is in `server/serverless.js`). Vercel keeps no files between requests, so this needs MongoDB Atlas.

1. In Atlas open Network Access and allow access from anywhere (`0.0.0.0/0`), because Vercel does not use one fixed address.
2. In Vercel open your project, then Settings and Environment Variables, and add `MONGODB_URI` (your Atlas connection string) and `JWT_SECRET` (at least 32 random characters; `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` makes one).
3. Push to GitHub. Vercel builds again by itself, and the first build downloads the photos, so it takes a few minutes. Settings added later only take effect after a redeploy.
4. Open `/api/health` on your Vercel address. It should say `"database":"MongoDB Atlas"`. If a setting is missing or Atlas cannot be reached, the shop shows what to fix.

## Photos and licence

Photographs come from [Pexels](https://www.pexels.com) under the [Pexels licence](https://www.pexels.com/license/) and from [Unsplash](https://unsplash.com) under the [Unsplash licence](https://unsplash.com/license). Only free photos are used; paid Unsplash+ photos never are. They are stock pictures named after their own titles and descriptions, so a picture may show a slightly different model from the one named. Photographers are credited on the /credits page and the photos are not an endorsement of this store.

Most products have a backup photo (listed at the bottom of /credits). If a main photo is ever removed from its site, the downloader uses the first backup that works and records the swap in `public/photos/backups-used.json`, so /credits then points to the backup photo instead. A backup is a similar photograph, not always the exact model named.
