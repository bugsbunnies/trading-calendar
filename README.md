# Trading Calendar

A simple, private trading journal that runs entirely in your browser. Log each day's P/L, trade count and notes on a monthly calendar, and see your yearly, monthly and weekly totals at a glance.

No accounts, no server, no build step: just open `index.html`.

## Features

- **Monthly calendar:** profit days in green, loss days in red, with the day's net amount and trade count.
- **Summary cards:** net P/L, win rate and days traded for the year, month and selected week.
- **Monthly trend chart:** six months per view, with profits above zero and losses below.
- **Day entries:** amount, result (profit/loss), number of trades and a comment. Type a minus amount to mark a loss, and your changes save automatically when you switch to another day.
- **General notes:** a scratchpad for rules, setups and reminders.
- **Light and dark mode:** follows your system setting until you pick one.
- **Export and import:** back up to JSON, or export to CSV/TSV for spreadsheets.

## Getting started

1. Click **Code → Download ZIP** (or clone the repo).
2. Unzip it and open `index.html` in your browser.
3. Click a day, fill in the entry and press **Save**.

You can also host it for free with GitHub Pages: fork the repo, then turn on Pages under **Settings → Pages** (deploy from the `main` branch).

## Where your data lives

Your entries are saved in your browser's local storage on your own device. Nothing is uploaded anywhere. That also means:

- Data stays in the browser you used. A different browser or computer starts empty.
- Clearing your browser's site data erases your entries.
- **Export a JSON backup regularly** from the Data panel. Use **Import backup** to restore it or move it to another browser.

## Customizing

Everything is plain HTML, CSS and JavaScript:

- `index.html`: page structure
- `styles.css`: colors and layout (the theme colors are CSS variables at the top)
- `app.js`: calendar logic, totals, chart, storage and import/export

## License

MIT
