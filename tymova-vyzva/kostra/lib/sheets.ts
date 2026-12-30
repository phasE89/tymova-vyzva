// The drill figures: public/art/cviky/<art>.webp stands, <art>-serie.webp holds one whole repetition in cells, row by
// row from the top left. Cell 0 is the standing picture, the cells follow at an even pace and the last one leads back
// to cell 0. width and height are one cell in pixels, ms the whole repetition. components/DrillCard.tsx plays them.
// grow: where the cell has room above the head for a rope or a jump, the figure would come out smaller than the others.
export interface Sheet { columns: number; rows: number; frames: number; ms: number; width: number; height: number; grow?: number }

export const sheets: Record<string, Sheet> = {
  nozicky: { columns: 8, rows: 3, frames: 23, ms: 540, width: 300, height: 380 },
  "nozicky-divka": { columns: 8, rows: 3, frames: 23, ms: 540, width: 300, height: 380 },
  drepy: { columns: 9, rows: 3, frames: 26, ms: 760, width: 262, height: 380 },
  kliky: { columns: 4, rows: 6, frames: 24, ms: 1150, width: 450, height: 250 },
  plank: { columns: 4, rows: 9, frames: 36, ms: 1850, width: 442, height: 172 },
  "plank-kluk": { columns: 4, rows: 9, frames: 36, ms: 1800, width: 384, height: 176 },
  svihadlo: { columns: 6, rows: 4, frames: 24, ms: 500, width: 299, height: 383, grow: 1.1876 },
  anglicaky: { columns: 8, rows: 8, frames: 64, ms: 2560, width: 194, height: 253, grow: 1.1608 },
  "prihravky-zed": { columns: 8, rows: 6, frames: 48, ms: 1824, width: 224, height: 248 },
  vypady: { columns: 9, rows: 5, frames: 45, ms: 1800, width: 193, height: 276 },
  "sed-u-zdi": { columns: 10, rows: 3, frames: 30, ms: 1800, width: 227, height: 380 },
};
