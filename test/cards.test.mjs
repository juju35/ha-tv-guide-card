import assert from "node:assert/strict";
import { test } from "node:test";
import { at, BEFORE, CHANNELS, makeHass, NOW } from "./hass.mjs";
import { fakeNode, load } from "./load.mjs";

const tv = load({ now: NOW });
const json = (v) => JSON.parse(JSON.stringify(v));
const settle = () => new Promise((r) => setTimeout(r, 0));

// A card whose shadow root answers every selector with nodes recording their click listeners; the calendars fetched
// (callApi) before the test reads it.
const make = async (tag, config, hass = makeHass(), lib = tv) => {
  const card = new lib.cards[tag]();
  card.attachShadow();
  const nodes = {};
  // No <ha-card> yet at each draw: the whole card is written, for the tests to read.
  card.shadowRoot.querySelector = (s) => (s === "ha-card" ? null : (nodes[s] ||= fakeNode()));
  card.setConfig({ type: `custom:${tag}`, ...config });
  card.hass = hass;
  await settle();
  await settle();
  return card;
};
const ALL = { channels: CHANNELS, player: "media_player.living_room_tv" };

test("both cards are registered, with their editors and a picker entry", () => {
  for (const tag of ["tv-guide-card", "tv-guide-mini-card"]) {
    assert.ok(tv.customElements.get(tag), tag);
    assert.ok(tv.customElements.get(`${tag}-editor`), `${tag}-editor`);
  }
  assert.deepEqual(json(tv.window.customCards.map((c) => c.type)), ["tv-guide-card", "tv-guide-mini-card"]);
  assert.deepEqual(json(tv.cards["tv-guide-card"].getStubConfig(makeHass())), {
    channels: ["sensor.xmltv_channel_one_current", "sensor.programme_tnt_fr_channel_two", "sensor.epg_channel_three"],
  });
  assert.deepEqual(json(tv.cards["tv-guide-card"].getStubConfig({ entities: {} })), {});
});

test("genres from the programme's category, else from its text, in several languages", () => {
  assert.equal(tv.tvGenre("Movie"), "movie");
  assert.equal(tv.tvGenre("sport"), "sport");
  assert.equal(tv.tvGenre("Documentaire"), "documentary");
  assert.equal(tv.tvGenre(null, "Coastal Brigade Season 3, episode 4"), "series");
  assert.equal(tv.tvGenre("Journal"), "news");
  assert.equal(tv.tvGenre("Spielfilm"), "movie");
  assert.equal(tv.tvGenre(null, "Quiz Night"), "show");
});

test("times: ISO, seconds, ms, a calendar's dateTime, HH:MM on a given day", () => {
  const t = at(21, 10);
  assert.equal(tv.tvTime(new Date(t).toISOString()), t);
  assert.equal(tv.tvTime(t / 1000), t);
  assert.equal(tv.tvTime(t), t);
  assert.equal(tv.tvTime({ dateTime: new Date(t).toISOString() }), t);
  assert.equal(tv.tvTime("21:10", at(0, 0)), t);
  assert.equal(tv.tvTime("21:10"), null, "no day for a bare time");
  assert.equal(tv.tvTime("tomorrow"), null);
});

test("adapters: XMLTV EPG, Programme TNT FR, EPG (open-epg), a hand-written sensor, a calendar", async () => {
  const h = makeHass();
  const today = at(0, 0);
  const titles = (ids, cal) => json(tv.tvChannelSchedule(h, ids, cal, today).map((p) => [p.title, p.genre, new Date(p.start).getHours(), new Date(p.end).getHours()]));
  assert.deepEqual(titles(["sensor.xmltv_channel_one_current", "sensor.xmltv_channel_one_upcoming"]), [
    ["The Evening Travellers", "movie", 21, 23],
    ["Late Night Talk", "show", 23, 0],
  ]);
  assert.deepEqual(titles(["sensor.programme_tnt_fr_channel_two"]), [
    ["Wild Coastlines", "documentary", 21, 22],
    ["Night News", "news", 22, 23],
  ]);
  assert.deepEqual(titles(["sensor.epg_channel_three"]), [
    ["Coastal Brigade", "series", 21, 22],
    ["Coastal Brigade", "series", 22, 22],
  ]);
  assert.deepEqual(titles(["sensor.tv_channel_five"]), [
    ["Cup Final", "sport", 21, 23],
    ["Match Highlights", "sport", 23, 23],
  ]);
  const cal = { "calendar.channel_four": tv.tvSchedule(h.__calendar) };
  assert.deepEqual(titles(["calendar.channel_four"], cal), [
    ["Seasonal Cooking", "show", 20, 22],
    ["Quiz Night", "show", 22, 23],
  ]);
  // A sensor whose state is the programme on air, with the next one in its attributes (EPG's top-level fields).
  h.states["sensor.now"] = { entity_id: "sensor.now", state: "Live Show", attributes: { start_time: "21:00", end_time: "22:00", next_program_title: "Later", next_program_start_time: "22:00", next_program_end_time: "23:00" } };
  assert.deepEqual(titles(["sensor.now"]), [
    ["Live Show", "show", 21, 22],
    ["Later", "show", 22, 23],
  ]);
  assert.deepEqual(titles(["sensor.missing"]), []);
});

test("adapters: What's On TV, Freeview EPG Splitter, netdaemon-epg", () => {
  const h = makeHass();
  const today = at(0, 0);
  const iso = (hh, mm) => new Date(at(hh, mm)).toISOString();
  h.states["sensor.epg_whatson"] = {
    entity_id: "sensor.epg_whatson",
    state: "Night Film",
    attributes: {
      title: "Night Film", start: iso(21, 0), end: iso(23, 0), next_title: "Late Talk", next_start: iso(23, 0), next_end: iso(23, 50),
      channel_id: "one.xx", channel_name: "Channel W", channel_icon: "https://example.org/w.png",
      schedule: [
        { title: "Night Film", start: iso(21, 0), end: iso(23, 0), description: "A movie", image: "https://example.org/f.jpg", on_air: true },
        { title: "Late Talk", start: iso(23, 0), end: iso(23, 50), description: "", image: null, on_air: false },
      ],
    },
  };
  h.states["sensor.epg_freely"] = {
    entity_id: "sensor.epg_freely",
    state: "21:00 : Quiz Night",
    attributes: {
      channel: { id: "chan.uk", name: "Channel F", logo: "img/channels/placeholder.svg" },
      event: [
        { startTime: at(21, 0) / 1000, duration: 60, name: "Quiz Night", description: "Questions", image: "img/programmes/placeholder.svg" },
        { startTime: at(22, 0) / 1000, duration: "PT1H30M", name: "Late News", description: "" },
      ],
    },
  };
  h.states["sensor.epg_hoerzu_one"] = {
    entity_id: "sensor.epg_hoerzu_one",
    state: "Tatort",
    attributes: { Station: "Station N", Title: "Tatort", BeginTime: "20:15", Duration: 90, Genre: "Krimi", Upcoming: "Tagesthemen", Description: "loading...", DataProvider: "Hoerzu" },
  };
  const rows = (id) => json(tv.tvChannelSchedule(h, [id], {}, today).map((p) => [p.title, p.genre, new Date(p.start).getHours(), new Date(p.start).getMinutes(), new Date(p.end).getHours(), new Date(p.end).getMinutes(), p.image]));
  assert.deepEqual(rows("sensor.epg_whatson"), [
    ["Night Film", "movie", 21, 0, 23, 0, "https://example.org/f.jpg"],
    ["Late Talk", "show", 23, 0, 23, 50, null],
  ]);
  assert.deepEqual(rows("sensor.epg_freely"), [
    ["Quiz Night", "show", 21, 0, 22, 0, null],
    ["Late News", "news", 22, 0, 23, 30, null],
  ], "the duration gives the end; a relative image is dropped");
  assert.deepEqual(rows("sensor.epg_hoerzu_one"), [
    ["Tatort", "show", 20, 15, 21, 45, null],
    ["Tagesthemen", "show", 21, 45, 22, 45, null],
  ], "the upcoming title starts when the show on air ends");
  const chans = tv.tvChannels(h, ["sensor.epg_whatson", "sensor.epg_freely", "sensor.epg_hoerzu_one"]);
  assert.deepEqual(json(chans.map((c) => [c.name, c.logo])), [
    ["Channel W", "https://example.org/w.png"],
    ["Channel F", null],
    ["Station N", null],
  ]);
});

test("times: h:mm AM/PM on a given day; durations in minutes or ISO 8601", () => {
  assert.equal(tv.tvTime("9:10 PM", at(0, 0)), at(21, 10));
  assert.equal(tv.tvTime("12:05 am", at(0, 0)), at(0, 5));
  assert.equal(tv.tvMinutes(45), 45);
  assert.equal(tv.tvMinutes("PT2H5M"), 125);
  assert.equal(tv.tvMinutes("soon"), null);
});

test("an end before the start in HH:MM ends the next day; a programme without an end ends when the next one starts", () => {
  const [p] = tv.tvSchedule([{ title: "Late film", start: "23:30", end: "01:10" }], at(0, 0));
  assert.equal(p.end, at(1, 10, 28));
  const list = tv.tvSchedule([{ title: "A", start: at(20, 0) }, { title: "B", start: at(21, 0), end: at(22, 0) }]);
  assert.equal(list[0].end, at(21, 0));
});

test("channels: the name and the logo from the integration, else the entity", () => {
  const chans = tv.tvChannels(makeHass(), ["sensor.programme_tnt_fr_channel_two", { epg: "sensor.epg_channel_three", logo: "/local/three.png" }, { name: "No EPG" }, 42]);
  assert.deepEqual(json(chans.map((c) => [c.name, c.number, c.logo, c.ids])), [
    ["Channel Two", 1, null, ["sensor.programme_tnt_fr_channel_two"]],
    ["Channel Three", 2, "/local/three.png", ["sensor.epg_channel_three"]],
    ["No EPG", 3, null, []],
  ]);
});

test("prime time: HH:MM today, 21:00 when unset or not a time", () => {
  assert.equal(tv.tvPrimeAt("20:50", NOW), at(20, 50));
  assert.equal(tv.tvPrimeAt(undefined, NOW), at(21, 0));
  assert.equal(tv.tvPrimeAt("25:00", NOW), at(21, 0));
});

test("full card: tonight's programmes, on air with their progress, the playing channel marked", async () => {
  const hass = makeHass();
  const card = await make("tv-guide-card", ALL, hass);
  assert.equal(hass.api.length, 1);
  assert.match(hass.api[0][1], /^calendars\/calendar\.channel_four\?start=.+&end=.+/);
  const m = card._items;
  assert.deepEqual(
    json(m.rows.map((r) => [r.ch.name, r.prog.title, r.live, r.playing, r.pct])),
    [
      ["Channel One", "The Evening Travellers", true, true, 26],
      ["Channel Two", "Wild Coastlines", true, false, 37],
      ["Channel Three", "Coastal Brigade", true, false, 60],
      ["Channel Four", "Seasonal Cooking", true, false, 47],
      ["Channel Five", "Cup Final", true, false, 33],
    ],
  );
  assert.equal(m.state, "live");
  assert.deepEqual(json(m.genres), ["movie", "series", "sport", "documentary", "show"]);
  const html = card.shadowRoot.innerHTML;
  assert.match(html, /<span class="bpt">Live<\/span>/);
  assert.match(html, /<div class="subt">Prime time · 9:00 PM<\/div>/);
  assert.match(html, /<span class="rk">Channel One · Movie · 9:10 PM – 11:05 PM<\/span><span class="rn">The Evening Travellers<\/span>/);
  assert.match(html, /Then Late Night Talk at 11:05 PM/);
  assert.match(html, /class="row t-movie live playing"/);
  assert.match(html, /aria-label="Play Channel One on Living room TV"/);
  assert.match(html, /<button class="pl" data-id="media_player.living_room_tv" data-k="pl">Living room TV<\/button>/);
  assert.match(html, /<ha-card class="lvl-live st-live">/);
});

test("before prime time: the evening's programmes, from their first start", async () => {
  const lib = load({ now: BEFORE });
  const card = await make("tv-guide-card", ALL, makeHass({ scene: "later" }), lib);
  const m = card._items;
  assert.equal(m.state, "later");
  assert.deepEqual(json(m.rows.map((r) => r.prog.title)), ["The Evening Travellers", "Wild Coastlines", "Coastal Brigade", "Seasonal Cooking", "Cup Final"]);
  assert.match(card.shadowRoot.innerHTML, /<span class="bpt">From 8:55 PM<\/span>/);
  const now = await make("tv-guide-card", { ...ALL, mode: "now" }, makeHass({ scene: "later" }), lib);
  assert.equal(now._items.state, "later", "nothing on the air at 18:30: the next programmes, within 6 h");
  const far = await make("tv-guide-card", { ...ALL, mode: "now" }, makeHass({ scene: "later" }), load({ now: at(9, 0) }));
  assert.equal(far._items.state, "none");
  assert.match(far.shadowRoot.innerHTML, /No programme in the guide/);
});

test("nothing: no channel, or no programme", async () => {
  const empty = await make("tv-guide-card", {});
  assert.match(empty.shadowRoot.innerHTML, /Add your channels/);
  const none = await make("tv-guide-card", ALL, makeHass({ scene: "none" }));
  assert.equal(none._items.state, "none");
  assert.match(none.shadowRoot.innerHTML, /<span class="bpt">Nothing on<\/span>/);
});

test("max_items, show_genres and the genre filter", async () => {
  const card = await make("tv-guide-card", { ...ALL, max_items: 2 });
  assert.deepEqual(json(card._items.rows.map((r) => r.ch.name)), ["Channel One", "Channel Two"]);
  const all = await make("tv-guide-card", ALL);
  assert.match(all.shadowRoot.innerHTML, /data-genre="series"/);
  const pills = [{ dataset: { genre: "series" }, addEventListener(_t, fn) { this.fn = fn; } }];
  all.shadowRoot.querySelectorAll = (s) => (s === ".gp" ? pills : []);
  all._bindAfter(all.shadowRoot);
  pills[0].fn();
  assert.deepEqual(json(all._items.shown.map((r) => r.ch.name)), ["Channel Three"]);
  assert.match(all.shadowRoot.innerHTML, /class="gp on t-series"/);
  const off = await make("tv-guide-card", { ...ALL, show_genres: false });
  assert.doesNotMatch(off.shadowRoot.innerHTML, /class="filters"/);
});

test("the play button: media on the player, a source, a JellyHA channel, a script or an action", async () => {
  const hass = makeHass();
  const channels = [
    ...CHANNELS.slice(0, 1),
    { epg: "sensor.tv_channel_five", source: "HDMI 2" },
    { epg: "sensor.epg_channel_three", script: "script.zap_three" },
    { epg: "sensor.programme_tnt_fr_channel_two", action: "remote.send_command", data: { entity_id: "remote.box", command: "2" } },
    { epg: "sensor.xmltv_channel_one_current", name: "Channel Nine", jellyfin_channel: 9 },
    { epg: "sensor.xmltv_channel_one_current", name: "Channel Ten", jellyfin_channel: true, player: "media_player.jellyfin_tv" },
  ];
  const card = await make("tv-guide-card", { ...ALL, channels }, hass);
  for (const r of card._items.rows) card._play(r.ch);
  assert.deepEqual(json(hass.calls), [
    ["media_player", "play_media", { entity_id: "media_player.living_room_tv", media_content_id: "channel-one", media_content_type: "channel" }],
    ["media_player", "select_source", { entity_id: "media_player.living_room_tv", source: "HDMI 2" }],
    ["script", "turn_on", { entity_id: "script.zap_three" }],
    ["remote", "send_command", { entity_id: "remote.box", command: "2" }],
    ["jellyha", "play_live_tv_channel", { entity_id: "media_player.living_room_tv", channel_number: "9" }],
    ["jellyha", "play_live_tv_channel", { entity_id: "media_player.jellyfin_tv", channel_name: "Channel Ten" }],
  ]);
  const none = await make("tv-guide-card", { channels: CHANNELS });
  assert.doesNotMatch(none.shadowRoot.innerHTML, /class="play"/, "no player: no play button");
});

test("the rows and the player open their details", async () => {
  const card = await make("tv-guide-card", ALL);
  const events = [];
  card.dispatchEvent = (e) => events.push(e.detail?.entityId);
  const rows = [{ dataset: { id: "sensor.epg_channel_three" }, addEventListener(_type, fn) { this.fn = fn; } }];
  card.shadowRoot.querySelectorAll = (s) => (s.includes(".rmain[data-id]") ? rows : []);
  card._bindAfter(card.shadowRoot);
  rows[0].fn();
  assert.deepEqual(events, ["sensor.epg_channel_three"]);
});

test("mini card: the programme to watch, when it ends, the channel and the times", async () => {
  const card = await make("tv-guide-mini-card", ALL);
  const html = card.shadowRoot.innerHTML;
  assert.match(html, /<ha-card class="lvl-live st-live bn">/);
  assert.match(html, /<div class="title">The Evening Travellers<\/div>/);
  assert.match(html, /<span class="bpt">Ends 11:05 PM<\/span>/);
  assert.match(html, /<button class="subt evt"[^>]*>Channel One · 9:10 PM – 11:05 PM<\/button>/);
  card._zoomed = true;
  card._sig = null;
  card._render();
  assert.match(card.shadowRoot.innerHTML, /class="rows"/);
});

test("mini card: illustration false is plain collapsed and zoomed, true or omitted keeps the banner", async () => {
  for (const extra of [{}, { illustration: true }]) {
    const c = await make("tv-guide-mini-card", { ...ALL, ...extra });
    assert.match(c.shadowRoot.innerHTML, /class="banner/, JSON.stringify(extra));
  }
  const card = await make("tv-guide-mini-card", { ...ALL, ...{ illustration: false } });
  const html = card.shadowRoot.innerHTML;
  assert.doesNotMatch(html, /class="banner/, "no banner collapsed");
  assert.match(html, /<div class="mini">/);
  assert.match(html, /<div class="title">The Evening Travellers<\/div>/, "the banner's title");
  assert.match(html, /<span class="st" title="Ends 11:05 PM">/);
  card._zoomed = true;
  card._sig = null;
  card._render();
  assert.doesNotMatch(card.shadowRoot.innerHTML, /class="banner/, "no banner zoomed");
  assert.match(card.shadowRoot.innerHTML, /class="rows"/);
});

test("other languages: French texts and times", async () => {
  const card = await make("tv-guide-card", { ...ALL, language: "fr" });
  const html = card.shadowRoot.innerHTML;
  assert.match(html, /En direct/);
  assert.match(html, /Prime time · 21:00/);
  assert.match(html, /Channel One · Film · 21:10 – 23:05/);
});

test("translations: every language has every English key", () => {
  const en = Object.keys(tv.TV_I18N.en);
  for (const [lang, table] of Object.entries(tv.TV_I18N)) assert.deepEqual(en.filter((k) => !(k in table)), [], lang);
  assert.equal(Object.keys(tv.TV_I18N).length, 22);
});

test("the editor writes only what differs from the defaults", () => {
  const ed = new (tv.customElements.get("tv-guide-card-editor"))();
  ed.setConfig({ type: "custom:tv-guide-card" });
  ed.hass = makeHass();
  const form = ed.children[0];
  const names = form.schema.flatMap((s) => (s.schema ? s.schema.map((x) => x.name) : [s.name]));
  for (const n of ["player", "mode", "prime_time", "max_items", "show_genres", "illustration_theme", "channels", "language"]) assert.ok(names.includes(n), n);
  let out;
  ed.dispatchEvent = (e) => (out = e.detail.config);
  form.listeners["value-changed"]({ detail: { value: { type: "custom:tv-guide-card", mode: "tonight", max_items: 6, player: "media_player.living_room_tv" } } });
  assert.deepEqual(json(out), { type: "custom:tv-guide-card", player: "media_player.living_room_tv" });
});

test("the editor sets its schema and labels again once the language's translations are in", () => {
  // Until its file has loaded, a language is an empty table reading the English texts (scripts/i18n-split.mjs).
  const tables = [tv.TV_I18N, tv.RC_I18N];
  const saved = tables.map((t) => ({ ...t.fr }));
  for (const t of tables) {
    for (const k of Object.keys(t.fr)) delete t.fr[k];
    Object.setPrototypeOf(t.fr, t.en);
  }
  try {
    const ed = new (tv.customElements.get("tv-guide-card-editor"))();
    const config = { type: "custom:tv-guide-card", language: "fr" };
    ed.setConfig(config);
    ed.hass = makeHass();
    const form = ed.children[0];
    const [schema, label] = [form.schema, form.computeLabel];
    assert.equal(label({ name: "player" }), tv.TV_I18N.en.ed_player);
    tables.forEach((t, i) => {
      Object.assign(t.fr, saved[i]);
    });
    // The redraw the translations loader asks for once the file is in: the same config again.
    ed.setConfig(config);
    assert.notEqual(form.schema, schema);
    assert.notEqual(form.computeLabel, label);
    assert.equal(form.computeLabel({ name: "player" }), saved[0].ed_player);
    // Nothing new: the form keeps its schema.
    const again = form.schema;
    ed.setConfig(config);
    assert.equal(form.schema, again);
  } finally {
    tables.forEach((t, i) => {
      Object.setPrototypeOf(t.fr, Object.prototype);
      Object.assign(t.fr, saved[i]);
    });
  }
});

test("charter: no filled button, channel rows with a 10 px radius", async () => {
  const card = await make("tv-guide-card", ALL);
  const css = card.shadowRoot.innerHTML;
  const rule = (sel) => css.match(new RegExp(`(?:^|[}\\s])${sel.replace(/[.()]/g, "\\$&")} \\{([^}]*)\\}`))?.[1] ?? "";
  for (const sel of [".gp", ".play", ".pl"]) {
    assert.match(rule(sel), /background: transparent/, sel);
    assert.match(rule(sel), /border: 1px solid color-mix\(in srgb, var\(--primary-text-color, #212121\) 18%, transparent\)/, sel);
  }
  for (const sel of [".gp.on", ".row.playing .play"]) {
    assert.ok(rule(sel), sel);
    assert.doesNotMatch(rule(sel), /background/, sel);
  }
  assert.match(rule(".gp"), /border-radius: 18px/);
  assert.match(rule(".pl"), /border-radius: 18px/);
  assert.match(rule(".row"), /border-radius: 10px/);
});

test("the minute timer draws the card again", async () => {
  const card = await make("tv-guide-card", ALL);
  card.connectedCallback();
  card.shadowRoot.innerHTML = "";
  tv.window.tick();
  assert.match(card.shadowRoot.innerHTML, /class="rows"/);
  card.disconnectedCallback();
});

test("times follow the profile's clock: no leading zero in 12-hour, two digits in 24-hour", () => {
  const d = new Date(2026, 10, 27, 9, 5);
  const fmt = (lang, tf) => tv.tvIntl(lang, tv.tvTimeOptions(lang, tf)).format(d).replace(/\s/g, " ");
  assert.equal(fmt("en", "12"), "9:05 AM");
  assert.equal(fmt("fr", "12"), "9:05 AM");
  assert.equal(fmt("en", "24"), "09:05");
  assert.equal(fmt("fr", "24"), "09:05");
  assert.equal(fmt("en", "language"), "9:05 AM");
  assert.equal(fmt("fr", "language"), "09:05");
  assert.equal(fmt("en", undefined), "9:05 AM");
});
