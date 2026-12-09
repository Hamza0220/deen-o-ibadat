/**
 * Zakat and fitrana arithmetic, kept apart from the screen so it can be checked on its own. Pure functions: no
 * storage, no network, nothing is remembered or sent.
 *
 * The figures and the rule for mixed holdings follow the Hanafi view that is common in Pakistan (nisab of 7.5 tola
 * of gold or 52.5 tola of silver, one tola = 11.664 g, rate one-fortieth), with the other common view (gold nisab
 * for savings) offered as a choice. They are interface constants, not rulings of ours, and the page that uses them
 * says so and asks the reader to confirm with a scholar. The sources are shown on the page from the Hadith API.
 */

export const TOLA_GRAMS = 11.664;
export const SILVER_NISAB_TOLA = 52.5; // 612.36 g
export const GOLD_NISAB_TOLA = 7.5; // 87.48 g
export const ZAKAT_RATE = 0.025;

export type Unit = "tola" | "gram";
export type NisabMethod = "silver" | "gold";

export type ZakatInput = {
  goldWeight: number;
  goldUnit: Unit;
  silverWeight: number;
  silverUnit: Unit;
  /** Cash at home, in the bank, savings */
  cash: number;
  /** Goods kept for sale, and shares or funds held to trade */
  trade: number;
  /** Money owed to you that you expect to get back */
  owed: number;
  /** Debts and bills due now */
  debts: number;
  /** Today's price of one tola of the gold you own, and of silver */
  goldRate: number;
  silverRate: number;
  method: NisabMethod;
};

export type ZakatResult =
  | { status: "nothing" }
  | {
      /** Which price is still needed to decide or to work out the amount */
      status: "need-rate";
      need: "gold" | "silver";
      steps: string[];
    }
  | {
      status: "below" | "due";
      /** What was counted, in rupees */
      goldValue: number;
      silverValue: number;
      cashLike: number;
      total: number;
      debts: number;
      net: number;
      /** Nisab as value in rupees (null when the rule compares weight only) */
      nisabValue: number | null;
      nisabLabel: string;
      due: number;
      steps: string[];
    };

export const toTola = (weight: number, unit: Unit): number => (unit === "gram" ? weight / TOLA_GRAMS : weight);
const num = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);
const fmt = (n: number) => (Math.round(n * 100) / 100).toString();

export function zakatOf(input: ZakatInput): ZakatResult {
  const goldTola = toTola(num(input.goldWeight), input.goldUnit);
  const silverTola = toTola(num(input.silverWeight), input.silverUnit);
  const cashLike = num(input.cash) + num(input.trade) + num(input.owed);
  const debts = num(input.debts);
  const goldRate = num(input.goldRate);
  const silverRate = num(input.silverRate);

  const hasGold = goldTola > 0;
  const hasSilver = silverTola > 0;
  const hasOther = cashLike > 0;
  if (!hasGold && !hasSilver && !hasOther) return { status: "nothing" };

  const goldValue = goldTola * goldRate;
  const silverValue = silverTola * silverRate;
  const steps: string[] = [];

  // The Hanafi rule for one kind of holding only: it is measured against its own nisab, by weight.
  if (input.method === "silver" && hasGold && !hasSilver && !hasOther) {
    steps.push(`You hold only gold: ${fmt(goldTola)} tola. Its own nisab is ${GOLD_NISAB_TOLA} tola (87.48 g).`);
    const reached = goldTola >= GOLD_NISAB_TOLA;
    if (!reached) steps.push("Your gold is below that, so no zakat is due on it by this rule.");
    if (reached && goldRate === 0) return { status: "need-rate", need: "gold", steps };
    const net = Math.max(0, goldValue - debts);
    return {
      status: reached ? "due" : "below",
      goldValue,
      silverValue: 0,
      cashLike: 0,
      total: goldValue,
      debts,
      net,
      nisabValue: null,
      nisabLabel: `${GOLD_NISAB_TOLA} tola of gold`,
      due: reached ? net * ZAKAT_RATE : 0,
      steps,
    };
  }
  if (input.method === "silver" && hasSilver && !hasGold && !hasOther) {
    steps.push(`You hold only silver: ${fmt(silverTola)} tola. Its own nisab is ${SILVER_NISAB_TOLA} tola (612.36 g).`);
    const reached = silverTola >= SILVER_NISAB_TOLA;
    if (!reached) steps.push("Your silver is below that, so no zakat is due on it by this rule.");
    if (reached && silverRate === 0) return { status: "need-rate", need: "silver", steps };
    const net = Math.max(0, silverValue - debts);
    return {
      status: reached ? "due" : "below",
      goldValue: 0,
      silverValue,
      cashLike: 0,
      total: silverValue,
      debts,
      net,
      nisabValue: null,
      nisabLabel: `${SILVER_NISAB_TOLA} tola of silver`,
      due: reached ? net * ZAKAT_RATE : 0,
      steps,
    };
  }

  // Everything else is added up by value and measured against one nisab (the silver one, or the gold one if chosen).
  const nisabTola = input.method === "silver" ? SILVER_NISAB_TOLA : GOLD_NISAB_TOLA;
  const nisabRate = input.method === "silver" ? silverRate : goldRate;
  const nisabName = input.method === "silver" ? "silver" : "gold";
  steps.push(
    hasGold || hasSilver
      ? "Your gold, silver, cash and goods are added up by their value today."
      : "Your cash and goods are added up.",
  );
  steps.push(
    `The nisab used is ${nisabTola} tola of ${nisabName} (${fmt(nisabTola * TOLA_GRAMS)} g), at today's price.`,
  );
  // Prices we need: each metal we hold, and the price of the nisab metal.
  if (hasGold && goldRate === 0) return { status: "need-rate", need: "gold", steps };
  if (hasSilver && silverRate === 0) return { status: "need-rate", need: "silver", steps };
  if (nisabRate === 0) return { status: "need-rate", need: input.method === "silver" ? "silver" : "gold", steps };

  const total = goldValue + silverValue + cashLike;
  const net = Math.max(0, total - debts);
  const nisabValue = nisabTola * nisabRate;
  const reached = net >= nisabValue;
  if (debts > 0) steps.push("Debts due now are taken away before the nisab is checked.");
  steps.push(reached ? "Your total reaches the nisab." : "Your total is below the nisab, so no zakat is due by this rule.");
  return {
    status: reached ? "due" : "below",
    goldValue,
    silverValue,
    cashLike,
    total,
    debts,
    net,
    nisabValue,
    nisabLabel: `${nisabTola} tola of ${nisabName}`,
    due: reached ? net * ZAKAT_RATE : 0,
    steps,
  };
}

/** What each person's fitrana is, in the four foods, by the weights commonly announced (editable on the screen). */
export const FITRANA_FOODS = [
  { id: "wheat", en: "Wheat or flour", ur: "گندم یا آٹا", kg: 2.047 },
  { id: "barley", en: "Barley", ur: "جو", kg: 4.094 },
  { id: "dates", en: "Dates", ur: "کھجور", kg: 4.094 },
  { id: "raisins", en: "Raisins", ur: "کشمش", kg: 4.094 },
] as const;
export type FitranaFood = (typeof FITRANA_FOODS)[number]["id"];

export function fitranaOf(people: number, kgPerPerson: number, pricePerKg: number) {
  const count = Math.floor(num(people));
  const perPerson = num(kgPerPerson) * num(pricePerKg);
  return { count, perPerson, total: count * perPerson };
}
