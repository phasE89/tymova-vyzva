// Safety limits of the game (the drills have their own in vyzva.config.ts).
/** Trainings one player may save in a day. */
export const SAVES_PER_DAY = 20;
/** How long a player may delete an own training. */
export const DELETE_MINUTES = 15;
/** Passes one player may send in a day, at most one to each teammate. */
export const PASSES_PER_DAY = 10;
/** Days a pass waits to be returned, today included. */
export const PASS_WAITS_DAYS = 3;
