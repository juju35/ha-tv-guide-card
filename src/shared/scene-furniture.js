// ---------------------------------------------------------------------------
// The furniture of the room, kept quiet behind the subject
// ---------------------------------------------------------------------------
import { fadedIn, muted } from "./scene-kit.js";

// Its drawing: `{day|night}` where the two differ. In full colour here, muted towards the wall by decorSvg(). The same
// rooms are drawn by the other ha-* cards.
export const DECOR_PARTS = {
  living: `<g transform="translate(-818 0)">
    <path d="M1026 30 V76 M1018 78 H1034" stroke="{#8b95a5|#7a849a}" stroke-width="2"/>
    <path d="M1016 30 L1020 18 H1032 L1036 30Z" fill="{#bfc5cf|#5d6479}"/>
    <path d="M1024 19l-2 10 M1028 19l2 10" stroke="{#ece7df|#262a33}" opacity=".65"/>
    <rect x="1060" y="76" width="130" height="4" rx="2" fill="{#bf2b2b|#f06a6a}" opacity="0.35"/>
    <rect x="1074" y="14" width="50" height="26" rx="1.5" fill="{#a48764|#5e4c3b}"/>
    <rect x="1076" y="16" width="46" height="22" fill="{#cfe0d0|#33405c}"/>
    <path d="M1078 36 L1090 26 L1098 32 L1108 22 L1120 36Z" fill="{#82ad29|#4f9028}"/>
    <circle cx="1086" cy="22" r="3" fill="{#9a5a00|#f0a43a}"/>
    <path d="M1048 48 Q1048 42 1054 42 H1144 Q1150 42 1150 48 V60 H1048Z" fill="{#9e4cbe|#683c84}"/>
    <rect x="1042" y="54" width="12" height="20" rx="4" fill="{#9e4cbe|#683c84}"/>
    <rect x="1144" y="54" width="12" height="20" rx="4" fill="{#9e4cbe|#683c84}"/>
    <rect x="1052" y="58" width="94" height="12" rx="3" fill="{#9e4cbe|#683c84}"/>
    <path d="M1099 58 V70" stroke="{#ece7df|#262a33}" stroke-width="1" opacity="0.6"/>
    <rect x="1060" y="48" width="14" height="10" rx="3" fill="{#e2bf55|#957e34}"/>
    <rect x="1124" y="48" width="14" height="10" rx="3" fill="{#6298c9|#385e81}"/>
    <path d="M1099 43V58 M1054 59H1144 M1054 66H1144 M1054 55V69 M1144 55V69" stroke="{#ece7df|#262a33}" opacity=".48"/>
    <path d="M1063 51l8 4m-8 0 8-4 M1127 51l8 4m-8 0 8-4" stroke="{#ece7df|#262a33}" opacity=".65"/>
    <g fill="none" stroke="{#e6e8eb|#d9dce1}" opacity=".65">
    <path d="M1051 52V48Q1051 45 1055 45H1143Q1147 45 1147 48V52 M1045 68V57H1051V68 M1147 68V57H1153V68 M1057 61H1096 M1102 61H1141" stroke-dasharray="2 2"/>
    <path d="M1062 53l5 -4 5 4 -5 4Z M1126 53l5 -4 5 4 -5 4Z"/></g>
    <path d="M1082 50h3m-1.5 -1.5v3 M1113 50h3m-1.5 -1.5v3 M1091 54h3m-1.5 -1.5v3 M1104 54h3m-1.5 -1.5v3" stroke="{#ece7df|#262a33}" opacity=".7"/>
    <path d="M1048 70 v6 M1150 70 v6" stroke="{#a9875e|#5a4632}" stroke-width="2.4"/>
    <rect x="1164" y="64" width="34" height="4" rx="1" fill="{#a48764|#5e4c3b}"/>
    <path d="M1168 68 V76 M1194 68 V76" stroke="{#a9875e|#5a4632}" stroke-width="2"/>
    <rect x="1176" y="60" width="8" height="4" rx="1" fill="{#ec802b|#b56122}"/>
    <g transform="translate(1210 0)">
    <rect x="4" y="22" width="64" height="36" rx="2" fill="{#464c5a|#1e2126}"/>
    <rect x="7" y="25" width="58" height="30" fill="{#566079|#2a2f3a}"/>
    <rect x="0" y="62" width="72" height="14" rx="2" fill="{#a48764|#5e4c3b}"/>
    <path d="M36 62 V76" stroke="{#ece7df|#262a33}" stroke-width="1"/>
    <circle cx="28" cy="69" r="1" fill="{#8b93a1|#798295}"/>
    <circle cx="44" cy="69" r="1" fill="{#8b93a1|#798295}"/>
    <path d="M5 65h21m-16 8h19m16 -8h21m-20 8h16 M11 37l9 -9m-6 13 13 -13" stroke="{#fff|#c9d0db}" fill="none" opacity=".44"/>
    <circle cx="62" cy="56.5" r=".8" fill="{#bf2b2b|#f06a6a}"/></g>
    <path d="M1166 65h9m8 1h12 M1294 73l2 -2 2 2 2 -2 2 2" stroke="{#fff|#c9d0db}" fill="none" opacity=".44"/>
    <path d="M1064 78h120" stroke="{#ece7df|#262a33}" stroke-width="2" stroke-dasharray="3 3"/>
    <path d="M1168 67h12" stroke="{#a9875e|#5a4632}" opacity=".35"/></g>`,
};

// The furniture of a room, muted, fading in after the text.
export const decorSvg = (k, name) => {
  const parts = DECOR_PARTS[name].replace(/\{([^{}|]*)\|([^{}|]*)\}/g, k("$1", "$2"));
  return fadedIn(muted(k, parts, k(0.34, 0.38)));
};
