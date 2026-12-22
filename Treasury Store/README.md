# Treasury store

The online store for Treasury by Mihlali Ndamase: evening gowns to buy or rent, with fitting bookings.

## Start the store

You need [Node.js](https://nodejs.org) 22 or newer. There is nothing else to install.

- **Windows:** double-click `Start Treasury.cmd`. Keep its window open while you use the store.
- **Any system:** run `npm start`, then open http://localhost:4173.

Opening `public/index.html` directly does not work, because bookings need the server.

| Command | What it does |
| --- | --- |
| `npm start` | Runs the store |
| `npm run dev` | Runs the store and restarts it when server code changes |
| `npm test` | Runs the automated tests |

## Settings

Copy `.env.example` to `.env` and fill it in. Never share `.env`.

`OWNER_PASSWORD` opens the owner view at `/owner`, which lists upcoming fittings and activity. The view stays closed until a password is set.

## Everyday changes

| To change | Edit |
| --- | --- |
| Gowns, prices, rental fees, sizes, occasions, colours | `public/js/shared/catalogue.js` |
| Fitting times, closed dates, WhatsApp number, rental deposit | `public/js/shared/store.js` |
| Photos | `public/assets/` |
| Colours, fonts and spacing | the top of `public/css/base.css` |

The address and opening hours are in both `store.js` and the footer of `public/index.html`. Restart the store after changing a file in `shared/`.

## Project layout

```
server/            Node server, no dependencies
  index.js         Starts the store
  app.js           API routes, owner access and security headers
  booking-rules.js Checks every booking
  activity.js      Anonymous counts and the owner summary
  storage.js       Saves records to one JSON file
  static.js        Sends the files in public/
  http.js          JSON, errors and request limits
public/            Everything the browser receives
  css/             One stylesheet for each part of the store
  js/main.js       Starts the store and shows pages
  js/pages/        One file for each page
  js/components/   Parts used by several pages
  js/lib/          Routing, saved choices, server calls, motion
  js/shared/       Catalogue and rules used by browser and server
test/              Automated tests
data/              Bookings (created on first use, never committed)
```

## Customer records

`data/store.json` holds customers' email addresses and phone numbers. Back it up, and limit who can open it. Visits, gown views and filters are counted only with permission, as daily totals kept for 30 days.

## Before launch

Treasury still needs to confirm:

- gown prices, rental fees, the deposit and rental terms
- sizes, occasions and colours for each gown
- fitting times and closed dates
- the WhatsApp number
- the privacy notice, including how long bookings are kept
- permission for the photos, and high-resolution originals

The store also needs:

- hosting with HTTPS and storage that survives restarts; behind a proxy, pass the visitor's address to the request limits in `server/app.js`
- a way to notify staff and customers about bookings, since no email or WhatsApp message is sent
- a payment provider, if payments should happen online
- the `noindex` line removed from `public/index.html`
