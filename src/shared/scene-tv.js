// ---------------------------------------------------------------------------
// The picture of the header: the television and what is on
// ---------------------------------------------------------------------------
import { decorSvg } from "./scene-furniture.js";
import { dotSvg, fadeSvg, glowSvg, labelSvg, pathSvg, plantSvg, rectSvg, sheenSvg } from "./scene-kit.js";

const TV_LIVE = "#d6337a";
const TV_LATER = "#3d4a8c";

// The header: the television, large, on its stand; on its screen the programme on air (two views, one after the other
// when `loop` is set, in s), the time of the next one, or nothing.
export const tvScene = (k, { state, time, loop }) => {
  const live = state === "live";
  const later = state === "later";
  const fade = (values) => (loop ? `<animate attributeName="opacity" values="${values}" dur="${loop}s" repeatCount="indefinite"/>` : "");
  const room = decorSvg(k, "living", -4) + rectSvg(284, 74, 140, 6, k.t2, 2);
  const frame = rectSvg(286, 2, 132, 70, k("#1b222c", "#0a0e14"), 4);
  const foot = sheenSvg(286, 2, 132, 70, 4, 0.1, 0.12) + rectSvg(340, 72, 24, 3, k("#39424e", "#8a93a3")) + dotSvg(410, 69.4, 1.2, live || later ? "#2e9e44" : "#e53935") +
    plantSvg(k, 436);
  if (live) {
    const dusk = rectSvg(290, 6, 124, 60, "#ff9a62") + fadeSvg("M290 6h124v60h-124Z", "#8a2f7d", 0, 0.85) + dotSvg(372, 34, 12, "#ffe29a") +
      pathSvg("M290 56l30 -26l22 18l26 -20l46 34v4H290Z", "#3b1c50");
    const noon = rectSvg(290, 6, 124, 60, "#4aa8ee") + fadeSvg("M290 6h124v60h-124Z", "#ffffff", 0, 0.5) + dotSvg(334, 30, 11, "#ffe066") +
      pathSvg("M290 54q30 -20 62 -6t62 -12V66H290Z", "#5fae4f") + pathSvg("M290 62q40 -12 76 -4t48 -4V66H290Z", "#3f8f43");
    const label = rectSvg(295, 10, 31, 13, "#e53935", 3) + labelSvg(310.5, 20.2, "LIVE", 10, "#fff");
    const progress = rectSvg(296, 59, 112, 3.6, "#ffffff", 1.8, 'opacity=".45"') + rectSvg(296, 59, 66, 3.6, "#ffffff", 1.8);
    return `${room}${glowSvg(352, 36, 150, TV_LIVE, k(0.38, 0.5), 85)}${frame}${dusk}<g opacity="0">${noon}${fade("0;0;1;1;0")}</g>${label}${progress}${foot}`;
  }
  if (later) {
    const stars = [[302, 14], [330, 12], [398, 18], [384, 10], [306, 54], [404, 52]].map(([x, y]) => dotSvg(x, y, 1, "#fff", 'opacity=".7"')).join("");
    return `${room}${glowSvg(352, 36, 150, TV_LATER, k(0.38, 0.5), 85)}${frame}${rectSvg(290, 6, 124, 60, "#241a4a")}<g>${stars}${fade("1;.3;1")}</g>${pathSvg("M290 66V56l26 -9l24 8l30 -11l44 14v8Z", "#3a2d70")}${labelSvg(352, 41, time, time.length > 8 ? 17 : 23, "#fff")}${foot}`;
  }
  return room + frame + rectSvg(290, 6, 124, 60, k("#2c3541", "#1a212b")) + pathSvg("M296 60L352 12M320 62L390 10", "none", "#ffffff", 7, 'opacity=".07"') + foot;
};
