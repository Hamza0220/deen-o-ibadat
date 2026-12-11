"use client";

import { useId, useState } from "react";
import { CalculatorIcon, UsersThreeIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";
import {
  FITRANA_FOODS,
  GOLD_NISAB_TOLA,
  SILVER_NISAB_TOLA,
  fitranaOf,
  zakatOf,
  type FitranaFood,
  type NisabMethod,
  type Unit,
} from "@/lib/zakat";

/**
 * Zakat and fitrana calculators. Plain arithmetic on what the reader types (lib/zakat.ts): nothing is saved, sent
 * or remembered after the page closes, and the App never takes or moves money.
 *
 * It works for anyone: only gold, only silver, only cash, or any mix. The constants and the rule for mixed
 * holdings need a scholar's review before launch.
 */

const rupees = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 });
export const money = (n: number) => `Rs ${rupees.format(Math.round(n))}`;

/** Keeps digits, commas and one decimal point, so "1,50,000" can be typed as people write it. */
function cleanAmount(value: string): string {
  const kept = value.replace(/[^\d.,]/g, "");
  const dot = kept.indexOf(".");
  return dot === -1 ? kept : kept.slice(0, dot + 1) + kept.slice(dot + 1).replace(/\./g, "");
}

export function amountOf(value: string): number {
  const n = Number(value.replace(/,/g, ""));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function AmountField({
  label,
  urdu,
  hint,
  value,
  onChange,
  prefix = "Rs",
  inputMode = "decimal",
}: {
  label: string;
  urdu: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  prefix?: string;
  inputMode?: "decimal" | "numeric";
}) {
  const id = useId();
  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={id} className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm font-semibold">
        <span>{label}</span>
        <span lang="ur" dir="rtl" className="urdu-text text-sm font-normal text-muted">
          {urdu}
        </span>
      </label>
      <div className="relative">
        {prefix && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-semibold text-muted"
          >
            {prefix}
          </span>
        )}
        <input
          id={id}
          type="text"
          inputMode={inputMode}
          autoComplete="off"
          placeholder="0"
          value={value}
          onChange={(event) => onChange(cleanAmount(event.target.value))}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className={cn(
            "neu-inset min-h-12 w-full min-w-0 pr-3.5 text-base tabular-nums placeholder:text-muted/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
            prefix ? (prefix.length > 2 ? "pl-12" : "pl-11") : "pl-3.5",
          )}
        />
      </div>
      {hint && (
        <p id={`${id}-hint`} className="text-sm leading-5 text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

/** A weight with its own tola / gram switch */
function WeightField({
  label,
  urdu,
  value,
  unit,
  onValue,
  onUnit,
}: {
  label: string;
  urdu: string;
  value: string;
  unit: Unit;
  onValue: (value: string) => void;
  onUnit: (unit: Unit) => void;
}) {
  const id = useId();
  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={id} className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm font-semibold">
        <span>{label}</span>
        <span lang="ur" dir="rtl" className="urdu-text text-sm font-normal text-muted">
          {urdu}
        </span>
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0"
          value={value}
          onChange={(event) => onValue(cleanAmount(event.target.value))}
          className="neu-inset min-h-12 w-full min-w-0 px-3.5 text-base tabular-nums placeholder:text-muted/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        />
        <div role="radiogroup" aria-label={`${label}: unit`} className="flex shrink-0 gap-1">
          {(["tola", "gram"] as const).map((u) => (
            <button
              key={u}
              type="button"
              role="radio"
              aria-checked={unit === u}
              onClick={() => onUnit(u)}
              className={cn("min-h-12 min-w-14 rounded-[var(--radius-control)] px-3 text-sm font-semibold", unit === u ? "metal-gold" : "neu-raised-sm neu-press")}
            >
              {u}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5">
      <dt className={cn("text-sm", strong ? "font-semibold" : "text-muted")}>{label}</dt>
      <dd className={cn("text-right tabular-nums", strong && "font-semibold")}>{value}</dd>
    </div>
  );
}

export function ZakatCalculator() {
  const [v, setV] = useState({
    goldWeight: "",
    silverWeight: "",
    cash: "",
    trade: "",
    owed: "",
    debts: "",
    goldRate: "",
    silverRate: "",
  });
  const [goldUnit, setGoldUnit] = useState<Unit>("tola");
  const [silverUnit, setSilverUnit] = useState<Unit>("tola");
  const [method, setMethod] = useState<NisabMethod>("silver");
  const set = (key: keyof typeof v) => (value: string) => setV((old) => ({ ...old, [key]: value }));

  const result = zakatOf({
    goldWeight: amountOf(v.goldWeight),
    goldUnit,
    silverWeight: amountOf(v.silverWeight),
    silverUnit,
    cash: amountOf(v.cash),
    trade: amountOf(v.trade),
    owed: amountOf(v.owed),
    debts: amountOf(v.debts),
    goldRate: amountOf(v.goldRate),
    silverRate: amountOf(v.silverRate),
    method,
  });

  return (
    <section aria-labelledby="zakat-calc-title" className="neu-raised p-5 sm:p-8">
      <div className="flex items-center gap-3">
        <span className="neu-raised-sm inline-flex h-12 w-12 shrink-0 items-center justify-center text-accent" aria-hidden>
          <CalculatorIcon size={24} weight="light" />
        </span>
        <div>
          <h2 id="zakat-calc-title" className="font-display-tight text-2xl font-semibold">
            Zakat calculator
          </h2>
          <p lang="ur" dir="rtl" className="urdu-text inline-block text-muted">
            زکوٰۃ کا حساب
          </p>
        </div>
      </div>
      <p className="mt-3 text-sm leading-6 text-muted">
        Fill in only what you own. Leave the rest empty: you can have gold and no silver, or only cash, or any mix.
      </p>

      <fieldset className="mt-6">
        <legend className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Gold and silver you own</legend>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <WeightField label="Gold (weight)" urdu="سونا" value={v.goldWeight} unit={goldUnit} onValue={set("goldWeight")} onUnit={setGoldUnit} />
          <WeightField label="Silver (weight)" urdu="چاندی" value={v.silverWeight} unit={silverUnit} onValue={set("silverWeight")} onUnit={setSilverUnit} />
        </div>
      </fieldset>

      <fieldset className="mt-6">
        <legend className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Money and goods</legend>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <AmountField label="Cash at home and in the bank" urdu="نقد رقم اور بینک بیلنس" value={v.cash} onChange={set("cash")} />
          <AmountField label="Goods kept for sale, shares to trade" urdu="تجارتی مال" value={v.trade} onChange={set("trade")} />
          <AmountField
            label="Money owed to you"
            urdu="دیا ہوا قرض"
            hint="Only what you expect to get back."
            value={v.owed}
            onChange={set("owed")}
          />
          <AmountField
            label="Debts and bills due now"
            urdu="فوری واجب الادا قرض"
            hint="This is taken away from the total."
            value={v.debts}
            onChange={set("debts")}
          />
        </div>
      </fieldset>

      <fieldset className="mt-6">
        <legend className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Today&apos;s prices (per tola)</legend>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <AmountField
            label="Gold, price per tola"
            urdu="سونے کی فی تولہ قیمت"
            hint="Needed when you own gold. Use the rate of your own gold's purity from a jeweller."
            value={v.goldRate}
            onChange={set("goldRate")}
          />
          <AmountField
            label="Silver, price per tola"
            urdu="چاندی کی فی تولہ قیمت"
            hint="Needed when you own silver, or to find the nisab."
            value={v.silverRate}
            onChange={set("silverRate")}
          />
        </div>
      </fieldset>

      <fieldset className="mt-6">
        <legend className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Which nisab to use</legend>
        <div role="radiogroup" aria-label="Which nisab to use" className="mt-3 grid gap-2 sm:grid-cols-2">
          {(
            [
              ["silver", `Silver nisab (${SILVER_NISAB_TOLA} tola)`, "The usual choice in Pakistan"],
              ["gold", `Gold nisab (${GOLD_NISAB_TOLA} tola)`, "Followed by some scholars"],
            ] as const
          ).map(([value, title, note]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={method === value}
              onClick={() => setMethod(value)}
              className={cn(
                "min-h-14 rounded-[var(--radius-control)] px-4 py-2 text-left",
                method === value ? "metal-gold" : "neu-raised-sm neu-press",
              )}
            >
              <span className="block text-sm font-semibold">{title}</span>
              <span className="block text-xs opacity-80">{note}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="neu-inset mt-6 p-5" aria-live="polite">
        {result.status === "nothing" && (
          <p className="text-sm leading-6 text-muted">
            Add what you own above, for example your gold&apos;s weight, or your cash, and the result appears here with
            the reason.
          </p>
        )}
        {result.status === "need-rate" && (
          <div>
            <p className="text-sm font-semibold">Add today&apos;s {result.need} price per tola to finish.</p>
            <ul className="mt-2 list-disc space-y-1 ps-5 text-sm leading-6 text-muted">
              {result.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
        )}
        {(result.status === "due" || result.status === "below") && (
          <>
            <dl>
              {result.goldValue > 0 && <Row label="Your gold, at today's price" value={money(result.goldValue)} />}
              {result.silverValue > 0 && <Row label="Your silver, at today's price" value={money(result.silverValue)} />}
              {result.cashLike > 0 && <Row label="Cash, goods and money owed" value={money(result.cashLike)} />}
              {result.debts > 0 && <Row label="Minus debts due now" value={money(result.debts)} />}
              <Row label="Counted for zakat" value={money(result.net)} strong />
              <Row label={`Nisab (${result.nisabLabel})`} value={result.nisabValue === null ? "By weight" : money(result.nisabValue)} />
            </dl>
            <div className="gold-rule my-4" aria-hidden />
            {result.status === "due" ? (
              <div className="metal-gold rounded-[var(--radius-control)] px-5 py-4">
                <p className="text-sm font-semibold">Zakat due (2.5%)</p>
                <p className="font-display-tight text-3xl font-semibold tabular-nums sm:text-4xl">{money(result.due)}</p>
                <p lang="ur" dir="rtl" className="urdu-text inline-block text-base">
                  واجب الادا زکوٰۃ
                </p>
              </div>
            ) : (
              <p className="text-sm font-semibold leading-6">No zakat is due on these holdings by this rule.</p>
            )}
            <ul className="mt-3 list-disc space-y-1 ps-5 text-sm leading-6 text-muted">
              {result.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </>
        )}
        <p className="mt-4 text-sm leading-6 text-muted">
          Zakat is due on wealth that has stayed at or above the nisab for one full Islamic year. Jewellery, a mix of
          holdings and loans are matters scholars explain case by case: please ask one you trust. Nothing you type here
          is saved or sent.
        </p>
      </div>
    </section>
  );
}

export function FitranaCalculator() {
  const [people, setPeople] = useState("1");
  const [food, setFood] = useState<FitranaFood>("wheat");
  const [kg, setKg] = useState<Record<FitranaFood, string>>({ wheat: "", barley: "", dates: "", raisins: "" });
  const [price, setPrice] = useState("");
  const [direct, setDirect] = useState(false);
  const [perPersonDirect, setPerPersonDirect] = useState("");

  const info = FITRANA_FOODS.find((f) => f.id === food) ?? FITRANA_FOODS[0];
  const kgPerPerson = amountOf(kg[food]) || info.kg;
  const byFood = fitranaOf(amountOf(people), kgPerPerson, amountOf(price));
  const count = byFood.count;
  const perPerson = direct ? amountOf(perPersonDirect) : byFood.perPerson;
  const total = count * perPerson;

  return (
    <section aria-labelledby="fitrana-calc-title" className="neu-raised p-5 sm:p-8">
      <div className="flex items-center gap-3">
        <span className="neu-raised-sm inline-flex h-12 w-12 shrink-0 items-center justify-center text-accent" aria-hidden>
          <UsersThreeIcon size={24} weight="light" />
        </span>
        <div>
          <h2 id="fitrana-calc-title" className="font-display-tight text-2xl font-semibold">
            Fitrana
          </h2>
          <p lang="ur" dir="rtl" className="urdu-text inline-block text-muted">
            صدقۂ فطر
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-4">
        <AmountField
          label="People you give fitrana for"
          urdu="گھر کے افراد"
          hint="Yourself and everyone you support: children, parents, and others in your care."
          value={people}
          onChange={(value) => setPeople(value.replace(/\D/g, ""))}
          prefix=""
          inputMode="numeric"
        />

        <div role="radiogroup" aria-label="How to work out the amount" className="grid grid-cols-2 gap-2">
          {(
            [
              [false, "From a food"],
              [true, "I know the amount"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={label}
              type="button"
              role="radio"
              aria-checked={direct === value}
              onClick={() => setDirect(value)}
              className={cn("min-h-12 rounded-[var(--radius-control)] px-3 text-sm font-semibold", direct === value ? "metal-gold" : "neu-raised-sm neu-press")}
            >
              {label}
            </button>
          ))}
        </div>

        {direct ? (
          <AmountField
            label="Fitrana per person"
            urdu="فی کس فطرانہ"
            hint="Use this year's amount announced by your mosque or a trusted religious body."
            value={perPersonDirect}
            onChange={setPerPersonDirect}
          />
        ) : (
          <>
            <div role="radiogroup" aria-label="Which food" className="grid grid-cols-2 gap-2">
              {FITRANA_FOODS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="radio"
                  aria-checked={food === f.id}
                  onClick={() => setFood(f.id)}
                  className={cn("min-h-12 rounded-[var(--radius-control)] px-3 text-sm font-semibold", food === f.id ? "metal-gold" : "neu-raised-sm neu-press")}
                >
                  {f.en}
                  <span lang="ur" className="urdu-text ms-1 font-normal">
                    {f.ur}
                  </span>
                </button>
              ))}
            </div>
            <AmountField
              label="Kilograms per person"
              urdu="فی کس وزن (کلو)"
              hint={`Commonly announced: ${info.kg} kg of ${info.en.toLowerCase()}. Your mosque's figure may differ: type it here.`}
              value={kg[food]}
              onChange={(value) => setKg((old) => ({ ...old, [food]: value }))}
              prefix="kg"
            />
            <AmountField label={`Price of ${info.en.toLowerCase()} per kg today`} urdu="آج کی فی کلو قیمت" value={price} onChange={setPrice} />
          </>
        )}
      </div>

      <div className="neu-inset mt-6 p-5" aria-live="polite">
        <dl>
          <Row label="People" value={String(count)} />
          <Row label="Per person" value={money(perPerson)} />
        </dl>
        <div className="gold-rule my-4" aria-hidden />
        <p className="text-sm font-semibold">Total fitrana</p>
        <p className="font-display-tight text-3xl font-semibold tabular-nums text-accent sm:text-4xl">{money(total)}</p>
        <p className="mt-3 text-sm leading-6 text-muted">
          Give it before the Eid prayer, to those who deserve it. The hadith below say why and when. The weights above
          are the ones commonly announced; the mosque or scholar you follow decides yours.
        </p>
      </div>
    </section>
  );
}
