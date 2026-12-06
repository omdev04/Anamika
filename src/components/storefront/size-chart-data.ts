export interface SizeChartRow {
  size: string;
  chestIn: string;
  waistIn: string;
  hipIn: string;
  lengthIn: string;
}

export const STANDARD_SIZE_ROWS: SizeChartRow[] = [
  { size: "XS", chestIn: "34", waistIn: "28", hipIn: "36", lengthIn: "36" },
  { size: "S", chestIn: "36", waistIn: "30", hipIn: "38", lengthIn: "37" },
  { size: "M", chestIn: "38", waistIn: "32", hipIn: "40", lengthIn: "38" },
  { size: "L", chestIn: "40", waistIn: "34", hipIn: "42", lengthIn: "39" },
  { size: "XL", chestIn: "42", waistIn: "36", hipIn: "44", lengthIn: "40" },
  { size: "XXL", chestIn: "44", waistIn: "38", hipIn: "46", lengthIn: "41" },
  { size: "3XL", chestIn: "46", waistIn: "40", hipIn: "48", lengthIn: "42" },
];
