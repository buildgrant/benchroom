# Benchroom

**[Open the collection](https://buildgrant.github.io/benchroom/)** · [Local setup](#run-locally) · [MIT](LICENSE)

Ten small browser tools for data, design and time. Each opens with an editable example. Press `/` in the gallery to search by task, tool or file format.

[![The Benchroom gallery showing ten illustrated tools](preview.png)](https://buildgrant.github.io/benchroom/)

## Pick a tool

| Tool                                                       | Try this                                                                                                  | Output        |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------- |
| [Sift](https://buildgrant.github.io/benchroom/sift/)       | Clean an export, filter by a term, then sort by a numbered column.                                        | CSV, JSON     |
| [Patch](https://buildgrant.github.io/benchroom/patch/)     | Paste two API responses and see what changed. Array items compare by position.                            | JSON Patch    |
| [Relay](https://buildgrant.github.io/benchroom/relay/)     | Fix a half-second subtitle delay with a −500 ms shift. Use plain cues without styling or layout metadata. | SRT, WebVTT   |
| [Plot](https://buildgrant.github.io/benchroom/plot/)       | Paste a two-column CSV with headers, then choose bars or a line.                                          | SVG, PNG      |
| [Ink](https://buildgrant.github.io/benchroom/ink/)         | Test two opaque hex colors and apply a suggested foreground for your contrast target.                     | CSS           |
| [Loom](https://buildgrant.github.io/benchroom/loom/)       | Adjust a repeating tile and copy it into a stylesheet.                                                    | SVG, PNG, CSS |
| [Bit](https://buildgrant.github.io/benchroom/bit/)         | Draw a 16 × 16 sprite. Use a pointer or focus the grid and use arrows and Space.                          | SVG, PNG      |
| [Overlap](https://buildgrant.github.io/benchroom/overlap/) | Compare daily availability across time zones, including shifts that cross midnight.                       | CSV, text     |
| [Tempo](https://buildgrant.github.io/benchroom/tempo/)     | Enter one task per line, starting with minutes. Add breaks and import the calendar once.                  | ICS, text     |
| [Settle](https://buildgrant.github.io/benchroom/settle/)   | Split a trip bill per expense. Use `Ada,12.50,Ada\|Kai` to share a purchase equally.                      | CSV, text     |

## Run locally

Use Node.js 24.2 or newer. Serving the checked-in site requires no dependencies.

```sh
git clone https://github.com/buildgrant/benchroom.git
cd benchroom
npm start
```

Open [localhost on port 4387](http://127.0.0.1:4387/). Alternatively, serve the `docs` folder with any static web server. Browser modules require HTTP or HTTPS.

## Working with your data

- Processing happens in the page. No sign-in, analytics scripts, remote fonts or upload endpoints. Your host can still log page requests. Save your work before leaving.
- File pickers accept UTF-8 input up to 1.5 MB. Sift expects unique column names. CSV export prefixes likely formulas by default. Inspect untrusted data before opening it in a spreadsheet.
- Plot embeds the input table in SVG descriptions for accessibility. Share the PNG if you only want to share the visible chart.
- Overlap considers the selected UTC day and checks the full duration of each candidate meeting. Tempo uses the browser’s local time zone and exports UTC events. Check dates near clock changes.
- Settle works in cents within a single currency. Extra cents go to the first names listed for a purchase. Suggested transfers settle balances without moving money or promising a minimum number of payments.

## Contributing

Implementation lives in [docs/tools](docs/tools). The [catalog](docs/lib/catalog.js) feeds the [page and icon generator](scripts/build.js). Shared controls, downloads and CSV parsing live in [docs/lib](docs/lib). Edit the generator rather than hand-editing generated HTML and SVGs.

```sh
npm ci
npx playwright install chromium --only-shell
npm run build
npm test
npm run smoke
```

The browser suite checks the gallery and all ten examples, accessibility rules, downloads, off-site requests and page width at four viewport sizes. Please include a regression case for any bug fix and use synthetic data in examples.

Released under the [MIT license](LICENSE).
