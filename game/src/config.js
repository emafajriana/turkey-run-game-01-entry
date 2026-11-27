// Turkey Run — shared tuning constants. One place for every number the
// world, the renderer and the autopilot agree on, so a balance change
// never has to be chased through three files.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 600;

// The turkey's screen position stays fixed; the world scrolls past it.
export const TURKEY_X = 240;
export const TURKEY_W = 46;
export const TURKEY_H_STAND = 54;
export const TURKEY_H_SLIDE = 30;

export const GRAVITY = 2400; // px / s^2
export const JUMP_V = -900; // px / s, initial upward velocity
export const SLIDE_TIME = 0.55; // s

export const START_HEARTS = 3;
export const GOAL_METERS = 2500;
export const PX_PER_METER = 12;

// Speed in px/s. It grows with distance and again at each zone line.
export const BASE_SPEED = 330;
export const SPEED_PER_METER = 0.09;
export const MAX_SPEED = 640;
export const ZONE_SPEED_BONUS = 45;

// Spawn spacing in px, scaled so the gap is always jumpable at the
// current speed: a jump stays airborne ~0.75 s, so the floor gap is
// speed * 0.8, plus a random stretch.
export const MIN_GAP_FACTOR = 0.8;
export const GAP_RANDOM = 260;

// The farmer is visual pressure: he closes in on every hit and drifts
// back when the turkey strings together clean distance. He only
// catches the turkey when the last heart is gone.
export const FARMER_GAP_START = 190;
export const FARMER_GAP_PER_HIT = 75;
export const FARMER_GAP_RECOVER_PER_METER = 0.55;
export const FARMER_GAP_MIN = 42;

// Zones by distance (meters). Each zone changes the palette, the
// obstacle mix and the speed.
export const ZONES = [
  { name: 'FARMYARD', until: 800, speed: 0 },
  { name: 'FOREST', until: 1700, speed: ZONE_SPEED_BONUS },
  { name: 'KITCHEN YARD', until: Infinity, speed: ZONE_SPEED_BONUS * 2 },
];

export const SCORES = { corn: 10, feather: 50, pie: 25, meter: 1 };
