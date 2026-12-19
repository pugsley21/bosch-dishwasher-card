# Bosch Dishwasher Card

A Home Assistant dashboard card for Bosch (and Siemens) dishwashers that use the official [Home Connect](https://www.home-assistant.io/integrations/home_connect/) integration. It is styled like an appliance display: a seven-segment countdown, status lamps, indicator icons and a short settings list.

The look is inspired by [phrz/lg-washer-dryer-card](https://github.com/phrz/lg-washer-dryer-card), rebuilt for Home Connect entities. This project is not affiliated with Bosch, Siemens or BSH.

[![Open your Home Assistant instance and open this repository in the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=pugsley21&repository=bosch-dishwasher-card&category=plugin)

![Bosch Dishwasher Card while a programme is running](docs/card-running.png)

![Bosch Dishwasher Card when idle](docs/card-idle.png)

The screenshots use sample data and the built-in drawn dishwasher picture. See [Your dishwasher picture](#your-dishwasher-picture) to use a photo of your own.

## Features

- Seven-segment time remaining, drawn in SVG (no fonts or extra files needed)
- Status lamps for running, delayed start, paused, finished and error
- Indicator icons for Wi-Fi, door, child lock, salt and rinse aid
- Settings list (programme, progress, finish time, delay start, silence on demand, extra dry, hygiene) shown while a programme is active
- Anything that is unavailable on your model is hidden
- Entities are found automatically from the Home Connect integration, so there is nothing to pick by hand
- Hover labels on every icon, and tap actions (see below)
- Programme picker: choose the programme from the card while the dishwasher is idle
- Visual editor with entity pickers and a picture selector

## Requirements

- A current Home Assistant release (developed and tested on a late 2026 version)
- The Home Connect integration set up with your dishwasher

[![Open your Home Assistant instance and start setting up Home Connect.](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=home_connect)

Developed and tested against a Bosch SMS6HCI02A (Series 6). Other models expose different entities, so some icons may not appear on yours. If something is missing, open an issue and include the entity list from Developer Tools > States filtered by your dishwasher name.

## Installation

### Marketplace (Home Assistant 2026.11 and later, recommended)

Click the button to open the card in your Home Assistant, then install it:

[![Open your Home Assistant instance and open this repository in the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=pugsley21&repository=bosch-dishwasher-card&category=plugin)

Or add it by hand:

1. Go to **Settings > Marketplace**.
2. Select **Add from link** and enter `https://github.com/pugsley21/bosch-dishwasher-card`.
3. Install **Bosch Dishwasher Card**.
4. Hard refresh your browser (Ctrl+Shift+R).

The Marketplace adds the dashboard resource for you.

### HACS (Home Assistant 2026.10 and earlier)

The button above also works with HACS. Or add it by hand:

1. In HACS, open the menu (top right) and choose **Custom repositories**.
2. Add `https://github.com/pugsley21/bosch-dishwasher-card` with type **Dashboard**.
3. Find **Bosch Dishwasher Card** in HACS and download it.
4. Hard refresh your browser (Ctrl+Shift+R).

HACS adds the dashboard resource for you. If you later upgrade to 2026.11, the card moves to the Marketplace automatically and keeps getting updates.

### Manual

1. Download `bosch-dishwasher-card.js` from the latest release.
2. Copy it to `/config/www/` on your Home Assistant instance.
3. Go to **Settings > Dashboards > (menu) > Resources > Add resource**.
   - URL: `/local/bosch-dishwasher-card.js`
   - Type: **JavaScript module**
4. Hard refresh your browser.

When updating manually, change the resource URL to include a version, for example `/local/bosch-dishwasher-card.js?v=2`. Browsers and the mobile app cache these files hard, and without a new version they keep running the old card.

## Usage

Edit a dashboard, add a card and search for **Bosch Dishwasher Card**. The entities fill in by themselves.

Minimal YAML:

```yaml
type: custom:bosch-dishwasher-card
```

Every entity can also be set by hand if you want to override what was found:

```yaml
type: custom:bosch-dishwasher-card
operation_state: sensor.dishwasher_operation_state
program: select.dishwasher_active_program
progress: sensor.dishwasher_program_progress
finish_time: sensor.dishwasher_program_finish_time
```

## Your dishwasher picture

The card shows a picture of a dishwasher at the top left. This repository does not include a photo of any real product, so you supply your own if you want one. If you do not, the card shows a simple drawn dishwasher instead.

**To use your own picture**, save it as `my-dishwasher.png` in `/config/www/` (it is then served as `/local/my-dishwasher.png`). The card uses that file automatically when it exists. Refresh the browser after adding or removing it.

**Image requirements**

| | |
|---|---|
| File name and location | `/config/www/my-dishwasher.png` |
| Format | PNG (WebP and SVG also work if you point to them with `image`) |
| Background | Transparent, so it sits cleanly on the dark card |
| Orientation | Front-on, portrait |
| Displayed size | Fits inside 92 px wide by 120 px tall; the aspect ratio is kept |
| Recommended file size | About 260 x 340 px, which stays sharp on high-density phone screens |
| File weight | Under 100 KB |

A photo of your own appliance works well. If you use a manufacturer or retailer product photo, make sure you are happy with the licence for personal use. Most product shots have a plain white background, which you can make transparent with any image editor.

To use a different file name or location, set the picture to custom:

```yaml
type: custom:bosch-dishwasher-card
image_style: custom
image: /local/kitchen/dishwasher.png
```

## Options

| Option | Default | Description |
|---|---|---|
| `operation_state`, `program`, `selected_program`, `remote_control`, `progress`, `finish_time`, `connectivity`, `door`, `child_lock`, `salt`, `rinse_aid`, `delay_start`, `silence`, `extra_dry`, `hygiene`, `power`, `stop_program`, `pause_program`, `resume_program` | auto | Entity IDs. Leave out to use the ones found from Home Connect |
| `image_style` | `auto` | `auto` uses `/local/my-dishwasher.png` if it exists, otherwise the drawn picture. Also `illustration`, `custom` or `none` |
| `image` | none | Image URL, used when `image_style` is `custom` |
| `show_details` | `true` | Show the settings list while a programme is active |
| `digit_color` | `#ff4a3d` | Lit display colour |
| `unlit_color` | `#2b1311` | Unlit segment colour |
| `warning_color` | `#ffb020` | Colour for warnings |

## Tap actions

Every icon shows a label when you hover over it.

- **Child lock**: toggles the lock
- **Power**: toggles the dishwasher power switch (asks first if a programme is running)
- **Stop**: presses the stop programme button (asks first); only shown while a programme is active
- **Pause lamp**: pauses or resumes, only if your model has pause and resume buttons
- **Everything else** (Wi-Fi, door, salt, rinse aid, status lamps): opens that entity's details

Starting a programme is not included. Home Connect only starts a cycle when the machine's own Remote Start is enabled, and a one-tap start on a dishwasher that may be unloaded or low on detergent is an easy accident.

## Choosing a programme

When the dishwasher is idle and Remote Control is on, the programme name at the top of the card becomes a dropdown with a small arrow. Pick a programme and the card sets the **Selected program** entity (`select.dishwasher_selected_program`). It never writes to the Active program entity.

- The picker is hidden while a cycle is running or paused, after it has finished, and when the `remote_control` sensor is off
- When nothing is running, the programme line shows your selected programme
- Press Start on the dishwasher itself to run the cycle (Remote Start must be enabled on the machine for Home Connect to accept commands)
- Option names come from Home Connect's translations. If one shows up untranslated, the card tidies up the raw name instead

## How entities are found

The card looks at the entity registry for Home Connect entities, picks the device that offers dishwasher programmes, and matches each entity by the integration's own internal name rather than its entity ID. Renamed entities are still found, and a second Home Connect appliance (an oven, for example) will not be mixed in.

## Troubleshooting

- **The card looks old after an update**: change the resource URL to add `?v=` and a new number, then hard refresh. On the mobile app, use Settings > Companion app > Troubleshooting > Reset frontend cache.
- **The picture does not appear**: check that `/local/my-dishwasher.png` opens in your browser. If it does not, the file is not in `/config/www/`.
- **An icon is missing**: your model does not expose that entity, or it is currently unavailable. Unavailable entities are hidden on purpose.

## License

MIT. See [LICENSE](LICENSE).
