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

`OWNER_PASSWORD` opens the owner view at `/owner`, which lists upcoming fittings and shows analytics for Treasury and Treasury Rentals. The website figures are real; the Instagram figures are samples until the accounts are connected in `server/instagram.js`. The view stays closed until a password is set.

`EMAIL_ADDRESS` and `EMAIL_PASSWORD` turn on booking emails. The company's own mailbox sends the customer a confirmation and sends itself a notice with the customer's contact details. For Gmail, turn on 2-Step Verification and create an app password. For another provider, also change `EMAIL_HOST`; it must accept encrypted connections on port 465. If an email cannot be sent, the booking is still saved and the reason appears in the store's window.

WhatsApp messages are not sent automatically, which needs a WhatsApp Business Platform account. "Confirm on WhatsApp" in the owner view opens a message that is already written.

## Everyday changes

| To change | Edit |
| --- | --- |
| Gowns, prices, rental fees, sizes, occasions, colours | `public/js/shared/catalogue.js` |
| Fitting times, closed dates, WhatsApp number, rental deposit | `public/js/shared/store.js` |
| Client reviews on the home page (hidden until you add some) | `public/js/shared/reviews.js` |
| Gown photos | add the file to `public/assets/gowns/`, then list it under the gown's `photos` in `catalogue.js` |
| Other photos and the salon video | `public/assets/` |
| Colours, fonts and spacing | the top of `public/css/base.css` |

The address and opening hours are in both `store.js` and the footer of `public/index.html`. Restart the store after changing a file in `shared/`.

## Project layout

```
server/            Node server, no dependencies
  index.js         Starts the store
  app.js           API routes, owner access and security headers
  booking-rules.js Checks every booking
  booking-emails.js Writes the booking emails
  mail.js          Sends email from the company mailbox
  activity.js      Anonymous counts and the owner summary
  instagram.js     Sample Instagram figures, until the accounts are connected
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

`data/store.json` holds customers' names, email addresses and phone numbers. Back it up, and limit who can open it. Visits, opened pages, gown views and filters are counted as anonymous daily totals kept for 30 days. Only the owner view shows them, and the privacy notice tells customers about them, so keep that line in it.

## Before launch

Treasury still needs to confirm:

- gown prices, rental fees, the deposit and rental terms
- sizes, occasions and colours for each gown
- fitting times (every hour during opening hours, one client at a time) and closed dates
- the WhatsApp number
- the privacy notice, including how long bookings are kept
- permission for every photo and video from the people in it and whoever took it, and high-resolution originals for the older photos

The store also needs:

- hosting with HTTPS and storage that survives restarts; behind a proxy, pass the visitor's address to the request limits in `server/app.js`
- the company's email details in `.env`, so that booking emails are sent
- a payment provider, if payments should happen online
- the `noindex` line removed from `public/index.html`
