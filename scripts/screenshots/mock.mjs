// The home of the captures and of the tests: neutral names, nine rooms on three floors, three people.
export const NOW = "2026-06-15T13:30:00Z";
const ago = (minutes) => new Date(Date.parse(NOW) - minutes * 60000).toISOString();
const st = (entity_id, state, attributes = {}, minutes = 90) => ({ entity_id, state, last_changed: ago(minutes), last_updated: ago(minutes), attributes });

const AREAS = {
  attic: ["Attic", "top"], bedroom: ["Bedroom", "up"], bathroom: ["Bathroom", "up"], kids: ["Kids", "up"], kitchen: ["Kitchen", "ground"], living: ["Living room", "ground"], garage: ["Garage", "under"], laundry: ["Laundry", "under"], terrace: ["Terrace", "ground"],
};
const FLOORS = { top: 2, up: 1, ground: 0, under: -1 };
const TEMPERATURES = { attic: 17, bedroom: 18.4, bathroom: 22.1, kids: 20.3, kitchen: 21.4, living: 21, garage: 12, laundry: 19, terrace: 9 };
const HUMIDITIES = { bedroom: 52, bathroom: 64, kids: 48, kitchen: 47, living: 45 };

export const makeHass = ({ weather = "sunny", lit = ["kitchen", "laundry"], shut = {}, quiet = false, air = false, trouble = false, rich = false } = {}) => {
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
  add("laundry", st("sensor.washer_finish_time", "2026-06-15T14:15:00Z", { friendly_name: "Washing machine Finish time", device_class: "timestamp" }));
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
  add(null, st("weather.home", weather, { friendly_name: "Home", temperature: weather === "snowy" ? -2 : 14 }));
  add(null, st("sensor.solar_power", "3900", { friendly_name: "Solar power", device_class: "power", unit_of_measurement: "W" }));
  add(null, st("person.alex", "home", { friendly_name: "Alex" }, 192));
  add(null, st("person.charlie", "home", { friendly_name: "Charlie" }, 65));
  add(null, st("person.robin", "not_home", { friendly_name: "Robin" }, 40));
  add(null, st("sensor.alex_room", "Living room", {}));
  add(null, st("sensor.charlie_room", "Kids", {}));
  return {
    states, entities, devices: { washer: { id: "washer", name: "Washing machine" }, dishwasher: { id: "dishwasher", name: "Dishwasher" } },
    areas: Object.fromEntries(Object.entries(AREAS).map(([id, [name, floor]]) => [id, { area_id: id, name, floor_id: floor }])),
    floors: Object.fromEntries(Object.entries(FLOORS).map(([id, level]) => [id, { floor_id: id, name: id, level }])),
    language: "en", locale: { language: "en" },
  };
};
export const PEOPLE = [{ entity: "person.alex", look: "man", room: "sensor.alex_room" }, { entity: "person.charlie", look: "girl", room: "sensor.charlie_room" }, { entity: "person.robin", look: "woman" }];
export const ACTIONS = [{ name: "Leaving", icon: "mdi:exit-run", entity: "script.leaving" }, { name: "Going to bed", icon: "mdi:bed", entity: "script.bed" }];
