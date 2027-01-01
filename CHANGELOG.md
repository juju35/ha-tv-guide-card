# Changelog

## 1.3.3 - 2027-01-01

### Fixes
- **`animations: false`** stops everything that moves in the card: its transitions too, and what still moved outside the illustrated header. Its states and its buttons stay.

### Performance
- The JavaScript files of the release are minified: they are about a quarter smaller, so dashboards download and read them faster. Nothing else changes.

## 1.3.2 - 2026-12-27

### Fixes
- With the classic header (`illustration: false`), a page scrolled to its end no longer moves up when the card is drawn again.
- When a value changes, the card is updated in place instead of being written again: hover, focus, scroll and animations are kept.

## 1.3.1 - 2026-12-26

### Fixes
- The dashboard no longer jumps back up when the card is drawn again.

## 1.3.0 - 2026-12-24

### Features

- The header shows the living room of the other ha-* cards behind the television, with its wall and its floor.

## 1.2.0 - 2026-12-24

### Features

- The header puts the television first: twice as large, with what is on, a "LIVE" label and its progress, or the time of the
  evening's first programme, in front of a quiet living room.

### Fixes

- Mini card: a long programme line stops before the television instead of running over it.
- The picture fades where the text begins, so that a long title or status stays readable over it.

## 1.1.0 - 2026-12-22

### Features
- The illustrated header is redrawn, day and night: a living room with its window, a sofa, a plant and the television on its stand.
- The screen follows the programmes as before: a changing picture while on air, the time of the first programme before the evening, off with nothing to show. The mini card shows the whole room too.
- The picture fades in right of the text, whatever the length of the title and the width of the card.

## 1.0.3 - 2026-12-13

### Fixes
- Mini card: `illustration: false` now applies to the collapsed view too. Only the expanded view honoured it: the collapsed card kept the illustrated header. It now shows the plain compact header — the TV badge, the programme, when it starts or ends and the channel line — and the zoom button works as before.

## 1.0.2 - 2026-12-10

### Fixes
- **The cards no longer stay in English on the first opening of the app**: only English ships in the bundle, every other language is fetched when a card first needs it, and the cards are redrawn once it is in. That redraw only reached the cards attached to the page, while Home Assistant builds a view's cards and gives them their state before attaching them (one by one in the masonry view, and a cached view keeps them detached): a card drawn in English meanwhile kept English until the page was reloaded. Every card and visual editor configured so far is now redrawn, attached or not; the visual editor sets its fields and lists again once the translations are in; the language picked in Home Assistant's profile is fetched at start-up even when the page does not show it yet; and a language file that fails to load (a cold start, a network hiccup) is fetched again a few times, with a growing delay.
- **Outline buttons, as on the other ha-* cards**: the genre filters, the play buttons and the player button have a thin outline on a see-through face (no filled face any more); the chosen genre and the channel playing have an accent outline, the hovered button a light accent face. The genre filters and the player button use the 13 px text of the other cards' buttons and keep their height; the channel rows have the 10 px radius of the tiles.

## 1.0.1 - 2026-12-10

### Fixes
- Status pill: placed again whenever the card's width changes, even by a fraction of a pixel. The width was rounded, so a card crossing a CSS breakpoint by a quarter of a pixel kept the old placement, the title cut beside the label.
- Status pill: a title or a label cut by less than a pixel is now seen — their whole widths are measured from their text (fractional), not from the whole-pixel scroll and client widths.

## 1.0.0 - 2026-11-27

### Features
- First version of the TV guide card (`custom:tv-guide-card`) and its mini card (`custom:tv-guide-mini-card`): tonight's programme (or what is on now) on each channel, with the genre and the times, a progress bar while on air and the programme that follows.
- EPG sources: XMLTV EPG, Programme TNT FR, EPG (open-epg.com), calendars, and template or RESTful sensors, mixed as needed; the channel's name and logo come from the integration when it gives them.
- Genre filters (movie, series, sport, kids, news, documentary, show), from the guide's category or found in the programme's text in the card's 22 languages.
- Optional play button: the channel's stream on a media player, a source, a script or any action; the channel being watched is highlighted.
- Illustrated header: a living room whose television shows a changing picture on air, the evening's first time before it, a dark screen with nothing on; light and dark themes.
- Visual editor for both cards; 22 languages.
