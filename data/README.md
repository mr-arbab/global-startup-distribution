# Dataset

Edit `platforms.json` as the canonical source. Each object represents one distribution route. Test and production app listings are distinct routes with different prerequisites and objectives.

- `verification_status` is `verified` when official documentation establishes the main route, terms and prerequisites used by the finder. `partial` means material details require a check. Both require first-party evidence.
- `null` means unknown or unestablished. Empty CSV cells encode null. Arrays are serialized as JSON inside CSV cells. Text cells starting with a spreadsheet formula marker receive an apostrophe in CSV.
- `price_usd` is the documented entry cost for the route, including zero where applicable. Optional upgrades are described in notes. When currency conversion lacks a dated source, keep the original price and leave USD blank.
- `eligible_product_stages`, `supported_product_types`, `objectives` and `estimated_effort` are maintainer judgments based on channel fit. Read the channel-specific prerequisites and region restrictions before submitting.
- `traffic_verified` is null throughout this release. `last_checked` is the evidence review date in UTC.

Build and test with Node.js 22 or newer and no dependencies.

```sh
node scripts/validate-data.mjs
node scripts/build-data.mjs
node scripts/build-data.mjs --check
node --test tests/finder.test.mjs
```
