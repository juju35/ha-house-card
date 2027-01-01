# ha-house-card

<!-- ha-marketplace:exclude-start -->
[![Marketplace](https://img.shields.io/badge/Marketplace-Custom-41BDF5.svg)](https://www.home-assistant.io/integrations/marketplace/)
[![HACS Validation](https://github.com/juju35/ha-house-card/actions/workflows/hacs.yml/badge.svg)](https://github.com/juju35/ha-house-card/actions/workflows/hacs.yml)
[![Validate](https://github.com/juju35/ha-house-card/actions/workflows/validate.yml/badge.svg)](https://github.com/juju35/ha-house-card/actions/workflows/validate.yml)
[![Lint](https://github.com/juju35/ha-house-card/actions/workflows/lint.yml/badge.svg)](https://github.com/juju35/ha-house-card/actions/workflows/lint.yml)
[![Release](https://img.shields.io/github/v/release/juju35/ha-house-card)](https://github.com/juju35/ha-house-card/releases/latest)
[![jsDelivr](https://data.jsdelivr.com/v1/package/gh/juju35/vehicle-images/badge)](https://www.jsdelivr.com/package/gh/juju35/vehicle-images)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/juju35/ha-house-card/blob/main/LICENSE)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/julienstep9)
<!-- ha-marketplace:exclude-end -->

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/images/icon.svg" alt="House card" width="120"></p>

<p align="center">💛 <b>Free and open source.</b> Support my work with a coffee or a <a href="https://github.com/juju35/ha-house-card">star on GitHub ⭐</a><br>
<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="36"></a></p>

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/images/wip.svg" alt="Work in progress: House Card works, it still changes a lot and needs to be tried in real homes" width="720"></p>

Your home **cut in half** on the dashboard, a floor and a room per area: lamps that light up, shutters that come down, open windows, who is home, and a tap to open a room. It draws itself from the areas and floors of Home Assistant.

[![Open your Home Assistant instance and open a repository inside the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-house-card&category=plugin)

| Card | Type | What it shows |
|---|---|---|
| [House](#house) | `custom:house-card` | The whole house, the people, the everyday buttons, what needs a look and what is running. |
| [House mini](#house-mini) | `custom:house-mini-card` | The same house in one header, which unfolds into the whole card. |

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house.png" alt="The house by day" width="800"></p>

## Features

### House

- **Your own house**: a floor per floor of Home Assistant, a room per area, the attic under the roof, the basement under the ground, the terrace and the garden outside. Each room gets its furniture from its name: kitchen, bedroom, bathroom, office, garage, cellar… 29 kinds in all.
- **Your kind of house**: the juju35 house, a country house, a modern house, an apartment, a chalet, a seaside house or a mobile home, each with its own roof and surroundings.
- **Your openings**: every window, bay, French window, roof window, door, garage door and gate of a room, open or closed, each with its own roller shutter, hinged shutters, venetian blind, shade, curtains or awning, as far down as it is. The card finds out which cover goes with which window.
- **Alive**: a radiator glows, the blades of a fan turn, the house goes to night with the dark theme. The roof has solar panels when your home does.
- **Your lamps**: as many as each room has, each of its kind (ceiling, pendant, spot, floor lamp, bedside, wall, LED strip, string lights…), on or off, with its brightness and its colour.
- **What goes on in a room, drawn in it**: smoke, gas, a water leak, a stuck or open lock, the electrical panel open, air that wants changing, heat, cold, damp, dry air, noise. One at a time, the gravest.
- **Who is there**: a character for each of the 29 kinds of rooms, where there is motion or someone known, who then looks like them.
- **Televisions, appliances and fans**: always there, at rest or at work: the television (a living room has one even when Home Assistant knows none), the washing machine, the dryer, the dishwasher, the fridge, the oven, the hob, the microwave, the coffee maker, the ceiling, standing or tower fan, the air purifier, the air conditioner (its air blue or orange, as it cools or heats), the humidifier and the dehumidifier.
- **The robots where they are**: a vacuum or a mower goes about in the room it cleans, then rests on its base. A sensor of the robot names the room; when its map has other names than your areas, the visual editor matches them.
- **The seasons**: garlands and a fir tree at Christmas, pumpkins at Halloween, tulips in spring. `season` picks one, or none.
- **The sky of the hour**: under a clear sky, dawn and dusk by the height of the sun, the stars and the moon at its real phase; the trees follow the season, in blossom, green, red or bare. Day or night stays the choice of your theme.
- **The weather**: clouds, rain, storm, snow or fog over the house, in its windows and in the garden, with the temperature outside.
- **Every room at a glance**: its temperature, what is wrong with it, the person who is there, the vacuum at work, the music.
- **To see to**: a water leak, smoke, gas or carbon monoxide first, then the jammed locks, the robots in trouble, the rooms to air (CO₂, fine particles, VOC, air quality), the alerts of Smart Comfort, and the doors and windows open for more than ten minutes, the fridge included.
- **What is heard**: a baby who cries or a pane that breaks, told by a camera or a detector, and someone at the door, each drawn in its room, with a button to see the camera.
- **A detector that no longer answers**: a leak, smoke, gas or carbon monoxide detector silent for an hour is to see to: it watches nothing. `expected_offline` names the devices whose silence is normal.
- **To empty**: a washing machine, a dryer or a dishwasher that has finished stays in the list until its door is opened, or until you mark it as emptied.
- **Running now**: the robots, the wet-dry vacuums, the media players and the appliances, with the time a machine ends, and a button to send a robot home or pause a player.
- **The house seen from another side**: a [view](#the-views) for each of these projects you have: Comfort, Security, Energy, Family, Rules, Network, Upkeep and the notifications. The rooms say something else, the list too, and a button opens the project.
- **All the cameras on the whole screen**: [a button beside the bell](#all-the-cameras) shows them side by side, live.
- **What comes from outside**: the [Info view](#the-info-view) gathers the weather and its alerts, the school, the calendars, the outings, the parcels, the next buses and trains, what is open nearby, the bins, the lists and the codes for a guest, and opens your installed card for each.
- **The car, the bins, the alarm**: the car away, parked or charging in the garage, the bins out when they are collected, and a siren on the house, green when the alarm is set, red when it rings.
- **Today**: the bins to take out and the next move of the shutters.
- **People**: who is home and, with a sensor that knows, in which room. With their Home Assistant picture, or a drawn face.
- **Buttons**: every light off, the shutters closed or opened (never a garage door nor a gate), and your own scripts and scenes.
- **I'm leaving**: what is still open or unlocked, to see to by hand, then one press turns off, closes and locks what is ticked. A garage door and a gate are never moved, and a lock whose door is open is left alone.
- **Good night**: the same list before going to bed. The night lights and the rooms of the children are left as they are, and the alarm can be armed for the night.
- **Replay the day**: a slider goes through the last 24 hours, the lights, the openings, the shutters, the screens and who was home, by day and by night.
- **A long press on a room** turns its lights on or off without opening it.
- **On a wall tablet** (`tablet: true`): a button for the full screen, back to the house (or the `default_view`) after a minute, dimmed at night.
- **A room opens at a tap**: its alerts, its environment, then its openings, its lights, its heating and air and its devices, a line each which says how they are and unfolds in place. Each is shown with [the overview or the mini card you have installed for it](#an-open-room), the lights and the shutters together in one, or on simple lines you can use as well. You can add any other card.
- **Clean this room**: in an open room, [a button sends the robot](#clean-this-room) there, then its row pauses it or sends it home.
- **The last 24 hours of a room**: its temperature, its CO₂, its humidity or its noise, a curve over the colours of its limits.
- **A link to a room**: `?room=kitchen` at the end of the address of the dashboard opens it.
- **A room for every device**: the visual editor lists what Home Assistant has in no area, and gives it a room in this card.
- **All of it corrected in the visual editor**: the drawing, the order and the place of a room, the kind of each opening, lamp, fan and appliance, the window of each shutter, the card and the style of each family.
- **Computer and phone**: on a wide screen the lists and the open room stand beside the house, on a phone they go under it, and in a view [the rooms stand in a strip](#on-a-phone) so that its list comes at once.
- **Light on your dashboard**: a light changes one picture, the updates of the rest of your home change nothing, and the page never moves by itself.

### House mini

The title, how many people are home, the lights on, the temperature, and the house at its right. A tap unfolds the whole card, a click elsewhere folds it back.

## Supported integrations

The card works with the entities of any integration, and gets more from these:

| Integration | What it brings |
|---|---|
| [Areas and floors](https://www.home-assistant.io/docs/organizing/) of Home Assistant | The rooms and the levels of the house |
| [Person](https://www.home-assistant.io/integrations/person/) | Who is home |
| [Weather](https://www.home-assistant.io/integrations/weather/) | The sky over the house and the temperature outside |
| Home appliances ([Home Connect](https://www.home-assistant.io/integrations/home_connect/), [SmartThings](https://www.home-assistant.io/integrations/smartthings/), [LG ThinQ](https://www.home-assistant.io/integrations/lg_thinq/), [Miele](https://www.home-assistant.io/integrations/miele/)…), or a plug that measures the power | The machines at work |
| [Fan](https://www.home-assistant.io/integrations/fan/) and [Cover](https://www.home-assistant.io/integrations/cover/) entities | The fans and the purifiers, the shutters, the blinds, the curtains and the awnings |
| [Climate](https://www.home-assistant.io/integrations/climate/) and [Humidifier](https://www.home-assistant.io/integrations/humidifier/) entities | The heating and the air conditioners, the humidifiers and the dehumidifiers |
| [Smart Comfort](https://github.com/juju35/ha-smart-comfort), [Energy Hub](https://github.com/juju35/ha-energy-hub), [House Rules](https://github.com/juju35/ha-house-rules), [Maintenance](https://github.com/juju35/ha-maintenance), [Security Panel](https://github.com/juju35/ha-security-panel), [Family Panel](https://github.com/juju35/ha-family-panel), [Starter](https://github.com/juju35/ha-starter) and [Notify Hub](https://github.com/juju35/ha-notify-hub) | [The views](#the-views) |
| [Alarm control panel](https://www.home-assistant.io/integrations/alarm_control_panel/), [Waste Collection Schedule](https://github.com/mampfes/hacs_waste_collection_schedule) or a calendar, the integration of your car | The siren, the bins, the car |
| The cards of [an open room](#an-open-room), such as [Room Cards](https://github.com/juju35/ha-room-card) 2.32.0 or later | What an open room is shown with |

## Prerequisites

- Home Assistant 2024.8 or later
- Areas, with their devices or entities in them; floors for a house on several levels

## Installation

<!-- ha-marketplace:exclude-start -->
### Via the Marketplace (recommended)

Click the button below to add the repository directly:

[![Add to the Marketplace](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-house-card&category=plugin)

Or manually:

1. Open **Settings → Marketplace → Add from link** (top right; this needs a GitHub account connected)
2. Add `https://github.com/juju35/ha-house-card` — Category: **Dashboard** (Lovelace)
3. Open **House Card** and click **Install**
4. Clear your browser cache and refresh

The Marketplace registers the dashboard resource for you (`/local/community/ha-house-card/ha-house-card.js`); the single file provides both cards.

### Manual

1. Download `ha-house-card.js` and the `ha-house-card.i18n.*.js` translation files from the [latest release](https://github.com/juju35/ha-house-card/releases/latest)
2. Copy them all to `/config/www/` (without the translation files, the card shows in English)
3. Go to **Settings → Dashboards → Resources** → Add resource:
   - URL: `/local/ha-house-card.js`
   - Type: **JavaScript Module**
4. Clear your browser cache and refresh
<!-- ha-marketplace:exclude-end -->

## Configuration

Nothing is required:

```yaml
type: custom:house-card
```

On a computer, give it room: a **Panel** view, or a section with a wide `column_span`. From 900 px the lists stand beside the house; from 560 px (a phone held sideways, a small tablet) they stay under it, with more rooms side by side than on a phone.

#### On a phone

The floors of a tall house are lower, so that the people, the buttons and the lists are not far under it. In a view (*Info*, *Comfort*, *Security*…) the rooms stand side by side in a strip that slides, those with something to say first: a tap opens one, a long press switches its lights. *House*, at the start of the strip, shows the whole house again, with what the view draws on it, and the button in its sky puts it back in the strip. The browser remembers which one you want.

On its side, the house stays at the left, as high as the screen, and the rest goes by at its right: the tabs, the lists, the open room.

A fuller example:

```yaml
type: custom:house-card
house_style: country
people:
  - entity: person.alex
    look: man
    room: sensor.alex_room
  - person.robin
actions:
  - name: Movie night
    icon: mdi:movie-open
    entity: script.movie
rooms:
  office:
    type: office
    order: 1
  cellar:
    place: basement
  living_room:
    lights:
      style: scene
    cards:
      - type: custom:vacuum-card
        entity: vacuum.robot
```

### Options

Both cards take the same options: those of the mini card are for the card it unfolds into.

| Option | Default | Description |
|---|---|---|
| `title` | *House* | The title of the header |
| `house_style` | `juju35` | The kind of house: `juju35`, `country`, `modern`, `apartment`, `chalet`, `coastal` or `cabin` |
| `exclude` | | Areas left out of the house (the eye of a room in the editor) |
| `people` | every person | The people shown, in their order. **YAML only** for the options below |
| `show_people` | `true` | Show who is home |
| `show_actions` | `true` | Show the buttons |
| `show_leaving` | `true` | Show the button *I'm leaving* |
| `show_night` | `true` | Show the button *Good night* |
| `show_replay` | `true` | Show the button *Replay the day* (it needs the history of Home Assistant) |
| `show_history` | `true` | In an open room, show its last 24 hours |
| `show_cameras` | `true` | Show the button of [all the cameras](#all-the-cameras), beside the bell |
| `show_lists` | `true` | Show *To see to* and *Running now* |
| `open_after` | `10` | Minutes before an open door or window is reported. It is drawn open at once |
| `thresholds` | see below | Limits of the air and of the comfort of the rooms |
| `views` | those installed | The [views](#the-views) to show: a list among `info`, `comfort`, `security`, `energy`, `family`, `rules`, `network`, `upkeep`, `notify` and `starter`, or `false` for none |
| `default_view` | `house` | The view the card opens on, and the one a [wall tablet](#options) comes back to: one of `views`, e.g. `info`. The house while its project is not there. A link to a room still opens the room, and the mini card follows it once unfolded |
| `alarm` | the first one | The alarm, `false` for none (**YAML only**) |
| `bins` | found | The sensors or calendars of the waste collection, `false` for none (**YAML only**) |
| `car` | found | An entity of the car. **YAML only**: `false` for none, or its entities, `{ tracker, battery, charging, plug }` |
| `weather` | the first one | The weather entity, `false` for a clear sky (**YAML only**) |
| `solar` | automatic | Solar panels on the roof: `true` or `false` |
| `season` | `auto` | The decorations: `christmas` (1 December to 6 January), `halloween` (15 October to 2 November), `spring` (20 March to 31 May, 21 September to 30 November in the southern hemisphere) or `none` |
| `tablet` | `false` | On a wall tablet: a button for the full screen, back to the house after a minute, then dimmed at night. A touch wakes it |
| `illustration_theme` | `auto` | `day` or `night` to keep one picture whatever the theme |
| `animations` | `true` | The animations and the transitions: `false` stops everything that moves in this card, as the reduced motion setting of the system does for all of them |
| `full_height` | `auto` | The card goes down to the bottom of the screen in a **Panel** view, kiosk mode included, and on the wall tablet: the sky over the house takes the height that is left, and on a low screen the house is smaller and the lists beside it scroll in their column. `true` does it in any view, `false` never (YAML only) |
| `use_cards` | `true` | Show an open room with your installed cards; `false`: with simple lines |
| `card_order` | | The order of the cards of an open room: `environment`, `history` (the last 24 hours), `safety`, `cameras`, `openings`, `covers`, `locks`, `lights`, `heating`, `air`, `media`, `appliances`, `robots`, `plugs`, and `cards` for your own cards. Those left out come after, in this order. A room has its own with `rooms.<area ID>.card_order` |
| `unfold` | | The cards unfolded as a room opens, by the same names: `lights: true` always, `plugs: false` never. The others are `auto`: unfolded when something in them is on, open, playing, running or wrong, folded when all is quiet. A room has its own with `rooms.<area ID>.unfold` |
| `show_remote` | `true` | In an open room, the remote of an Apple TV, a Philips TV or an Android TV, on its Media card (1.14.1 or later for the overview). For one room: `media: { show_remote: false }` |
| `recordings_admin_only` | `false` | In an open room, the recordings of the cameras for the administrators only, in the Home Camera and Baby Monitor cards. For one room: `cameras: { recordings_admin_only: true }`. It hides them here, it is not an access right: Home Assistant's media browser still lists them for every user, unless the integration of the camera refuses them |
| `cameras` | | The settings of the cameras of the open rooms: see [The settings of the cameras](#the-settings-of-the-cameras) |
| `camera_wall` | | Those of [all the cameras](#all-the-cameras) on the whole screen, when they differ |
| `card_style` | `none` | Their style: `none` without a picture, `neutral` with a plain scene, `scene` with the scene of the room |
| `group_lights`, `group_covers` | `true` | One card for all the lights, for all the shutters of a room |
| `language` | Home Assistant's | The language of the card |
| `info` | | What the [Info view](#the-info-view) shows |
| `rooms` | | What to correct for a room, by area ID: see [Correct what the card guesses](#correct-what-the-card-guesses) |
| `entities` | | What to correct for an entity |
| `expected_offline` | | The devices that are often offline, a list of device IDs, or of entities that stand for their device: no alert when they do not answer, and the [Network view](#the-views) lists them last without counting them. A smoke or leak detector named here is no longer reported when it stops answering |
| `actions` | | Your own buttons. **YAML only** |

### Thresholds

With [Smart Comfort](https://github.com/juju35/ha-smart-comfort) 4.19.0 or later, each room has the limits of its alerts there, and an alert turned off there says nothing here. What you set in the card comes first: for the whole house in the visual editor (**Limits**) or with `thresholds`, for one room with `rooms.<area ID>.thresholds` (**YAML only**).

The limits of the air of a room, a warning (light haze) then an alert (thick haze), in the unit of the sensor. They are those of the [Environment card](https://github.com/juju35/ha-room-card#environment), whose four values are read too.

```yaml
thresholds:
  co2: [1000, 1500]   # ppm
  pm25: [15, 35]      # µg/m³
  pm10: [45, 100]     # µg/m³
  voc: [300, 1000]    # µg/m³ (220 and 660 ppb)
  aqi: [100, 150]
```

And those of its comfort: too low, too high (the four values of the Environment card are read too). They are drawn in the room, without a line in *To see to*.

```yaml
thresholds:
  temperature: [16, 28]   # in the unit of the sensor; the cold only where people live
  humidity: [25, 70]      # %, 80 in a bathroom or a laundry room
  noise: [70, 85]         # dB
```

### People

| Option | Description |
|---|---|
| `entity` | The person |
| `name` | Another name |
| `look` | A drawn face in place of the picture: `man`, `woman`, `boy`, `girl`, `grandfather` or `grandmother` |
| `character` | Who is drawn in the room they are in: one of the six above (theirs by default, else the one of the room), or `false` for their face alone. **YAML only** |
| `eta` | A travel time sensor, in minutes: when the person is away, the card says when they are back |
| `room` | An entity whose state is the name or the ID of the area the person is in |

### Actions

An entity alone (`script.leaving`), or:

| Option | Description |
|---|---|
| `name`, `icon` | What the button shows |
| `entity` | A script, a scene, a button or an automation is run, anything else is toggled |
| `action`, `data` | An action to call instead (`alarm_control_panel.alarm_arm_away`), on `entity` when set |

### The views

Under the house, a bar shows it from another side, one for each of these projects that is installed. Nothing to set.

| View | Project | In the rooms | In the list |
|---|---|---|---|
| Comfort | [Smart Comfort](https://github.com/juju35/ha-smart-comfort) | Their comfort, what is wrong, the heating | The day inside and outside, the rooms to look at first |
| Security | [Security Panel](https://github.com/juju35/ha-security-panel) | What is open or unlocked, the motion, the cameras at work, the house under its dome when the alarm is set | The alarm, the openings, the locks with a button to lock, the cameras, the detectors, the last hours |
| Energy | [Energy Hub](https://github.com/juju35/ha-energy-hub) | What they draw, from their power sensors, and the wires that feed them | The sun, the home, the battery and the grid, now and over the day |
| Family | [Family Panel](https://github.com/juju35/ha-family-panel) | Who is where, and outside who is away or on the way home | The day of the calendars and the meals, the bins, what each child has to do, the vote |
| Rules | [House Rules](https://github.com/juju35/ha-house-rules) | What will turn off or close there, and when | What comes in the next hours, what was done today |
| Network | [Network Panel](https://github.com/juju35/ha-network-panel), for administrators | How many devices do not answer, the box and the access points where they are | The download and the upload, the devices connected, the box, the access points, the devices offline |
| Upkeep | [Maintenance](https://github.com/juju35/ha-maintenance) | What is due | The tasks and consumables, with a button to mark a task as done |
| The bell | [Notify Hub](https://github.com/juju35/ha-notify-hub) | | The latest notifications, those to acknowledge, the next digest |

What is urgent stays on the house itself, once: a task late or due within the week, a school note to sign, an alarm that rings.

Under the lists, [Starter](https://github.com/juju35/ha-starter) names the projects that would suit your home.

### All the cameras

The round button beside the bell shows every camera of the house on the whole screen, side by side and live, in as many columns as make them the largest. A tap on one shows it alone, with its controls; the button at the top, or Escape, comes back to the house. On an iPhone, which gives its screen to no page, the cameras cover the page.

It is the wall of [Home Camera](https://github.com/juju35/ha-camera) (4.33 or later), in the order of your rooms. The cameras in privacy mode are left out. The button shows when Home Camera is installed and the rooms have two cameras or more, unless all are in privacy mode; `show_cameras: false` takes it away.

### The settings of the cameras

They go to the cards that show the cameras, under the names they have there. `cameras` is for every open room; a room has its own in `rooms.<area ID>.cameras`, and all the cameras on the whole screen in `camera_wall`. Both take from `cameras` what they do not say. All are in the visual editor, but those marked YAML.

```yaml
type: custom:house-card
cameras:
  quality_entity: input_select.camera_quality
  fullscreen_quality: hd
  overlay_timeout: 5
rooms:
  terrace:
    cameras:
      columns: 1
      hide_overlay: [siren, light]
camera_wall:
  overlay_timeout: 3
```

| Option | Default | | Baby Monitor too |
|---|---|---|---|
| `quality_entity`, `hd_option`, `sd_option` | none, `HD`, `SD` | The quality selector: an `input_select` or a `select`, and its two options. Without it, the HD / SD switch of the card | |
| `fullscreen_quality` | `hd` | `hd`, `sd` or `same`: the stream of a camera alone in fullscreen | yes |
| `overlay_timeout` | `0` | Seconds without a touch before the name and the buttons fade out (`0`: never) | yes |
| `columns` | `2` | The columns of an open room; the whole screen chooses its own | |
| `aspect_ratio` | `16:9` | The shape of the images | |
| `show_badges`, `show_motion` | `true` | The privacy badges, the motion badge | |
| `hide_overlay` | | YAML: what to leave out of the images, as a list (`quality`, `sound`, `pip`, `ptz`, `talk`, `light`, `track`, `siren`…) | yes |
| `show_summary`, `snapshot_interval` | `true`, `10` | YAML: the line under the title; the seconds between two pictures of a second lens | |
| `recordings`, `frigate` | | YAML: as in the card | yes |

Each is explained in [Home Camera](https://github.com/juju35/ha-camera#options-reference) and in [Baby Monitor](https://github.com/juju35/ha-baby-monitor-card#configuration).

### The Info view

The first view gathers what comes from outside the house. Each family is found by itself, is unfolded when something concerns today, and is left out when it has nothing to say. A press on a tile opens your installed card under it, a second press or Escape closes it. Without the card, the details of Home Assistant open.

| Family | What it reads | The card it opens |
|---|---|---|
| `weather` | The weather entity and its forecast, the alerts of [Météo-France](https://www.home-assistant.io/integrations/meteo_france/) and [MeteoAlarm](https://www.home-assistant.io/integrations/meteoalarm/) | [Weather Card](https://github.com/juju35/ha-weather-card) |
| `saint` | [Saint of the Day](https://github.com/juju35/ha-saint-of-the-day): a line, with the name day of tomorrow | Its card |
| `school` | A calendar of school holidays, known by its name, and [Holiday](https://www.home-assistant.io/integrations/holiday/); the next lunch of [School Canteen](https://github.com/juju35/ha-school-canteen) | [Family Day Card](https://github.com/juju35/ha-family-day-card), the card of the canteen |
| `agenda` | Your calendars (local, Google, CalDAV, remote…), seven days ahead | [Calendar Card](https://github.com/juju35/ha-calendar-card) |
| `outings` | The next outings of [Sorties France](https://github.com/juju35/ha-sorties-france) and the next film of each cinema of [Cinema Showtimes](https://github.com/juju35/ha-cinema-showtimes) | Their cards |
| `parcels` | [Parcel](https://github.com/juju35/ha-parcel) | Its card, for this parcel alone |
| `transport` | [Public Transport](https://github.com/juju35/ha-public-transport), [DB Infoscreen](https://github.com/FaserF/ha-db_infoscreen) | Its card, [Train Board Card](https://github.com/juju35/ha-train-board-card) |
| `nearby` | The shops of [Shop Hours](https://github.com/juju35/ha-shop-hours), the nearest open pharmacy of [Pharmacies France](https://github.com/juju35/ha-pharmacies-france), [Déchetteries France](https://github.com/juju35/ha-dechetteries-france), the nearest free point of [Charging Stations France](https://github.com/juju35/ha-charging-stations-france), the cheapest fuels of [Carburants France](https://github.com/juju35/ha-carburants-france), the bans reported by [Baignades France](https://github.com/juju35/ha-baignades-france) | Their cards |
| `bins` | The waste collection, as in the house | [Waste Card](https://github.com/juju35/ha-waste-card) |
| `lists` | The to-do lists with something to do | [To-do Card](https://github.com/juju35/ha-todo-card) |
| `share` | A Wero link and a Wi-Fi, to be given | [Wero Card](https://github.com/juju35/ha-wero-card), [Wi-Fi Card](https://github.com/juju35/ha-wifi-card), large over the page |
| `cards` | Any other card | |

Nearby, what is open comes first, the first to close on top, amber in its last hour. On a day the published hours say nothing of, such as a public holiday, the tile says *Hours not confirmed*. A bathing ban is told when one is reported; without one, the card never says that you may swim. `fuels` chooses the fuels shown among those Carburants France follows (**Fuels** in the visual editor): each has the cheapest station, and opens the card sorted by its price.

The view shows as soon as there is more to say than the weather, the bins and the name day. The visual editor sets it under **Info view**; in YAML:

```yaml
type: custom:house-card
info:
  order: [weather, agenda, cards]   # the others come after
  hide: [bins]
  unfold:
    transport: true                 # always; false: never; auto by default
  city: Riverside                   # false for none
  calendars: [calendar.family]      # instead of those found
  lists: [todo.shopping]
  fuels: [SP98]                     # the fuels of Nearby, in this order; the first two by default
  wero:                             # the options of Wero Card
    url: https://example.com/your-wero-link
  wifi:                             # the options of Wi-Fi Card
    ssid: Guests
    password_entity: input_text.guest_wifi
  cards:                            # any card
    - type: custom:saint-of-the-day-mini-card
  options:                          # YAML only: the options of the card a family opens
    school:
      school_days: [mon, tue, thu, fri]
```

Under the title, the header tells your town and what comes first: the next bus with its line and its time, the parcels of the day… The town is the name of the weather entity of [Météo-France](https://www.home-assistant.io/integrations/meteo_france/); with another integration, write it in `city` (**Town** in the visual editor).

A Wi-Fi password written here can be read by whoever can open the dashboard: `password_entity` keeps it out of it.

### What is heard, who rings

A `binary_sensor` of the class `sound` is read by its name, in the languages of the card: *baby crying* is a cry, *glass break* a broken pane, a dog that barks is nothing. The cry is said until two minutes after the last one, the pane for ten minutes. A doorbell is an `event` of the class `doorbell`, or an event or a sensor named so: it is drawn at the entrance when the house has one, for a minute and a half. The button opens the camera of the same device, else the one of the room.

`entities.<entity ID>.as` corrects it (`cry`, `glass`, `doorbell`), and `hidden` leaves it out.

### Good night

The button makes the list of what is still on, open or unlocked, as *I'm leaving* does, and does what is ticked. It leaves alone the night lights, known by their name, and the lights, the shutters and the screens of the rooms of the kinds `baby`, `kids` and `teen`: the list names them. The alarm is offered when it can be armed for the night without a code, and is not ticked.

### Clean this room

In an open room, the row of the robot vacuum, among the devices, has a button that sends it there (the action `vacuum.clean_area`). The row then says what it does and what it has cleaned, with a pause and the way back to its base. While it works there, it comes first when the room is opened.

With several robots, only those whose map knows the room are offered, and among them those whose base is on the same floor. When more than one is left, each has its row and its button: press the one you want. It shows when the robot knows that action and its map is matched with your areas: in Home Assistant, open the robot, then its settings, and give an area to each room of its map.

### A link to a room

`?room=` and the ID or the name of an area opens the room with the dashboard: `/lovelace/home?room=kitchen`, from a notification, a button or a bookmark.

```yaml
type: button
name: Kitchen
tap_action:
  action: navigate
  navigation_path: /lovelace/home?room=kitchen
```

### An open room

On a phone it takes the place of the house: the arrow, or a swipe from the left edge of the screen, goes back to it. On the house the swipe does what it always did (the sidebar, in the app of Home Assistant).

Its header has the temperature, the humidity and who is there. What needs a look comes first: the gravest beside the name of the room, with the number of the others, then a tile for each.

Under the alerts come the cards of the room, one for each kind of things: its environment and its detectors first, then what is open, lit, warm, and what runs (`card_order`). Each folds on its own header, which says how it is (*4 of 6 on*, *2 alerts*) and keeps its buttons. As the room opens, a card is unfolded when something in it is on, open, playing, running or wrong, and folded when all is quiet; `unfold` says otherwise, for the house or for a room. The overviews need their versions of the end of December 2026 to fold (Light 1.9, Cover 1.22, Opening 1.10, Heating 1.28, Climate & Air 2.38, Media 1.15, Vacuum 2.33, Smart Appliance 2.27, Smart Lock 1.15, Power Device 1.18, Safety 1.11, Room Cards 2.34); before them, they stay unfolded. Each kind of things is shown with its overview, one card for all of them, when it has one, else with the first of these mini cards that is installed and knows the device, else on simple lines:

| | Card |
|---|---|
| `openings` | [Opening Overview](https://github.com/juju35/ha-opening-card), else Opening |
| `covers` | [Cover Overview](https://github.com/juju35/ha-cover-card) (1.21 or later), else Cover, one for all of them |
| `locks` | [Smart Lock Overview](https://github.com/juju35/ha-smartlock-card) (1.14 or later), else Smart Lock |
| `lights` | [Light Overview](https://github.com/juju35/ha-light-card) (1.7 or later), else [Room Lights](https://github.com/juju35/ha-room-card) or Light, one for all of them |
| `measures` | [Room Environment](https://github.com/juju35/ha-room-card#environment): the air, the noise and the light of the room, with its temperature and its humidity, by the [limits](#thresholds) of the room. Not for a room that measures only these two, already in its header |
| `heating` | [Heating Overview](https://github.com/juju35/ha-heating-card), else Heating; for what cools, [Climate & Air Overview](https://github.com/juju35/ha-climate-air-card) (2.36.0 or later), else Air Conditioner |
| `air` | The same [Climate & Air Overview](https://github.com/juju35/ha-climate-air-card), with what cools, else Fan, Air Purifier, Humidifier, Ventilation |
| `media` | [Media Overview](https://github.com/juju35/ha-media-card) (1.14 or later), else Media |
| `robots` (the wet-dry vacuums too) | [Vacuum Overview](https://github.com/juju35/ha-vacuum-card) (2.32 or later), else Vacuum; [Mower](https://github.com/juju35/ha-mower-card) |
| `appliances` | [Smart Appliance Overview](https://github.com/juju35/ha-smart-appliance-card) (2.26 or later), else Smart Appliance; [Power Device Overview](https://github.com/juju35/ha-power-device-card) (1.16 or later), else Power Device, for an appliance on a plug that measures its power |
| `plugs` | The same Power Device Overview, else Power Device: the switches Home Assistant knows as outlets, those HomeKit does and those named as a plug, but the one of an appliance already shown, and those named as a light, which are among the lights. For another switch: `as: plug` |
| `cameras` | [Baby Monitor](https://github.com/juju35/ha-baby-monitor-card), in its mini card, for the camera of a baby; [Home Camera](https://github.com/juju35/ha-camera), live, one card for the others, or for all when Baby Monitor is not installed. The chevron of Baby Monitor (1.16 or later) goes from its compact view to its full card and back; Home Camera does not fold |
| `safety` | [Safety](https://github.com/juju35/ha-safety-card): the smoke, carbon monoxide, gas and water leak detectors, with their battery |

The name of a family sets it for one room, over `card_style`, `group_…` and `use_cards`:

```yaml
rooms:
  living_room:
    style: scene          # the cards of this room: none, neutral or scene
    scene: cinema         # as another kind of room
    lights:
      card: light         # auto, one of its cards, lines or none
      group: false
    covers: lines         # the short form of card: lines
```

`group: false`, for the lights and the shutters, gives each its own mini card.

`card` takes `opening-overview`, `cover-overview`, `smartlock-overview`, `light-overview`, `heating-overview`, `climate-air-overview`, `media-overview`, `vacuum-overview`, `smart-appliance-overview`, `power-device-overview`, `room-lights`, `light`, `cover`, `opening`, `smartlock`, `heating`, `climate-air-aircon`, `climate-air-fan`, `climate-air-purifier`, `climate-air-humidifier`, `climate-air-ventilation`, `media`, `vacuum`, `mower`, `smart-appliance`, `power-device`, `safety`, `baby-monitor`, `home-camera`, `home-camera-mini` (still pictures, the live once pressed) or `room-environment`. A card without the style asked for keeps its own picture: the editor says so. The Mower and Power Device cards have no scene to choose; the others need Opening 1.8, Cover 1.20, Smart Lock 1.13, Heating 1.26, Climate & Air 2.35, Vacuum 2.30 and Smart Appliance 2.25 or later.

With one of these cards installed (those of Room Cards left aside), every room opens on its cards. The whole [Room card](https://github.com/juju35/ha-room-card#room) is shown instead with `card: true`, or its options, and by itself when you have none of them.

### Correct what the card guesses

Nothing the card works out by itself is final. In the visual editor, **Rooms and illustrations** has a line per room, by floor: drag it to change its order, press its drawing to choose another, the eye to leave it out, and ⋮ for its place, its sensors and all that was found in it, with the kind of each thing. A red dot marks what you corrected, and one button puts the rooms back to automatic.

**A room** (`rooms.<area ID>`):

| Option | Description |
|---|---|
| `name` | Another name |
| `type` | Its picture: `living`, `lounge`, `open_plan` (kitchen, table and sofa in one), `kitchen`, `dining`, `office`, `games`, `cinema`, `gym`, `bedroom`, `baby`, `kids`, `teen`, `guest`, `bathroom`, `toilet`, `laundry`, `hall`, `corridor`, `garage`, `workshop`, `cellar`, `attic`, `facade`, `garden`, `pool`, `terrace`, `balcony` or `veranda` |
| `model`, `paint` | In a garage: your own car, one of the 456 of the [catalogue](https://juju35.github.io/vehicle-images/), by its id (`renault-espace`), and its paint, a hex colour (`"#335688"`; the drawing's own by default). In the visual editor, under ⋮ |
| `place` | `house`, `attic`, `basement` or `outside` |
| `floor` | Its floor: `0` for the ground floor, `1` above, `-1` below |
| `order` | Its rank among the rooms of its floor, from left to right |
| `temperature`, `humidity` | The sensor to show. By itself, the card leaves out the temperature of a thermostat when the room has another sensor |
| `character` | Who is drawn there when a sensor sees motion: `man`, `woman`, `boy`, `girl`, `grandfather` or `grandmother`, or `false` for nobody. Not set: the one of the kind of room |
| `tv` | A television in the drawing: `true` or `false`. Not set: the ones of Home Assistant, and one turned off in a living room without any |
| `map_name` | The name of this room on the map of the robot, when it is another one |
| `thresholds` | Its own [limits](#thresholds). **YAML only** |
| `hidden` | `true` to leave it out, as `exclude` does |
| `style`, `scene`, `lights`, `covers`… | How it is shown when open: see [An open room](#an-open-room) |
| `card_order` | The order of its cards, in place of the one of the house |
| `unfold` | Its cards unfolded or not as it opens, over those of the house |
| `card` | `true` for the [Room card](https://github.com/juju35/ha-room-card#room) in place of the cards, `false` for never. Its options instead of `true` are **YAML only** |
| `cards` | Other cards shown with its own, of any kind. In the visual editor, **Other cards** of the room adds one with the card picker of Home Assistant, sets it by its form or in YAML, moves it or deletes it |

**An entity** (`entities.<entity ID>`), `hidden`, or:

| Option | Description |
|---|---|
| `as` | What it is: `light`, `shutter`, `door`, `window`, `motion`, `panel` (the electrical panel), `leak`, `smoke`, `gas`, `co`, `temperature`, `humidity`, `noise`, `illuminance`, `co2`, `pm25`, `pm10`, `voc`, `aqi`, `climate`, `fan`, `humidifier`, `player`, `tv`, `robot`, `lock`, `camera`, `plug` (a smart plug), `cry`, `glass`, `doorbell`, or an appliance: `washer`, `dryer`, `dishwasher`, `oven`, `hob`, `microwave`, `coffee`, `fridge` (its door) |
| `opening` | The kind of an opening: `window` (two sashes), `window_single` (one), `bay`, `french` (a French door with two leaves), `french_single` (with one), `roof`, `entry`, `inner`, `garage` or `gate`; of a cover: `roller`, `swing`, `venetian`, `shade`, `curtains` or `awning` |
| `window` | The entity of the window a cover is on, `false` for a window of its own |
| `order` | Its rank among those of its kind in the open room: the lights, the openings, the radiators… For an opening, in the drawing too, from left to right |
| `camera` | `baby` or `home`: the card a camera is shown with. By itself, `baby` for one named so (*baby*, *nursery*, *babyphone*…), one of Nanit or Owlet, or one in a room of the kind `baby` |
| `fan` | What stirs the air is drawn as: `ceiling`, `stand`, `tower` (fans), `purifier`, `humidifier`, `dehumidifier`, `split` or `portable` (air conditioners) |
| `lamp` | The kind of a lamp: `ceiling`, `pendant`, `spot`, `floor`, `table`, `desk`, `wall`, `strip`, `string` or `outdoor` |
| `plug` | What is on a smart plug, as [Power Device Card](https://github.com/juju35/ha-power-device-card) names (`kind`) it: `tv`, `network_switch`, `coffee`…, with its model after a slash (`fridge/wine`). In the visual editor, among its pictures (1.18 or later); without it, found from the name |
| `picture` | The model it is drawn as in the cards of its room, as its own card names it: the `illustration` of Climate & Air and of Heating (`portasplit`, `stove`…), the `image` of Vacuum and of Smart Lock (`roborock.vacuum.a72`, `keypad`…), the `opening_type` of Opening, the `device_class` of Cover, the `kind` of Light, the `picture` of Media and of Smart Appliance. In the visual editor, among the pictures of that card, from these versions on: Climate & Air 2.39, Heating 1.29, Vacuum 2.34, Opening 1.11, Cover 1.24, Light 1.10, Media 1.16, Smart Appliance 2.28, Smart Lock 1.16. The drawing of the house does not change |
| `finish` | Its colour, for a vacuum (`white`, `dark`) or a lock (`white`, `black`, `steel`) |
| `room` | The area ID of its room. An entity without an area, or hidden in Home Assistant, is then shown |
| `name` | Another name |

```yaml
type: custom:house-card
rooms:
  garage:
    model: renault-espace
    paint: "#335688"
  office:
    type: workshop
    floor: 1
    temperature: sensor.office_desk_temperature
entities:
  sensor.boiler_room_probe: hidden
  switch.sideboard:
    as: light
    lamp: floor
  sensor.plug_3_power:
    as: washer
  cover.bedroom_left:
    opening: swing
    window: binary_sensor.bedroom_window_left
  cover.yard:
    opening: garage
    room: garage
    name: Sectional door
```

The cars are drawn by [juju35/vehicle-images](https://github.com/juju35/vehicle-images) and served by [jsDelivr](https://www.jsdelivr.com): only the one you chose is loaded, and none without a `model`. Without internet access the garage keeps the car of the card.

## Screenshots

### The house

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house.png" alt="The house on a computer" width="420"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-dark.png" alt="The house on a computer, dark theme" width="420">

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-phone.png" alt="The house on a phone" width="260"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-phone-dark.png" alt="The house on a phone, dark theme" width="260">

### The kinds of houses

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-country.png" alt="A country house" width="260"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-country-dark.png" alt="A country house, dark theme" width="260">

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-modern.png" alt="A modern house" width="260"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-modern-dark.png" alt="A modern house, dark theme" width="260">

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-apartment.png" alt="An apartment" width="260"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-apartment-dark.png" alt="An apartment, dark theme" width="260">

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-chalet.png" alt="A chalet" width="260"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-chalet-dark.png" alt="A chalet, dark theme" width="260">

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-coastal.png" alt="A seaside house" width="260"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-coastal-dark.png" alt="A seaside house, dark theme" width="260">

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-cabin.png" alt="A mobile home" width="260"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-cabin-dark.png" alt="A mobile home, dark theme" width="260">

### A room, open

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-room.png" alt="The living room, open" width="260"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-room-dark.png" alt="The living room, open, dark theme" width="260">

### A room, open, with the mini cards

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-cards.png" alt="The living room open, a card for each kind of things" width="420"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-cards-dark.png" alt="The openings of the living room, each with its card, dark theme" width="420">

And with the scene of the room behind each card (`card_style: scene`):

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-scenes.png" alt="The openings of the living room, each with its card and the scene of the room (card_style: scene)" width="420"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-scenes-dark.png" alt="The openings of the living room, each with its card and the scene of the room (card_style: scene), dark theme" width="420">

### Openings, shutters, fans, air conditioners and humidifiers

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-openings.png" alt="Several windows and doors in a room, their shutters, the fans" width="260"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-openings-dark.png" alt="Several windows and doors in a room, their shutters, the fans, dark theme" width="260">

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-fans.gif" alt="The ceiling fan and the standing fan of a bedroom turning" width="400"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-fans-dark.gif" alt="The ceiling fan and the standing fan of a bedroom turning, by night" width="400">

### The rooms in the visual editor

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-editor.png" alt="The openings of a room, each with its kind to correct" width="300"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-editor-dark.png" alt="The openings of a room, each with its kind to correct, dark theme" width="300">

### The views

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/view-energy.png" alt="The view of the energy" width="480"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/view-energy-dark.png" alt="The view of the energy, dark theme" width="480">

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/view-info.png" alt="The Info view" width="260"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/view-info-dark.png" alt="The Info view, dark theme" width="260">

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/view-comfort.png" alt="The view of the comfort" width="260"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/view-comfort-dark.png" alt="The view of the comfort, dark theme" width="260">

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/view-security.png" alt="The view of the security" width="260"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/view-security-dark.png" alt="The view of the security, dark theme" width="260">

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/view-family.png" alt="The view of the family" width="260"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/view-family-dark.png" alt="The view of the family, dark theme" width="260">

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/view-rules.png" alt="The view of the rules" width="260"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/view-rules-dark.png" alt="The view of the rules, dark theme" width="260">

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/view-upkeep.png" alt="The view of the upkeep" width="260"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/view-upkeep-dark.png" alt="The view of the upkeep, dark theme" width="260">

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/view-notify.png" alt="The notifications" width="260"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/view-notify-dark.png" alt="The notifications, dark theme" width="260">

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/view-network.png" alt="The view of the network" width="260"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/view-network-dark.png" alt="The view of the network in the dark" width="260">

### The sky at dusk

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-dusk.png" alt="The house at dusk, the sun low and the clouds pink" width="420"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-dusk-dark.png" alt="The house at dusk, the sun low and the clouds pink, dark theme" width="420">

### What is heard

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-heard.png" alt="A baby cries, someone rings, a detector no longer answers" width="260"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-heard-dark.png" alt="A baby cries, someone rings, a detector no longer answers, dark theme" width="260">

### The last 24 hours of a room, and the robot to clean it

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-day.png" alt="The CO₂ of the living room over a day, and the button that sends the robot" width="260"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-day-dark.png" alt="The CO₂ of the living room over a day, and the button that sends the robot, dark theme" width="260">

### Before going to bed

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-night.png" alt="What is still open or on before going to bed" width="260"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-night-dark.png" alt="What is still open or on before going to bed, dark theme" width="260">

### Before leaving, the day again

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-leaving.png" alt="What is still open or on before leaving" width="260"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-leaving-dark.png" alt="What is still open or on before leaving in the dark" width="260">

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-replay.png" alt="The evening before, replayed" width="420"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-replay-dark.png" alt="The evening before, replayed in the dark" width="420">

### The robot in the room it cleans, a dishwasher to empty

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-robot.png" alt="The robot in the bedroom, the dishwasher to empty" width="260"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-robot-dark.png" alt="The robot in the bedroom, the dishwasher to empty in the dark" width="260">

### The seasons

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-christmas.png" alt="The house at Christmas" width="420"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-christmas-dark.png" alt="The house at Christmas in the dark" width="420">

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-halloween.png" alt="The house at Halloween" width="420"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-halloween-dark.png" alt="The house at Halloween in the dark" width="420">

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-spring.png" alt="The house in spring" width="420"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-spring-dark.png" alt="The house in spring in the dark" width="420">

### The car away, the bins out, the alarm ringing

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-alarm.png" alt="The car away, the bins out, the alarm ringing" width="480"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-alarm-dark.png" alt="The car away, the bins out, the alarm ringing, dark theme" width="480">

### Air that wants changing

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-air.png" alt="Stale air in a bedroom, fine particles in the kitchen" width="260"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-air-dark.png" alt="Stale air in a bedroom, fine particles in the kitchen, dark theme" width="260">

### What goes on in the rooms

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-states.png" alt="Heat, cold, damp, noise, smoke, a leak, a door unlocked, a garage open" width="260"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-states-dark.png" alt="Heat, cold, damp, noise, smoke, a leak, a door unlocked, a garage open, dark theme" width="260">

### The weather

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-rain.png" alt="Rain over the house" width="260"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-rain-dark.png" alt="Rain over the house, dark theme" width="260">

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-snow.png" alt="Snow over the house" width="260"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-snow-dark.png" alt="Snow over the house, dark theme" width="260">

### The mini card

<img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-mini.png" alt="The mini card" width="360"> <img src="https://raw.githubusercontent.com/juju35/ha-house-card/main/screenshots/house-mini-dark.png" alt="The mini card, dark theme" width="360">

## How it works

- **Rooms**: the areas with at least one light, cover, opening, detector, thermostat, media player, robot, wet-dry vacuum, lock, temperature or humidity in them. Hidden entities and configuration or diagnostic entities are skipped. Without floors in Home Assistant, the bedrooms go upstairs when one level is not enough.
- **Kind of room**: from the name of the area in any of the languages of the card, else from its icon, else a plain sitting room. Every guess [can be corrected](#correct-what-the-card-guesses).
- **Temperature**: the sensor chosen for the area in Home Assistant, else the middle one of its sensors, the inside of a fridge or an oven left out, else the thermostat. The header gives the mean of the rooms people live in, without the attic, the basement nor the garden.
- **Air**: of several sensors of one kind, the worst counts. An alert of Smart Comfort for the room shows as long as it lasts, unless the card has limits of its own (`thresholds`).
- **Lamps**: the kind comes from the icon of the light, else from its name, else it hangs from the ceiling. A group is left out when its lamps are there by themselves; eight are drawn at most in a room.
- **Openings**: their kind comes from their class, else from their name in the languages of the card. A cover goes on the window of the same device, else of the same name (*Garden window*, *Garden shutter*), else on the next one; without a sensor, a window is drawn for it. When a room has more openings than its walls hold, the open ones are drawn first and the others counted. A group of covers is not drawn once more.
- **Fans**: a ceiling, tower or standing fan or a purifier by the name or the icon; the extractor of a bathroom or a kitchen is not drawn. The blades do not turn when your device asks for fewer animations.
- **Air conditioners**: a thermostat that can cool or dry, on the wall, or on the floor when its name says it is portable. **Humidifiers and dehumidifiers**: by their class or their name.
- **Appliances**: known by the name of their device, at work by the state of their sensor, else by the power they draw (from 10 W, until five minutes under 4 W). A smart plug is one with `as: washer` on its power sensor.
- **Car**: the device with an odometer and a tracker or a battery; a phone is never one. It is drawn in the first garage. **Bins**: Waste Collection Schedule, else a calendar or a date sensor named like one, shown the day before and the day itself.
- **Views**: a view reads the sensors of its project; the security, which has none, is told from the openings, locks, detectors and cameras of your rooms, and the family from the inventory of Family Panel, its calendars and its vote; the flow of Energy Hub and the hourly means of the temperatures are asked for only while their view is open. What a room draws counts one sensor a device, without what makes, stores or meters the energy of the home.
- **Who is there**: someone is drawn in a room where a sensor sees motion, or where someone known is, doing what is done there: a cook in the kitchen, a gardener in the garden, a child with a teddy bear in their room… Someone known looks like their `look` or their `character`. A motion sensor does not say who moves, and the card never guesses it from who is home: choose who is drawn in a room with its `character`. Someone said away by mistake is still shown where their `room` places them, as long as something moves there and that sensor has given news since they left: one that stayed on their last room is not believed. What is wrong in the room is drawn in their place.
- **Shutters button**: the covers with the class `shutter`, `blind`, `shade` or `curtain`, or without a class but named like one, never what is called a door or a gate. A garage door shown as a shutter takes `opening: garage`.
- **Attic**: under the open roof of the juju35 house, on the top floor of the others. A basement is dug under the houses that have one: under a modern house, an apartment or a mobile home, it is the lowest level.
- **Drawings**: each room is one picture, kept by what it shows, so a state seen before is not drawn again.

## Development

```bash
npm install
npm run build        # bundles src/ into dist/ha-house-card.js and stamps the version of package.json
npm run check        # builds and checks the bundle (run in CI)
npm test             # the tests; those of the scroll position and the redraws need Chromium (CHROMIUM_PATH)
npm run screenshots  # renders the captures with mock data into screenshots/
```

`src/house-art/` holds the drawings, `src/house-card/` the card; the build assembles them into the file the Marketplace installs, with the visual editor, the other kinds of houses, the Christmas tree and the languages in files of their own next to it, loaded when they are needed. `dist/` is not committed: CI builds it, and the release workflow attaches it to the release. The **Screenshots** workflow renders the captures on each pull request and commits them.

### Releasing

1. Bump `version` in `package.json`, then run `npm install` for `package-lock.json`
2. Add a `## <version> - <date>` section at the top of [CHANGELOG.md](https://github.com/juju35/ha-house-card/blob/main/CHANGELOG.md)
3. Merge to `main`, then run the **Release** workflow by hand (`gh workflow run release.yml`)

## Translations

The card follows the language of Home Assistant. Currently supported:

| Language | Code |
|---|---|
| Français | `fr` |
| English | `en` |
| Deutsch | `de` |
| Español | `es` |
| Српски | `sr` |
| Srpski (latinica) | `sr-Latn` |
| Italiano | `it` |
| Nederlands | `nl` |
| Português (Portugal) | `pt` |
| Polski | `pl` |
| Română | `ro` |
| Dansk | `da` |
| Svenska | `sv` |
| Български | `bg` |
| Русский | `ru` |
| Українська | `uk` |
| Magyar | `hu` |
| Slovenčina | `sk` |
| Čeština | `cs` |
| Slovenščina | `sl` |
| Latviešu | `lv` |
| Ελληνικά | `el` |

A regional variant uses its base language (`fr-FR` → `fr`, `de-CH` → `de`, and `pt-BR` → `pt`, European Portuguese); a language without translations falls back to English.

Contributions for additional languages are welcome!

## License

[MIT](https://github.com/juju35/ha-house-card/blob/main/LICENSE)

## Support

If you find this project useful, you can support its development:

<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="50"></a>
