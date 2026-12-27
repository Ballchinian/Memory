import { recall } from "./recall";

export const practiceMethods = { recall };

export type PracticeMethodId = keyof typeof practiceMethods;
