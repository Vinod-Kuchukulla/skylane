# Skylane

A static flight booking demo for Indian domestic travel. Node.js serves the files in public/. All searches, sample pricing, selections and bookings run in the browser. No third-party runtime dependencies, API keys or database are required.

## Local setup

Install Node.js 22 or newer with npm. From the folder containing package.json, run:

```sh
npm start
```

Open http://127.0.0.1:3000 in a browser. Use the server instead of double-clicking index.html because the page uses ES modules and root-relative URLs. Stop the server with Ctrl+C.

- `npm run dev` starts Node in watch mode.
- `npm test` runs the pricing, input validation, browser storage and HTTP tests.
- Set PORT to change the port. HOST defaults to 127.0.0.1 for local use.

## Project layout

| Path | Responsibility |
| --- | --- |
| server.js | Read-only HTTP server for public assets |
| public/index.html | Accessible form controls, search results, destination cards and dialog |
| public/css/styles.css | Responsive layouts and visual theme |
| public/assets/ | Local WebP hero and destination images |
| public/data/schedule.js | City codes, sample airlines, departures and cabin multipliers |
| public/js/flights.js | Validation, itinerary construction and INR calculations |
| public/js/app.js | Search, sorting, flight selection, review and cancellation |
| public/js/storage.js | Browser storage and saved record validation |
| tests/ | Automated Node.js tests |
| package.json and package-lock.json | Project metadata and npm scripts |
| Dockerfile and .dockerignore | Container build configuration |

## Try a booking

1. Choose a one-way or round trip. Select two distinct cities, one to six passengers and a cabin.
2. Select a date from tomorrow onward. For a return, choose a later calendar day. The earliest date follows your device calendar. Displayed flight times use IST.
3. Search and sort by price, departure time or duration. Select a flight for each direction.
4. Check the price breakdown and confirm a demo booking.
5. Reload the page and open My trips. Choose Cancel trip, then Confirm cancellation.

Destination cards show one-way prices for one passenger. Results show each leg for the entire group. Review adds the selected legs. Sample fares are fixed for a given route, departure date, service and cabin.

## Docker

Run from the project root with Docker installed:

```sh
docker build -t skylane:v1 .
docker run --rm -p 127.0.0.1:3000:3000 skylane:v1
```

The image runs as the node user and serves the site on container port 3000. The example publishes it only on the local machine. The first build needs access to the Node base image.

## Demo limits

All airlines, schedules and fares are fictional. There is no airline connection, live inventory, account, payment or issued ticket. The app stores trip details in localStorage for the current browser and origin. If storage is blocked, changes last for the current session. Clearing site data removes saved trips. No identity or payment details are collected.
