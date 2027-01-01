# Changelog

## 1.25.0 - 2027-01-01

### Features
- **Choose your fuels**: `info.fuels` names those shown under *Nearby*, in your order, instead of the first two that Carburants France follows. In YAML and in the visual editor, under **Info view**. A press opens the card on these fuels, sorted by the price of the one pressed.

## 1.24.1 - 2027-01-01

### Fixes
- **`default_view`**: a card touched while Home Assistant starts stays on what it shows, the view no longer comes over it once its project is there.
- **`tablet: true` on a phone**: the page no longer moves up by itself when the card, left alone, comes back to its view.

## 1.24.0 - 2027-01-01

### Features
- **Nearby**, in the Info view: the shops, the nearest open pharmacy and the recycling centre with the time they close or open, a free charging point, the cheapest fuels and the bathing bans reported, from Shop Hours, Pharmacies France, Déchetteries France, Charging Stations France, Carburants France and Baignades France. On a public holiday, hours nobody confirms are said so.
- **Outings**: the next outings and the next film of each cinema, by their time, from Sorties France and Cinema Showtimes.
- **The lunch of the school** among the tiles of the school, from School Canteen, and **the name day** on a line of its own, from Saint of the Day.
- Each is found by itself, opens your installed card, and is moved, unfolded or hidden like the other families.
- **`default_view`**: the card opens on one of its views, `info` for instance, and a wall tablet comes back to it. A link to a room still opens the room, and the mini card follows it once unfolded. In YAML and in the visual editor (#50).
- **`animations: false`**: stops everything that moves in one card, its animations and its transitions, and keeps its states and its buttons. In YAML and in the visual editor, for the full card and the mini card. Nothing changes without it, and the reduced motion setting of the system still stops them everywhere.

## 1.23.0 - 2027-01-01

### Features
- **Devices that are often offline**: `expected_offline` names those whose silence is normal, such as a plug put away or a Christmas garland. They raise no alert, neither in *To see to* nor in their room, and the Network view no longer counts them: it lists them last, in grey. In the visual editor, under **Advanced**.

### Fixes
- On an unfolded phone that is almost a square, the house no longer changes its place as the bar of the browser comes and goes while the page scrolls.

## 1.22.1 - 2027-01-01

### Fixes
- On an unfolded phone, the house beside the lists is as high as the screen: its floors are higher and long names of rooms go on two lines. It stood small at the top, over an empty space.

## 1.22.0 - 2026-12-31

### Features
- **On a phone, the house leaves room for what is under it.** The floors of a tall house are lower, and in a view (*Info*, *Comfort*, *Security*…) the rooms stand side by side in a strip that slides, those with something to say first: the list of the view comes at once. *House*, at the start of the strip, puts the whole house back, and the browser remembers it.
- **A phone on its side** has the house at the left, as high as the screen, and what is read at its right: the tabs, the lists, the room you open. It showed the roof alone. The layout stays the same on a tablet, on a computer or in a narrow column of a wide screen.
- **Clean this room** is on the row of the robot, with the devices of the room, in place of a wide button over them. It says that the request is sent, and can be pressed again at once if Home Assistant refuses it. A robot at work in a room comes first when that room is opened. With several robots, those of the floor are offered, each with its button, and never one whose map does not know the room.

### Fixes
- The last 24 hours of a room without any history no longer keep an empty space.

## 1.21.0 - 2026-12-31

### Features
- **Your town in the Info view**, in its header and with the weather. It is found by itself with Météo-France; `info.city` sets it with another integration, or takes it away (`false`).

### Fixes
- The header of the Info view tells the next bus or train by its line, its destination and its time. It listed the destinations alone, which read as a list of towns.

## 1.20.0 - 2026-12-31

### Features
- **Good night**: a button makes the list of what is still on, open or unlocked before going to bed, and does what is ticked. The night lights and the rooms of the children are left as they are, and the alarm can be armed for the night. `show_night: false` takes the button away.
- **A baby who cries, a pane that breaks, someone at the door**: drawn in their room and said in *To see to*, with a button to see the camera. They are found by themselves among the sounds of the cameras and the doorbells; `entities.<entity ID>.as` corrects them (`cry`, `glass`, `doorbell`).
- **A detector that no longer answers** (leak, smoke, gas, carbon monoxide) is to see to after an hour.
- **Clean this room**: in an open room, a button sends there a robot vacuum whose map is matched with your areas, then its row pauses it or sends it home.
- **The last 24 hours of a room**: its temperature, its air, its humidity or its noise, a curve over the colours of its limits. `show_history: false` takes it away.
- **A link to a room**: `?room=kitchen` at the end of the address of the dashboard opens it.
- **The sky of the hour**: under a clear sky, dawn and dusk by the height of the sun, and the moon at its real phase. Day or night is still said by the theme.
- **New clouds, trees, gulls, sun and moon**, those of the [Seasons theme](https://github.com/juju35/ha-seasons). The trees follow the season: in blossom, green, red or bare.
- The building (`house_style: apartment`) stands alone in its street, between two trees: its sky is seen.

## 1.19.0 - 2026-12-30

### Features
- **On a phone, a swipe from the left edge of the screen leaves an open room for the house**, as in any app: in the app of Home Assistant, where it no longer opens the sidebar while a room is open, and in the browser. The back button of Android does the same. On the house, nothing changes.
- **Back on the house on a phone, the page is at its top**, however far the room was read.
- **The settings of the cameras**, for the house (`cameras`), for one room (`rooms.<area ID>.cameras`) and for all the cameras on the whole screen (`camera_wall`), in the visual editor too: the quality selector, the quality in fullscreen, the seconds before the buttons fade out, the shape of the images, the columns, the badges. In YAML, also the buttons to leave out (`hide_overlay`), the recordings and Frigate.

### Performance
- The JavaScript files of the release are minified: they are about a quarter smaller, so dashboards download and read them faster. Nothing else changes.
- A camera that renews its token no longer has the whole house read again, and the card of the cameras keeps its streams while its options are changed.

## 1.18.0 - 2026-12-30

### Features
- **The model of each device is chosen in the visual editor**, among the pictures of its own card: robot vacuums, heating, air conditioners, purifiers, humidifiers and fans, openings, shutters, lights, media players, appliances and locks, as the smart plugs already were. In YAML, `picture` and `finish` of an entity. The cards have to be in these versions or later: Climate & Air 2.39, Heating 1.29, Vacuum 2.34, Opening 1.11, Cover 1.24, Light 1.10, Media 1.16, Smart Appliance 2.28, Smart Lock 1.16.

## 1.17.2 - 2026-12-30

### Fixes
- **The temperature of a room is no longer the one of its radiator valve**: a room with a sensor of its own and a thermostat showed the lowest of the two, and could be said cold when it was not. The sensor of a thermostat now counts only in a room that has no other.

## 1.17.1 - 2026-12-30

### Fixes
- **An open room stays open** when Home Assistant loses all its states for a moment.

### Performance
- **The dashboards load a lighter card**: 60 KB less over the network, out of 265. The visual editor, the Christmas tree and the kinds of houses but the first are now files of their own, loaded when they are needed.

## 1.17.0 - 2026-12-30

### Features
- **All the cameras on the whole screen**: a round button beside the bell shows the cameras of the house side by side, live, in as many columns as make them the largest. A tap on one shows it alone, with its controls. It is the wall of the Cameras panel: it needs [Home Camera](https://github.com/juju35/ha-camera) and two cameras. `show_cameras: false` takes the button away.

## 1.16.0 - 2026-12-30

### Features
- **The recordings of the cameras for the administrators only** (`recordings_admin_only`, also in the visual editor): the other users no longer see them in an open room. For the whole house or for one room.

### Fixes
- **The walls of the rooms no longer turn black by themselves** when a page has been open for a while: the wallpapers, the tiles of the walls and those of the roof are drawn another way.

### Performance
- **A restart of Home Assistant no longer holds the page**: its entities come back by hundreds, and the card took stock of the whole home at each of them. It now does so once they pause.

## 1.15.0 - 2026-12-30

### Features
- **The cameras in the rooms**: an open room shows its cameras, that of a baby in the Baby Monitor card, the others live in the Home Camera card. Which one is told by the name of the camera and by its room, and changed in the visual editor, camera by camera (`entities.<id>.camera`) or for a room (`rooms.<id>.cameras`).
- **Each camera is drawn in its room**, inside too and without opening the Security view: its light is green when it is ready, red while it films, and it looks at the floor when its privacy mode is on.

### Fixes
- The map of a robot vacuum is no longer taken for a camera in the Security view, and a camera left out in the settings is left out of it too.

## 1.14.2 - 2026-12-30

### Fixes
- **Every alert of Smart Comfort shows in the house**, in its words: too hot, too cold, humidity, condensation, polluted air, windows to close or to open, noise, heating fault, full tank… Only the CO₂ did, the others were left to the Comfort view. Those snoozed or acknowledged there are left out.
- **What is wrong with a wet and dry vacuum** (Roborock F25, Dyad…) is among what is to see to: a tank full or empty, a blocked head.

### Maintenance
- The Christmas tree is the one of the Seasons theme: its boughs, tinsel, baubles, candy canes and presents.

## 1.14.1 - 2026-12-30

### Fixes
- **The air of a room with two sensors of one kind**: the worst speaks for the room. Their mean hid a high CO₂ behind the other sensor. Each sensor keeps its own colour in the open room.
- **What Smart Comfort is warning of shows in the house too**, as long as it does, even when the measure is back just under its limit.

### Performance
- The Christmas bulbs go on and off instead of fading: the house was painted again sixty times a second all day long.

## 1.14.0 - 2026-12-29

### Features
- **The Info view**: a new view beside the house for what comes from outside. The weather with the rain to come and the alerts, the school, the calendars, the parcels, the next buses and trains, the bins, the lists, and the Wero and Wi-Fi codes for a guest. It looks like an open room: families that fold on their header, unfolded when something concerns today.
- A press on a tile opens your installed card under it (Weather, Family Day, Calendar, Parcel for this parcel alone, Public Transport, Train Board, Waste, To-do); a code shows large over the page. Without the card, the details of Home Assistant open.
- What a family is as the view opens stays: nothing folds nor closes by itself while it is read, and what comes above does not move the page.
- **All of it can be set**, in the visual editor or in YAML (`info`): the order of the families, those unfolded, folded or hidden, the calendars and the lists read, and **any other card** you add. `views` leaves the whole view out.

## 1.13.0 - 2026-12-29

### Features
- **The whole height of the screen**: in a **Panel** view, in kiosk mode or not, and on the wall tablet, the card goes down to the bottom of the screen. The house keeps its proportions, the sky over it takes the height that is left, and has something to show: stars and a shooting one by night, a hot-air balloon and birds by day, far clouds when it is grey, rain and snow from higher. `full_height: true` does it in any view, `false` never.
- On a screen too low for the house, its floors are a little lower, then the house narrower; the lists beside it scroll in their column, over the people and the buttons, which stay in place. On a screen held upright, the sky takes what the lists under the house leave.

## 1.12.0 - 2026-12-29

### Features
- **An open room is a list of cards that fold on their own header**, no longer sections with a line over each: the environment and the detectors first, then the openings, the shutters, the locks, the lights, the heating, the air, the screens, the appliances, the robots and the plugs. A folded card still says how it is and keeps its buttons.
- **Unfolded when there is something to see**: as a room opens, a card is unfolded when something in it is on, open, playing, running or wrong, and folded when all is quiet. The new `unfold` option, and the visual editor, say otherwise for a card, for the house or for a room.
- `card_order` sets the order of these cards, in place of `section_order`; `section_order` and `open_sections` are still read. The overviews fold from their versions of this day on (see the README), and stay unfolded before.
- **The picture of a smart plug can be chosen**: in the visual editor, under its name in the **Devices** of its room, among all the appliances of Power Device Card and their models (1.18.0 or later). In YAML: `entities.<entity ID>.plug`.

## 1.11.1 - 2026-12-29

### Fixes
- **A night light** (*Veilleuse*, *Nachtlicht*…) stands on a table in its room, no longer on the ceiling, and has its own drawing on the Light overview (1.8.0 or later).

## 1.11.0 - 2026-12-29

### Features

- **A kitchen, a dining room and a living room in one**: a new drawing, `type: open_plan`, with its fridge, its oven and its hob, a table and a sofa, its lamps, its television and who cooks there. An area named *Pièce de vie*, *Open space*, *Wohnküche* or *Cuisine salon* gets it by itself.
- **The remote of the televisions** in an open room: an Apple TV, a Philips TV or an Android TV has it on its Media card (1.14.1 or later for the overview). `show_remote: false` leaves it out, for the house, in the visual editor too, or for one room (`media: { show_remote: false }`).
- **No more tabs in an open room**: a line for the openings, the lights, the heating and air, the devices, which says how they are (*3 lights on*, *Heating to 20°*) and unfolds in place, several at a time. `open_sections` says which ones are unfolded when a room opens, for the house or for one room, in the visual editor too.
- **The environment of an open room**, right under its alerts: its air, its noise, its light, its temperature and its humidity, on the Environment card of [Room Cards](https://github.com/juju35/ha-room-card) when it is installed, with a gauge each, coloured by the limits of the room, else in a line that unfolds.
- **The order in an open room**: its sections and your own cards (`section_order`, for the house or for one room), and what each section holds (`entities.<entity ID>.order`), dragged by their handle in the visual editor, or moved with the arrow keys.
- **Your own cards in a room, from the visual editor**: *Other cards*, in the settings of a room, has the card picker of Home Assistant, then the form of each card or its YAML, to move, copy or delete it. Until now `cards` was only written in YAML.
- **Several alerts in an open room**: the gravest is beside its name, with the number of the others, and each has a tile under the header, two a row. What has been open for too long, a noise, a heat, a cold or a humidity out of its limits have theirs too.
- **The detectors of a room** (smoke, carbon monoxide, gas, water leak) are in *Devices*, on the Safety card when it is installed, with their battery, else on lines. Until now a room only said them when they rang.

### Fixes

- **The alert of a room** is its gravest: a window open for long no longer hides an air that is bad.
- **The header of an open room** is lighter: the temperature, the humidity and who is there are plain text over its picture.
- **A room named *Séjour*** has the drawing with a sofa and a dining table, as in the other projects, and this drawing is called *Séjour* in French, no longer *Petit salon*.
- **The smart plugs of HomeKit**, and those Home Assistant gives no class but that are named as a plug, are in their room too. The outlets of a power strip have their own name, without the *outlet* of their device.
- **The card of the plugs** is titled *Smart plugs*, even when it starts with an appliance.
- **A row dragged in the visual editor** stays under the finger when a state changes meanwhile: the gesture was given up without a word.
- A name loses the dash that stood before the name of its room: *Apple TV*, not *Apple TV -*.

## 1.10.0 - 2026-12-29

### Features

- **The smart plugs in an open room**: in *Devices*, with the Power Device Overview, one card with the appliances that measure their power, else on lines with their button. Those Home Assistant knows as outlets come by themselves, but the plug of an appliance already shown; another switch is added in the visual editor (`as: plug`). Those in no area are listed there too, to give them a room.

## 1.9.0 - 2026-12-29

### Features

- **An open room uses the overviews**: one card for the lights, one for the shutters, the locks, the doors and windows, the radiators, the air conditioners with the fans and the purifiers, the players, the robots, the appliances, a tile each, the one tapped unfolding in place. They come with Light 1.7, Cover 1.21, Smart Lock 1.14, Opening, Heating, Climate & Air 2.36, Media 1.14, Vacuum 2.32, Smart Appliance 2.26 and Power Device 1.16; with an older version, the mini cards stay. A mini card can still be chosen for a room, in the visual editor or by its name (`openings: opening`).
- **A lower header for an open room**: 90 px as on the other cards, with its name, its temperature, its humidity and who is there beside its picture.
- **Someone in the rooms**: where there is motion or someone known, a character does what is done there, one for each of the 28 kinds of rooms: a cook in the kitchen, a mechanic in the garage, a child with a teddy bear in their room. Someone known looks like their `look`, or their `character`; for the others, the visual editor sets who is drawn in each room.
- **Someone said away by mistake** by their phone is still shown in the room where a sensor places them, as long as something moves there and that sensor has given news since they left: one that stayed on their last room is not believed.

### Fixes

- **An open room no longer moves the page**: with another tab, or a device added to the room, its height is held while its cards change, and those that stay are kept instead of being made again.
- **In Safari, a line that comes above what you read** in the card no longer pushes it down, as was already the case under the card.
- **On a phone, Replay** opens on the house, with its slider on the screen.
- **A washing machine that rests between two phases** is no longer said to be finished when an area or a device changes in Home Assistant at that moment.
- **On a wall tablet**: the house takes the new size of the screen when it goes full screen or is turned, and a card left alone since the day is dimmed when the night falls.
- **The mini card**: folded during a replay, it is back on the house of now; its full screen button works.
- **After a long press** given up on a room, the next press of a key is no longer ignored.
- **The visual editor**: the list of the devices without a room stays open while you settle them, and the search of the drawings starts empty.

## 1.8.1 - 2026-12-29

### Fixes

- **The apartment building on a phone**: it loses the floors of its neighbours there too when the whole of it does not fit on the screen. It only did on a wide screen, so the first screen of a phone held sideways showed no room.
- **A phone held sideways, a small tablet**: from 560 px, the house is the one of a wide screen, with more rooms side by side and fewer floors, the lists under it. It was the one of a phone, twice as large.

## 1.8.0 - 2026-12-29

### Features
- **The robots where they are**: a vacuum or a mower is drawn in the room it cleans, then on its base. The names of the robot's map are matched to your rooms, and corrected in the visual editor (`map_name`).
- **A machine to empty**: a washing machine, a dryer or a dishwasher that has finished stays in *To see to* until its door is opened, or until you mark it as emptied.
- **I'm leaving**: what is still open or unlocked, then one press turns off, closes and locks what is ticked.
- **Replay the day**: a slider through the last 24 hours of the house.
- **Network**: a view for Network Panel, with the devices that do not answer, room by room.
- **A long press on a room** turns its lights on or off.
- **The seasons**: garlands at Christmas, pumpkins at Halloween, tulips in spring (`season`).
- **On a wall tablet** (`tablet: true`): full screen, back to the house after a minute, dimmed at night.
- **Limits in the visual editor** for the air, the temperature, the humidity and the noise. Without any, each room has those of Smart Comfort (4.19.0 or later) when it is installed. A room can have its own (`rooms.<area ID>.thresholds`).
- **Devices without a room**: the visual editor lists what Home Assistant has in no area, and gives it a room in this card.
- On a computer, a long list folds after three lines, never what is serious.

## 1.7.0 - 2026-12-28

### Features
- **Wet-dry vacuums** (Roborock F25, Dyad…): they have no vacuum entity in Home Assistant, only sensors. Their state now places them in the devices of their room, with the Vacuum card when it is installed, and among what is running while they wash or clean themselves.
- **The whole card on the screen of a computer**: the people and the buttons go beside the house, at the bottom of the column, and the apartment building loses the floors of its neighbours when they would push the rest out of the screen. The rooms keep their size, and the floors are back on a taller screen.

## 1.6.0 - 2026-12-28

### Features
- **Windows with one sash or two** (`opening: window_single` or `window`), in the drawing, in the editor and in the Opening card. One whose name says a single sash is found; the others have two.

### Fixes
- An appliance on a plug that measures its power opens with the **Power Device** card when it is installed, else on a line: a Matter plug was given to the Smart Appliance card, which showed a dishwasher that did not unfold.
- The Opening card of a window draws two sashes, as the house does.

## 1.5.0 - 2026-12-28

### Features
- **Security**: a view for Security Panel. What is open or unlocked in each room, the motion, the cameras at work with what they see outside, and the house under a dome when the alarm is set. The list has the alarm, the openings, the locks with a button to lock, the cameras, the detectors and the last hours.
- **Family**: a view for Family Panel. Who is where, who is away, the calendars and the meals of the day, the bins, what each child has to do and the vote. A school note to sign also shows on the house itself.
- **On the way home** (`eta` of a person): a travel time sensor says when they are back.
- **Starter** names the projects that would suit your home, under the lists.

## 1.4.0 - 2026-12-28

### Features
- **The house seen from another side**: a bar under it opens a view for each of these projects you have, Comfort (Smart Comfort), Energy (Energy Hub), Rules (House Rules) and Upkeep (Maintenance). The rooms and the list tell something else, and a button opens the project. `views` picks them.
- **A bell** with the notifications of Notify Hub, and a button to acknowledge a critical one.
- **The car in the garage** as it is: away, parked or charging, with its battery (`car`).
- **The bins** beside the house the day before their collection and the day itself (`bins`).
- **The alarm**: a siren on the house, green when it is set, red with a dome over the house when it rings, and first of what is to see to (`alarm`).
- **Today**: the bins to take out and the next move of the shutters. The maintenance late or due within the week joins what is to see to.
- **French doors with one leaf or two** (`opening: french_single` or `french`), in the drawing, in the editor and in the Opening card. One whose name says a single leaf is found; the others have two.

### Changes
- With one mini card installed, every room opens on its tabs: a room with only lights no longer shows the whole Room card.
- The electrical panel is among the openings of its room.

## 1.3.0 - 2026-12-28

### Features
- **The scene of the room, or a neutral one, behind every card of an open room** (`card_style`, `style`): the openings, the shutters, the locks, the heating, the air, the robot vacuums and the appliances can draw it too, as the lights and the televisions already did. They need the latest version of each card.
- The **Opening** card can go without its picture, and does by default, as the others.
- A room open without any of these cards names those worth installing for what it shows, instead of the Room card.

## 1.2.0 - 2026-12-28

### Features
- **Every opening of a room, as it is**: windows, bays, French windows, roof windows, doors, garage doors and gates, open or closed, each with its own roller shutter, hinged shutters, venetian blind, shade, curtains or awning, in all the rooms of the house. Their kind and the window of each cover are found by the card, and can be corrected (`opening`, `window`, `order`).
- **Fans and air purifiers**, on the ceiling or on the floor, their blades turning when they are on (`fan`).
- **A television in every living room**, turned off when Home Assistant knows none; `tv` of a room adds or removes it.
- **Air conditioners**, on the wall or portable, blowing blue when they cool and orange when they heat, **humidifiers** and **dehumidifiers**, with their Climate & Air cards when a room is open.
- **Appliances always there**, at rest or at work, the fridge and the microwave included.
- **An open room has tabs**: openings, lights, air and devices, each shown with your installed mini cards, else on simple lines. The lights share one card, the shutters too.
- **The cards of a room, your way**: without a picture, with a neutral scene or with the scene of the room, for the house, a room or a kind of things (`card_style`, `style`, `scene`, `group_lights`, `group_covers`, `use_cards`).
- **Your own car in the garage**: one of the 456 cars of the catalogue, in a factory paint or any other colour (`model` and `paint` of the room), picked in the visual editor. It is loaded from jsDelivr only when a car is chosen.
- **Rooms and illustrations** in the visual editor: rooms by floor to drag into order, a window to choose their drawing, their place, and all that was found in each, with its kind to correct.

### Changes
- With a mini card installed for what a room holds, the room opens on its tabs; the Room card comes with `card: true` or its options.

## 1.1.0 - 2026-12-28

### Features
- **Seven kinds of houses** (`house_style`), the same as in Starter: the juju35 house, a country house, a modern house, an apartment, a chalet, a seaside house and a mobile home, by day, by night and in the weather outside. Chosen in the visual editor.

## 1.0.0 - 2026-12-28

### Features
- **House card**: your home cut in half, a floor and a room per area of Home Assistant, with its shutters, its open windows and its radiators as they are, by day and by night.
- **The lamps of each room**: their number, their kind, their brightness and their colour.
- **What goes on, drawn in the room**: smoke, gas, leaks, locks, the electrical panel, doors and windows, air, heat, cold, damp, dry air, noise and motion.
- **Televisions and appliances**: on or off, at work, and until when.
- **The weather** over the house, in its windows and in the garden, with the temperature outside.
- **To see to** and **Running now**: leaks, smoke, jammed locks and openings left open; robots, media players and appliances, with a button to stop the first two.
- **The air of the rooms**: a haze in a room to air (CO₂, fine particles, VOC, air quality index), with its value and a line in **To see to**. The limits can be set (`thresholds`).
- **People**: who is home and in which room, with their picture or a drawn face.
- **Buttons**: every light off, the shutters, and your own scripts, scenes and actions.
- **A room opens at a tap**, with the Room card in it (2.32.0 or later) and any other card you add.
- **Everything guessed can be corrected**: the name, the kind, the place, the floor and the sensors of a room, from the visual editor, and what an entity is, its room and its name (`entities`).
- **House mini card**: the house in one header, which unfolds into the whole card.
