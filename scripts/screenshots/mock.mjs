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

export const makeHass = ({ lit = ["kitchen", "laundry"], shut = {}, quiet = false, air = false } = {}) => {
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
  add("laundry", st("binary_sensor.laundry_leak", "off", { friendly_name: "Laundry Leak", device_class: "moisture" }));
  add("living", st("media_player.tv", quiet ? "off" : "playing", { friendly_name: "TV", device_class: "tv", media_title: "Evening news", supported_features: 1 }));
  add("living", st("vacuum.robot", quiet ? "docked" : "cleaning", { friendly_name: "Robot vacuum", supported_features: 16 }));
  add("garage", st("cover.garage_door", "closed", { friendly_name: "Garage Door", device_class: "garage" }));
  add(null, st("sensor.solar_power", "3900", { friendly_name: "Solar power", device_class: "power", unit_of_measurement: "W" }));
  add(null, st("person.alex", "home", { friendly_name: "Alex" }, 192));
  add(null, st("person.charlie", "home", { friendly_name: "Charlie" }, 65));
  add(null, st("person.robin", "not_home", { friendly_name: "Robin" }, 40));
  add(null, st("sensor.alex_room", "Living room", {}));
  add(null, st("sensor.charlie_room", "Kids", {}));
  return {
    states, entities, devices: {},
    areas: Object.fromEntries(Object.entries(AREAS).map(([id, [name, floor]]) => [id, { area_id: id, name, floor_id: floor }])),
    floors: Object.fromEntries(Object.entries(FLOORS).map(([id, level]) => [id, { floor_id: id, name: id, level }])),
    language: "en", locale: { language: "en" },
  };
};
export const PEOPLE = [{ entity: "person.alex", look: "man", room: "sensor.alex_room" }, { entity: "person.charlie", look: "girl", room: "sensor.charlie_room" }, { entity: "person.robin", look: "woman" }];
export const ACTIONS = [{ name: "Leaving", icon: "mdi:exit-run", entity: "script.leaving" }, { name: "Going to bed", icon: "mdi:bed", entity: "script.bed" }];
