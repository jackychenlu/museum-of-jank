/** Every scene is drawn in this coordinate space, whatever size the canvas has on screen. */
export const W = 400;
export const H = 220;

export type Lang = 'en' | 'zh';
export type Text = Record<Lang, string>;

/** What the player did since the previous frame. Both sides always get the same one. */
export interface Input {
  held: ReadonlySet<string>;
  pressed: ReadonlySet<string>;
  /** A tap on either scene, in scene coordinates. */
  tap: { x: number; y: number } | null;
}

export type Params = Record<string, number>;
export type Facts = Record<string, number>;

/** One half of an exhibit: the broken one or the fixed one. */
export interface Side {
  frame(dt: number, input: Input): void;
  draw(g: CanvasRenderingContext2D): void;
  /** Measured numbers. The plaque under the frame shows them and the tests check them. */
  facts(): Facts;
}

export interface Button {
  id: string;
  label: Text;
  keys: string[];
  /** Wide buttons are the main action. */
  main?: boolean;
}

/** `fps` is special: it sets how many frames per second the scene is given. */
export interface Choice {
  id: string;
  label: Text;
  options: number[];
  unit: string;
  start: number;
}

export type Cue =
  | { at: number; press: string }
  | { at: number; hold: string; until: number }
  | { at: number; tap: [number, number] };

export interface Exhibit {
  id: string;
  title: Text;
  /** What a player or tester actually says. */
  symptom: Text;
  /** How to make the bug happen. */
  tryIt: Text;
  why: Text;
  fix: Text;
  /** Why nobody notices during development. */
  slips: Text;
  /** What the fix costs, or when to leave it out. */
  cost: Text;
  buttons: Button[];
  choices: Choice[];
  taps?: boolean;
  /** The self-playing demo. The tests replay exactly this. */
  demo: { seconds: number; cues: Cue[]; poster: number };
  make(kind: 'broken' | 'fixed', params: Params): Side;
  /** One line for the plaque, plus whether the number is a bad one. */
  verdict(f: Facts, p: Params): { text: Text; bad: boolean };
  /** Counts mistakes, when one run can have several. Without it, only the verdict turning bad is a mistake. */
  wrongs?(f: Facts): number;
  code: { broken: string; ts: string; cs: string; gd: string };
}
