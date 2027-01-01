// The home of the captures and of the tests: neutral names, nine rooms on three floors, three people.
export const NOW = "2026-06-29T13:30:00Z";
const ago = (minutes) => new Date(Date.parse(NOW) - minutes * 60000).toISOString();
const st = (entity_id, state, attributes = {}, minutes = 90) => ({ entity_id, state, last_changed: ago(minutes), last_updated: ago(minutes), attributes });

const AREAS = {
  attic: ["Attic", "top"], bedroom: ["Bedroom", "up"], bathroom: ["Bathroom", "up"], kids: ["Kids", "up"], kitchen: ["Kitchen", "ground"], living: ["Living room", "ground"], garage: ["Garage", "under"], laundry: ["Laundry", "under"], terrace: ["Terrace", "ground"],
};
const FLOORS = { top: 2, up: 1, ground: 0, under: -1 };
const TEMPERATURES = { attic: 17, bedroom: 18.4, bathroom: 22.1, kids: 20.3, kitchen: 21.4, living: 21, garage: 12, laundry: 19, terrace: 9 };
const HUMIDITIES = { bedroom: 52, bathroom: 64, kids: 48, kitchen: 47, living: 45 };

export const makeHass = ({ weather = "sunny", lit = ["kitchen", "laundry"], shut = {}, quiet = false, air = false, trouble = false, rich = false, projects = false, around = false, network = false, robot = null, finished = false, heard = false, sun = null, cleans = false, car = "charging", bins = true, alarm = "armed_home" } = {}) => {
  const states = {};
  const entities = {};
  const add = (area, s) => {
    states[s.entity_id] = s;
    entities[s.entity_id] = { entity_id: s.entity_id, area_id: area, device_id: null };
  };
  for (const area of Object.keys(AREAS)) {
    const name = AREAS[area][0];
    add(area, st(`light.${area}`, lit.includes(area) ? "on" : "off", { friendly_name: `${name} Ceiling`, supported_color_modes: ["brightness"], ...(lit.includes(area) ? { brightness: 178 } : {}) }));
    add(area, st(`sensor.${area}_temperature`, String(TEMPERATURES[area]), { friendly_name: `${name} Temperature`, device_class: "temperature", unit_of_measurement: "°C" }));
    if (HUMIDITIES[area]) add(area, st(`sensor.${area}_humidity`, String(HUMIDITIES[area]), { friendly_name: `${name} Humidity`, device_class: "humidity", unit_of_measurement: "%" }));
  }
  // Several lamps of several kinds, on with the light of their room
  for (const [area, id, name, more = {}] of [
    ["living", "floor_lamp", "Living room Floor Lamp"], ["living", "strip", "Living room LED Strip", { color_mode: "rgb", rgb_color: [90, 80, 255], brightness: 255 }],
    ["kitchen", "spot_1", "Kitchen Spot 1"], ["kitchen", "spot_2", "Kitchen Spot 2"], ["bedroom", "bedside_1", "Bedroom Bedside 1"], ["bedroom", "bedside_2", "Bedroom Bedside 2"], ["terrace", "string", "Terrace String Lights"],
  ]) add(area, st(`light.${area}_${id}`, lit.includes(area) ? "on" : "off", { friendly_name: name, supported_color_modes: ["brightness"], ...(lit.includes(area) ? { brightness: 255, ...more } : {}) }));
  for (const area of ["bedroom", "kids", "living"]) {
    const down = shut[area] ?? 0;
    add(area, st(`cover.${area}_shutter`, down === 100 ? "closed" : "open", { friendly_name: `${AREAS[area][0]} Shutter`, device_class: "shutter", current_position: 100 - down, supported_features: 15 }));
    add(area, st(`climate.${area}`, "heat", { friendly_name: `${AREAS[area][0]} Radiator`, current_temperature: TEMPERATURES[area], temperature: 20, hvac_action: area === "bedroom" ? "idle" : "heating", hvac_modes: ["off", "heat"], min_temp: 5, max_temp: 30, supported_features: 1 }));
  }
  add("bedroom", st("binary_sensor.bedroom_window", quiet ? "off" : "on", { friendly_name: "Bedroom Window", device_class: "window" }, 38));
  add("kids", st("sensor.kids_co2", air ? "1284" : "640", { friendly_name: "Kids CO2", device_class: "carbon_dioxide", unit_of_measurement: "ppm" }));
  add("kitchen", st("sensor.kitchen_pm25", air ? "78" : "6", { friendly_name: "Kitchen PM2.5", device_class: "pm25", unit_of_measurement: "µg/m³" }));
  add("living", st("binary_sensor.living_window", "off", { friendly_name: "Living room Window", device_class: "window" }));
  add("living", st("binary_sensor.living_motion", "on", { friendly_name: "Living room Motion", device_class: "motion" }, 1));
  add("laundry", st("binary_sensor.laundry_leak", trouble ? "on" : "off", { friendly_name: "Laundry Leak", device_class: "moisture" }));
  add("living", st("media_player.tv", quiet ? "off" : "playing", { friendly_name: "TV", device_class: "tv", media_title: "Evening news", supported_features: 1 }));
  add("living", st("vacuum.robot", quiet ? "docked" : "cleaning", { friendly_name: "Robot vacuum", supported_features: 16 }));
  add("laundry", st("sensor.washer_operation_state", quiet ? "ready" : "run", { friendly_name: "Washing machine Operation state", device_class: "enum" }));
  add("laundry", st("sensor.washer_finish_time", "2026-06-29T14:15:00Z", { friendly_name: "Washing machine Finish time", device_class: "timestamp" }));
  add("kitchen", st("sensor.dishwasher_operation_state", "ready", { friendly_name: "Dishwasher Operation state", device_class: "enum" }));
  entities["sensor.washer_operation_state"].device_id = entities["sensor.washer_finish_time"].device_id = "washer";
  entities["sensor.dishwasher_operation_state"].device_id = "dishwasher";
  add("garage", st("cover.garage_door", trouble ? "open" : "closed", { friendly_name: "Garage Door", device_class: "garage" }));
  if (trouble) {
    add("kitchen", st("binary_sensor.kitchen_smoke", "on", { friendly_name: "Kitchen Smoke", device_class: "smoke" }, 1));
    add("kids", st("sensor.kids_noise", "78", { friendly_name: "Kids Noise", device_class: "sound_pressure", unit_of_measurement: "dB" }));
    Object.assign(states["sensor.attic_temperature"], { state: "31" });
    Object.assign(states["sensor.bathroom_humidity"], { state: "86" });
    Object.assign(states["sensor.bedroom_temperature"], { state: "14.5" });
    add("living", st("lock.front_door", "unlocked", { friendly_name: "Front door" }));
  }
  if (rich) {
    // Several openings of several kinds, each with its cover, and fans
    for (const id of ["cover.living_shutter", "binary_sensor.living_window"]) {
      delete states[id];
      delete entities[id];
    }
    const cover = (area, id, name, device_class, position) => add(area, st(`cover.${id}`, position ? "open" : "closed", { friendly_name: name, device_class, current_position: position, supported_features: 15 }));
    const opening = (area, id, name, device_class, state = "off") => add(area, st(`binary_sensor.${id}`, state, { friendly_name: name, device_class }, 6));
    opening("living", "street_window", "Street window", "window");
    opening("living", "garden_window", "Garden window", "window", "on");
    opening("living", "patio_door", "Sliding door", "door", "on");
    opening("living", "front_door", "Front door", "door");
    cover("living", "street_shutter", "Street shutter", "shutter", 0);
    cover("living", "garden_shutter", "Garden shutter", "shutter", 50);
    cover("kitchen", "kitchen_blind", "Kitchen venetian blind", "blind", 50);
    cover("bedroom", "bedroom_curtain", "Bedroom curtains", "curtain", 100);
    opening("bathroom", "bathroom_window", "Bathroom window", "window");
    cover("bathroom", "bathroom_shade", "Bathroom shade", "shade", 50);
    add("living", st("fan.living", "on", { friendly_name: "Living room Ceiling fan", percentage: 50, percentage_step: 25, supported_features: 1 }));
    add("bedroom", st("fan.bedroom", "on", { friendly_name: "Bedroom Fan", percentage: 50, percentage_step: 25, supported_features: 1 }));
    add("kids", st("fan.kids", "off", { friendly_name: "Kids Air purifier", percentage: 0, percentage_step: 25, supported_features: 1 }));
    add("bedroom", st("climate.bedroom_ac", "heat", { friendly_name: "Bedroom Air conditioner", current_temperature: 19, temperature: 20, hvac_action: "heating", hvac_modes: ["off", "heat", "cool", "dry"], min_temp: 16, max_temp: 30, supported_features: 1 }));
    add("kids", st("humidifier.kids", "on", { friendly_name: "Kids Humidifier", device_class: "humidifier", humidity: 45, min_humidity: 30, max_humidity: 80 }));
    add("bathroom", st("humidifier.bathroom", "on", { friendly_name: "Bathroom Dehumidifier", device_class: "dehumidifier", humidity: 55, min_humidity: 30, max_humidity: 80 }));
  }
  // The robot in another room than its own, a dishwasher that has finished
  const devices = {};
  if (robot) {
    add(null, st("sensor.robot_current_room", robot, { friendly_name: "Robot vacuum Current room", options: ["Living room", "Bedroom", "Kids", "Kitchen"] }));
    Object.assign(entities["sensor.robot_current_room"], { device_id: "robot", translation_key: "current_room" });
    entities["vacuum.robot"].device_id = "robot";
    devices.robot = { id: "robot", name: "Robot vacuum" };
  }
  // A baby who cries, someone at the door, a detector that has not answered for three hours, a camera to see them
  if (heard) {
    add("kids", st("binary_sensor.kids_baby_crying", "on", { friendly_name: "Kids Baby crying", device_class: "sound" }, 2));
    add("kids", st("camera.kids", "idle", { friendly_name: "Kids camera" }));
    add("living", st("event.doorbell", ago(0.3), { friendly_name: "Doorbell", device_class: "doorbell", event_type: "ring", event_types: ["ring"] }, 0.3));
    Object.assign(states["binary_sensor.laundry_leak"], { state: "unavailable", last_changed: ago(185) });
  }
  // A robot on its base that knows the rooms of the house
  if (cleans) {
    entities["vacuum.robot"].device_id = "robot";
    devices.robot = { id: "robot", name: "Robot vacuum" };
    Object.assign(states["vacuum.robot"], { state: "docked", attributes: { friendly_name: "Robot vacuum", supported_features: 16 + 16384 } });
    add("living", st("sensor.living_co2", "1180", { friendly_name: "Living room CO2", device_class: "carbon_dioxide", unit_of_measurement: "ppm", state_class: "measurement" }));
  }
  if (finished) Object.assign(states["sensor.dishwasher_operation_state"], { state: "finished" });
  // What Network Panel reads (its inventory: FEEDS), and a lamp that does not answer
  if (network) {
    for (const [id, state, name] of [["sensor.box_download", "412 Mbit/s", "Box Download"], ["sensor.box_upload", "88 Mbit/s", "Box Upload"], ["sensor.box_clients", "43", "Box Clients"], ["sensor.ap_clients", "18", "Access point Clients"]]) add(null, st(id, state, { friendly_name: name }));
    Object.assign(devices, { box: { id: "box", name: "Internet box", area_id: "living" }, ap: { id: "ap", name: "Access point", area_id: "bathroom" }, night_lamp: { id: "night_lamp", name: "Night lamp" } });
    add("kids", st("light.kids_night_lamp", "unavailable", { friendly_name: "Kids Night lamp" }));
    entities["light.kids_night_lamp"].device_id = "night_lamp";
  }
  if (projects) addProjects(add, entities, states, { car, bins, alarm, around });
  add(null, st("weather.home", weather, { friendly_name: "Home", temperature: weather === "snowy" ? -2 : 14 }));
  add(null, st("sensor.solar_power", "3900", { friendly_name: "Solar power", device_class: "power", unit_of_measurement: "W" }));
  add(null, st("person.alex", "home", { friendly_name: "Alex" }, 192));
  add(null, st("person.charlie", "home", { friendly_name: "Charlie" }, 65));
  add(null, st("person.robin", "not_home", { friendly_name: "Robin" }, 40));
  add(null, st("sun.sun", sun?.elevation < 0 ? "below_horizon" : "above_horizon", { friendly_name: "Sun", ...sun }));
  add(null, st("sensor.alex_room", "Living room", {}));
  add(null, st("sensor.charlie_room", "Kids", {}));
  return {
    states, entities, devices: { ...devices, washer: { id: "washer", name: "Washing machine" }, dishwasher: { id: "dishwasher", name: "Dishwasher" } },
    areas: Object.fromEntries(Object.entries(AREAS).map(([id, [name, floor]]) => [id, { area_id: id, name, floor_id: floor }])),
    floors: Object.fromEntries(Object.entries(FLOORS).map(([id, level]) => [id, { floor_id: id, name: id, level }])),
    ...(cleans ? { services: { vacuum: { clean_area: {} } } } : {}),
    ...(projects ? { config: { components: ["security_panel", "family_panel", ...(network ? ["network_panel"] : [])] } } : {}),
    language: "en", locale: { language: "en" },
  };
};
// The other projects of the owner, and a car, the bins, the alarm: what they publish, cut to what the card reads
const addProjects = (add, entities, states, { car, bins, alarm, around }) => {
  const own = (platform, area, s, more = {}) => {
    add(area, s);
    Object.assign(entities[s.entity_id], { platform, ...more });
  };
  const at = (minutes) => new Date(Date.parse(NOW) + minutes * 60000).toISOString();
  const epoch = (minutes) => Date.parse(NOW) / 1000 + minutes * 60;
  // Smart Comfort
  const SCORES = { bedroom: 56, bathroom: 88, kids: 94, kitchen: 90, living: 96, laundry: 92 };
  for (const [area, score] of Object.entries(SCORES)) {
    const name = AREAS[area][0];
    const heated = ["living", "kids"].includes(area);
    const open = area === "bedroom";
    own("smart_comfort", null, st(`sensor.smart_comfort_${area}_comfort`, open ? "window_open" : "ok", { friendly_name: `Smart Comfort ${name} comfort`, device_class: "enum", room_name: name, room_id: area, is_annex: false, temperature: TEMPERATURES[area], humidity: HUMIDITIES[area] ?? 58, alerts: open ? ["window_open"] : [], heating_now: heated, setpoint: heated ? 21 : null, devices: heated || open ? { [`climate.${area}`]: {} } : {}, lights: {} }));
    own("smart_comfort", null, st(`sensor.smart_comfort_${area}_comfort_score`, String(score), { friendly_name: `Smart Comfort ${name} comfort score`, unit_of_measurement: "%" }));
  }
  own("smart_comfort", null, st("sensor.smart_comfort_active_alerts", "1", { friendly_name: "Smart Comfort Active alerts", alerts: [{ room: "bedroom", kind: "window_open", since: at(-38) }], holds: [], outdoor_temperature: 9 }));
  // Energy Hub, and what draws in the rooms
  own("energy_hub", null, st("sensor.energy_hub_savings_today", "2.84 €", { friendly_name: "Energy Hub Savings today", device_class: "monetary" }), { translation_key: "savings_today" });
  for (const [area, id, name, watts] of [["kitchen", "oven", "Oven", 1200], ["laundry", "washer", "Washing machine", 480], ["living", "tv", "TV", 180], ["garage", "wallbox", "Wallbox", car === "charging" ? 1400 : 0], ["bedroom", "lamp", "Bedside lamps", 4], ["kids", "night_light", "Night light", 6]]) add(area, st(`sensor.${id}_power`, String(watts), { friendly_name: name, device_class: "power", unit_of_measurement: "W" }));
  entities["sensor.washer_power"].device_id = "washer";
  // House Rules
  own("house_rules", null, st("sensor.house_rules_active_alerts", "0", { friendly_name: "House Rules Active alerts", house_rules_alerts: [] }));
  own("house_rules", null, st("sensor.house_rules_running_timers", "1", { friendly_name: "House Rules Running timers", timers: [{ rule: "bathroom_off", entity_id: "light.bathroom", name: "Bathroom ceiling light", ends: epoch(12) }] }));
  own("house_rules", null, st("sensor.shutters_state", "armed", { friendly_name: "Shutters at sunset", rule_id: "shutters", rule_type: "cover_schedule", next: "close", next_at: at(252), covers: [{ entity_id: "cover.living_shutter" }, { entity_id: "cover.kids_shutter" }, { entity_id: "cover.bedroom_shutter" }], last_run: epoch(-360), detail: "opened" }));
  own("house_rules", null, st("sensor.garage_light_state", "idle", { friendly_name: "Garage light off", rule_id: "garage_light", rule_type: "auto_off", last_run: epoch(-32), detail: "on for 10 min" }));
  own("house_rules", null, st("sensor.washer_done_state", "active", { friendly_name: "Washing machine finished", rule_id: "washer_done", rule_type: "cycle_done", last_run: null, detail: "" }));
  // Maintenance
  const item = (id, name, category, icon, days_left, status, more = {}) => ({ id: `task:${id}`, kind: "task", name, category, icon, source: "", percent: null, days_left, status, ...more });
  own("maintenance", null, st("sensor.maintenance_overdue", "0", { friendly_name: "Maintenance Overdue", maintenance: true, counts: { overdue: 0, soon: 2, ok: 3 }, items: [
    item("hood", "Clean the hood filter", "home", "mdi:air-filter", 5, "soon"),
    { ...item("x", "Robot vacuum brush", "vacuum", null, 12, "soon"), id: "sensor.robot_brush_left", kind: "consumable", source: "vacuum.robot", percent: 9 },
    item("coffee", "Descale the coffee machine", "home", "mdi:coffee-maker-outline", 31, "ok"),
    item("smoke", "Test the smoke detectors", "safety", null, 46, "ok"),
    item("radiators", "Bleed the radiators", "home", "mdi:radiator", 270, "ok"),
  ] }));
  // Notify Hub
  const notice = (id, minutes, title, message, priority, source, status = "delivered") => ({ id, time: at(minutes), title, message, priority, source, status });
  own("notify_hub", null, st("sensor.notify_hub_critical_to_acknowledge", "1", { friendly_name: "Notify Hub Critical to acknowledge", notify_hub: true, quiet: false, quiet_hours: ["22:00", "07:00"], next_digest: "19:00", recent: [
    notice("a1", -3, "Freezer door open", "Open for 10 minutes", "critical", "Safety", "pending"),
    notice("a2", -4, "Bedroom window open", "The heating is paused", "alert", "Smart Comfort"),
    notice("a3", -8, "Washing machine started", "Ends at 16:15", "info", "House Rules"),
    notice("a4", -50, "2 updates available", "", "digest", "System Hub", "grouped"),
    notice("a5", -70, "Coffee beans at 20 %", "", "digest", "Kitchen", "grouped"),
    notice("a6", -310, "Good morning", "14° today, sunny", "info", "Weather"),
  ] }));
  // Starter, the cameras, a lock, and what Family Panel reads (its inventory: FEEDS)
  own("starter", null, st("sensor.starter_projects_to_install", "3", { friendly_name: "Starter Projects to install", projects: [{ slug: "ha-battery-monitor", title: "Battery Monitor" }, { slug: "ha-plant-card", title: "Plant Card" }, { slug: "ha-waste-card", title: "Waste Card" }] }), { translation_key: "recommended" });
  own("tapo", "terrace", st("camera.terrace", "streaming", { friendly_name: "Terrace Camera" }, 200));
  own("tapo", "garage", st("camera.garage", "idle", { friendly_name: "Garage Camera" }, 200));
  own("nuki", "living", st("lock.front_door", "locked", { friendly_name: "Front door" }, 43));
  own("pronote", null, st("sensor.charlie_to_sign", "1", { friendly_name: "Charlie To sign" }));
  own("pronote", null, st("sensor.charlie_homework", "2", { friendly_name: "Charlie Homework" }));
  own("pronote", null, st("sensor.charlie_tomorrow", "4", { friendly_name: "Charlie Tomorrow", lessons: [{ start_at: at(1020), lesson: "Maths" }] }));
  own("family_link", null, st("sensor.charlie_remaining", "20", { friendly_name: "Charlie Remaining time", unit_of_measurement: "min" }));
  own("caldav", null, st("calendar.family", "off", { friendly_name: "Family" }));
  // What comes from outside: the view « Info »
  own("remote_calendar", null, st("calendar.school_holidays", "off", { friendly_name: "School holidays" }));
  own("parcel", null, st("sensor.parcel_deliveries", "3", { friendly_name: "Deliveries", deliveries: [
    { carrier_code: "dhl", carrier_name: "DHL", tracking_number: "EX0001", description: "Headphones", status_code: 4, date_expected: at(0).slice(0, 10) },
    { carrier_code: "ups", carrier_name: "UPS", tracking_number: "EX0002", description: "Light bulbs", status_code: 3 },
    { carrier_code: "ups", carrier_name: "UPS", tracking_number: "EX0003", description: "Books", status_code: 2, date_expected: at(2 * 1440).slice(0, 10) },
  ] }));
  // What is open around the home, and what there is to do there
  if (around) {
    const near = (platform, key, id, state, attributes = {}, device = null) => {
      own(platform, null, st(id, state, attributes));
      Object.assign(entities[id], { translation_key: key, device_id: device });
    };
    near("shop_hours", "open", "binary_sensor.bakery", "on", { friendly_name: "Bakery", kind: "bakery", next_change: at(210) });
    near("shop_hours", "open", "binary_sensor.grocery", "on", { friendly_name: "Grocery", kind: "supermarket", next_change: at(45) });
    near("shop_hours", "open", "binary_sensor.optician", "off", { friendly_name: "Optician", kind: "health", next_change: at(18 * 60) });
    near("pharmacies_france", "status", "sensor.pharmacies", "open", { friendly_name: "Home · 5 km", locations: [{ name: "Park Pharmacy", km: 0.6, status: "open", next_change: at(240) }] });
    near("dechetteries_france", "status", "sensor.recycling_centre", "closed", { friendly_name: "Recycling centre", next_change: at(2 * 1440 - 300) });
    near("carburants_france", "best_price", "sensor.best_e10", "1.807", { friendly_name: "Best price E10", fuel: "E10", brand: "Station North", distance: 3.2 });
    near("cinema_showtimes", "next_movie", "sensor.rialto_next_movie", "The Balloon Trip", { friendly_name: "Rialto Next movie" }, "rialto");
    near("cinema_showtimes", "next_time", "sensor.rialto_next_show", at(165), { friendly_name: "Rialto Next show" }, "rialto");
    near("sorties_france", "outings", "calendar.outings", "off", { friendly_name: "Outings", message: "Concert in the park", start_time: at(1500), end_time: at(1620) });
    near("sorties_france", "weekend", "sensor.outings_weekend", "9", { friendly_name: "Outings this weekend" });
    near("school_canteen", "next", "sensor.next_lunch", "Vegetable lasagne", { friendly_name: "Next lunch", date: at(1440).slice(0, 10), upcoming: [] });
    near("saint_of_the_day", "today", "sensor.saint_today", "St Peter and St Paul", { friendly_name: "Saint of the day", upcoming: [{ label: "St Martial" }] });
  }
  const trip = (line, color, destination, minutes, delay = 0) => ({ line_id: line, line, color, text_color: "#ffffff", destination, departure: at(minutes), scheduled: at(minutes - delay), delay, realtime: true });
  own("public_transport", null, st("sensor.main_square_next_departure", at(4), { friendly_name: "Main square", mode: "bus", stop_name: "Main square", departures: [trip("C4", "#e5007d", "Station", 4), trip("11", "#3e9d44", "University", 9, 2), trip("C4", "#e5007d", "Station", 16)] }));
  own("local_todo", null, st("todo.shopping", "5", { friendly_name: "Shopping" }));
  own("mealie", null, st("calendar.dinner", "off", { friendly_name: "Dinner" }));
  own("waze_travel_time", null, st("sensor.robin_way_home", "18", { friendly_name: "Robin way home", unit_of_measurement: "min" }));
  // The car, the bins, the alarm
  const ride = { device_id: "car" };
  own("renault", null, st("sensor.car_mileage", "18250", { friendly_name: "Car Mileage", device_class: "distance", state_class: "total_increasing", unit_of_measurement: "km" }), ride);
  own("renault", null, st("device_tracker.car", car === "away" ? "not_home" : "home", { friendly_name: "Car" }), ride);
  own("renault", null, st("sensor.car_battery", "64", { friendly_name: "Car Battery", device_class: "battery", unit_of_measurement: "%" }), ride);
  own("renault", null, st("binary_sensor.car_charging", car === "charging" ? "on" : "off", { friendly_name: "Car Charging", device_class: "battery_charging" }), ride);
  if (bins) own("waste_collection_schedule", null, st("sensor.recycling", "Recycling in 1 days", { friendly_name: "Recycling" }, 1));
  own("manual", null, st("alarm_control_panel.home", alarm, { friendly_name: "Alarm", supported_features: 7, code_arm_required: false }));
  // Taken off the lines of the card itself: Home Assistant would not say more
  delete states["sensor.solar_power"];
};
// What the page of a capture answers to the card: the flow of Energy Hub, and the hourly means of the day
export const FEEDS = `
const start = new Date(${JSON.stringify(NOW)}).setHours(0, 0, 0, 0), hour = 3600000;
const now = Date.parse(${JSON.stringify(NOW)});
const bell = (t, c, w, a) => a * Math.exp(-(((t - c) / w) ** 2));
window.__connection = { subscribeMessage: async (told, { type }) => {
  if (type === "family_panel/vote/subscribe") {
    window.voting = (window.voting || 0) + 1;
    setTimeout(() => told({ vote: { id: "v", question: "Film tonight or board game?", choices: ["Film", "Board game"], counts: [0, 2], total: 3, ended: null } }), 0);
    return () => { window.voting--; };
  }
  window.followed = (window.followed || 0) + 1;
  const curve = [];
  for (let at = start; at <= now; at += hour / 4) { const t = (at - start) / hour; curve.push({ t: at / 1000, pv: t > 6 ? bell(t, 14, 3.6, 4.1) : 0, load: 0.4 + bell(t, 8, 0.8, 1.4) + bell(t, 13, 1.1, 2) }); }
  setTimeout(() => told({ live: { pv_kw: 3.9, load_kw: 3.3, grid_kw: 0, battery_kw: 0.6 }, today: { pv_kwh: 14.6, load_kwh: 9.2, self_consumption: 0.91 }, batteries: { fleet: { soc: 64 } }, curve }), 0);
  return () => { window.followed--; };
} };
const at = (minutes) => new Date(now + minutes * 60000).toISOString();
const ANSWERS = {
  "family_panel/inventory": { children: [{ id: "charlie", name: "Charlie", school: { source: "pronote", entities: { to_sign: "sensor.charlie_to_sign", homework: "sensor.charlie_homework", lessons_tomorrow: "sensor.charlie_tomorrow" } }, family_link: { source: "family_link", entities: { remaining_time: "sensor.charlie_remaining" } } }], calendars: ["calendar.family"], meals: ["calendar.dinner"], chores: [] },
  call_service: { response: { "calendar.family": { events: [{ start: at(90), end: at(150), summary: "Swimming lesson" }] }, "calendar.outings": { events: [{ start: at(1500), end: at(1620), summary: "Concert in the park" }] }, "calendar.dinner": { events: [{ start: at(240), end: at(300), summary: "Vegetable lasagne" }] }, "calendar.school_holidays": { events: [{ start: at(12 * 1440).slice(0, 10), end: at(60 * 1440).slice(0, 10), summary: "Summer holidays" }] }, "weather.home": { forecast: [{ datetime: at(0), temperature: 16, templow: 8, condition: "sunny" }, { datetime: at(200), condition: "rainy", precipitation: 1.2 }] } } },
  "todo/item/list": { items: ["Tomatoes", "Milk", "Butter", "Coffee", "Bread"].map((summary) => ({ summary, status: "needs_action" })) },
};
ANSWERS["network_panel/inventory"] = { box: { id: "box", name: "Internet box", kind: "box", entities: { rate_down: "sensor.box_download", rate_up: "sensor.box_upload", clients: "sensor.box_clients" } }, routers: [{ id: "ap", name: "Access point", kind: "ap", entities: { clients: "sensor.ap_clients" } }], switches: [] };
// The evening before: the family comes home, cooks, watches a film, goes to bed
const ago = (hours, s) => ({ s, lu: (now - hours * hour) / 1000 });
const EVENING = {
  "sun.sun": [ago(24, "above_horizon"), ago(17.5, "below_horizon"), ago(9.5, "above_horizon")],
  "person.alex": [ago(24, "home")], "person.charlie": [ago(24, "home")], "person.robin": [ago(24, "not_home"), ago(20.5, "home"), ago(7, "not_home")],
  "sensor.alex_room": [ago(24, "Kitchen"), ago(18, "Living room")], "sensor.charlie_room": [ago(24, "Kids")],
  "light.kitchen": [ago(24, "off"), ago(19, "on")], "light.living": [ago(24, "off"), ago(18, "on"), ago(15, "off")], "light.living_floor_lamp": [ago(24, "off"), ago(18, "on"), ago(15, "off")], "light.kids": [ago(24, "off"), ago(18.5, "on"), ago(17, "off")],
  "media_player.tv": [ago(24, "off"), ago(18, "playing"), ago(15, "off")], "vacuum.robot": [ago(24, "docked")],
  "cover.living_shutter": [ago(24, "open"), ago(17.5, "closed"), ago(8, "open")], "cover.kids_shutter": [ago(24, "open"), ago(18, "closed"), ago(8, "open")],
  "binary_sensor.bedroom_window": [ago(24, "off"), ago(17.8, "on"), ago(16, "off")],
};
window.asked = [];
ANSWERS["config/entity_registry/get"] = { options: { vacuum: { area_mapping: { living: ["1"], kitchen: ["2"], bedroom: [] } } } };
// The CO₂ of a day by five minutes: low at night, up at breakfast and since lunch
const day = (id) => [id, Array.from({ length: 288 }, (_, i) => { const at = now - 24 * hour + i * 300000, t = (at - start) / hour; return { start: at, mean: 560 + bell(t, -3, 2.5, 420) + bell(t, 8.5, 1, 380) + bell(t, 15, 2.6, 640) + 14 * Math.sin(i / 3) }; })];
window.__ws = async ({ type, target, period, statistic_ids = [], entity_ids = [] }) => (window.asked.push(type), type === "call_service" ? { response: Object.fromEntries(target.entity_id.map((id) => [id, ANSWERS.call_service.response[id] || {}])) } : type === "history/history_during_period" ? Object.fromEntries(entity_ids.filter((id) => EVENING[id]).map((id) => [id, EVENING[id]])) : ANSWERS[type]) || (type === "recorder/statistics_during_period" && period === "5minute" ? Object.fromEntries(statistic_ids.map(day)) : type === "recorder/statistics_during_period" ? Object.fromEntries(statistic_ids.map((id) => [id, Array.from({ length: 15 }, (_, i) => ({ start: start + i * hour, mean: (id.includes("terrace") ? 6 + bell(i, 15, 5, 9) : 19 + bell(i, 8, 2.5, 1.4) + i * 0.1) }))])) : {});
`;
export const PEOPLE = [{ entity: "person.alex", look: "man", room: "sensor.alex_room" }, { entity: "person.charlie", look: "girl", room: "sensor.charlie_room" }, { entity: "person.robin", look: "woman", eta: "sensor.robin_way_home" }];
export const ACTIONS = [{ name: "Movie night", icon: "mdi:movie-open", entity: "script.movie" }, { name: "Going to bed", icon: "mdi:bed", entity: "script.bed" }];
