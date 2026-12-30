// PIN rules shared by the sign-in page and the server. The server decides.
export const GUESSABLE_PIN = "Tenhle PIN by uhodl každý. Vymysli si jiný.";

/** 1111, 1234, 9876, 8901 */
const isRun = (pin: string) => {
  const step = (Number(pin[1]) - Number(pin[0]) + 10) % 10;
  return [0, 1, 9].includes(step) && [...pin].every((digit, i) => !i || (Number(digit) - Number(pin[i - 1]) + 10) % 10 === step);
};
/** A teammate tries these first: runs, one digit four times and the years children are born in. */
export const guessablePin = (pin: string) => isRun(pin) || /^20[0-3]\d$/.test(pin);
/** Too weak for the coach's PIN of a live game. */
export const weakCoachPin = (pin: string) => !/^\d{6,12}$/.test(pin) || isRun(pin) || new Set(pin).size < 3;
