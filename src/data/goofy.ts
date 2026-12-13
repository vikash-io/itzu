export type ExpressionId = "blinking" | "happy" | "sleeping" | "touch" | "idle";

export interface ExpressionState {
  id: ExpressionId;
  label: string;
  code: string;
  description: string;
  triggerLabel: string;
}

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  durationLabel: string;
  elapsedLabel: string;
  progressPct: number;
  artAccent: string;
}

export interface PhotoFrameItem {
  id: string;
  title: string;
  sourceNote: string;
  palette: [string, string, string];
  motif: "horizon" | "orbit" | "arch";
}

export interface EssentialSpec {
  number: string;
  title: string;
  summary: string;
  detail: string;
}

export const EXPRESSION_STATES: ExpressionState[] = [
  {
    id: "blinking",
    label: "Blinking",
    code: "01 // ATTENTIVE",
    description:
      "Natural rhythmic blinks that keep the device feeling quietly alive beside your workspace.",
    triggerLabel: "Idle cycle",
  },
  {
    id: "happy",
    label: "Happy",
    code: "02 // DELIGHTED",
    description:
      "Happy curved eyes when you pick Goofy up or wake its screen.",
    triggerLabel: "Wake / Greet",
  },
  {
    id: "sleeping",
    label: "Sleeping",
    code: "03 // REST",
    description:
      "Gentle resting eyelids when Goofy settles down into quiet standby.",
    triggerLabel: "Low-power rest",
  },
  {
    id: "touch",
    label: "Touch Reaction",
    code: "04 // RESPONSIVE",
    description:
      "Reacts straight away when you tap its touch screen.",
    triggerLabel: "Tap display",
  },
  {
    id: "idle",
    label: "Idle Animations",
    code: "05 // AMBIENT",
    description:
      "Subtle glance shifts and ambient animations while carried on your keys or bag.",
    triggerLabel: "Ambient glance",
  },
];

export const MUSIC_TRACKS: MusicTrack[] = [
  {
    id: "m-1",
    title: "Ivory Morning",
    artist: "Kenji Sato",
    album: "Studio Sessions 02",
    durationLabel: "03:34",
    elapsedLabel: "01:42",
    progressPct: 48,
    artAccent: "#E87545",
  },
  {
    id: "m-2",
    title: "Harbour Line",
    artist: "Nora Lin",
    album: "Sand & Salt",
    durationLabel: "03:08",
    elapsedLabel: "02:05",
    progressPct: 66,
    artAccent: "#17212B",
  },
  {
    id: "m-3",
    title: "Keychain Signal",
    artist: "Atelier Mono",
    album: "Frequency 04",
    durationLabel: "04:02",
    elapsedLabel: "01:12",
    progressPct: 30,
    artAccent: "#E8D9C5",
  },
];


