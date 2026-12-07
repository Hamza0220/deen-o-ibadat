"use client";

import { useId, useState } from "react";
import { CalculatorIcon, UsersThreeIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";

/**
 * Zakat and fitrana calculators. Plain arithmetic on what the reader types:
 * nothing is saved, sent or remembered after the page closes, and the App
 * never takes or moves money.
 *
 * The constants below need a scholar's review before launch.
 */

/** Nisab in silver: five awaq (Sahih al-Bukhari 1447) = 200 dirhams, commonly given as 52.5 tola (612.36 g). */
const SILVER_NISAB_TOLA = 52.5;
/** One-fortieth (2.5%) of the savings. */
const ZAKAT_RATE = 0.025;

const rupees = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 });
const money = (n: number) => `Rs ${rupees.format(Math.round(n))}`;

/** Keeps digits, commas and one decimal point, so "1,50,000" can be typed as people write it. */
function cleanAmount(value: string): string {
  const kept = value.replace(/[^\d.,]/g, "");
  const dot = kept.indexOf(".");
  return dot === -1 ? kept : kept.slice(0, dot + 1) + kept.slice(dot + 1).replace(/\./g, "");
}

function amountOf(value: string): number {
  const n = Number(value.replace(/,/g, ""));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function AmountField({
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
            prefix ? "pl-11" : "pl-3.5",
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

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5">
      <dt className={cn("text-sm", strong ? "font-semibold" : "text-muted")}>{label}</dt>
      <dd className={cn("tabular-nums", strong ? "font-semibold" : "")}>{value}</dd>
    </div>
  );
}

export function ZakatCalculator() {
  const [v, setV] = useState({ cash: "", gold: "", silver: "", business: "", owed: "", debts: "", silverRate: "" });
  const set = (key: keyof typeof v) => (value: string) => setV((old) => ({ ...old, [key]: value }));

  const assets = amountOf(v.cash) + amountOf(v.gold) + amountOf(v.silver) + amountOf(v.business) + amountOf(v.owed);
  const net = Math.max(0, assets - amountOf(v.debts));
  const rate = amountOf(v.silverRate);
  const nisab = rate > 0 ? SILVER_NISAB_TOLA * rate : null;
  const due = nisab !== null && net > 0 && net >= nisab;

  return (
    <section aria-labelledby="zakat-calc-title" className="neu-raised p-6 sm:p-8">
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

      <fieldset className="mt-6">
        <legend className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">What you own today</legend>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <AmountField label="Cash at home and in the bank" urdu="نقد رقم اور بینک بیلنس" value={v.cash} onChange={set("cash")} />
          <AmountField label="Gold, at today's price" urdu="سونا، آج کی قیمت پر" value={v.gold} onChange={set("gold")} />
          <AmountField label="Silver, at today's price" urdu="چاندی، آج کی قیمت پر" value={v.silver} onChange={set("silver")} />
          <AmountField label="Goods kept for sale" urdu="تجارتی مال" value={v.business} onChange={set("business")} />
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
        <legend className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Nisab</legend>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <AmountField
            label="Silver price per tola today"
            urdu="آج چاندی کی فی تولہ قیمت"
            hint={`The nisab used here is ${SILVER_NISAB_TOLA} tola (612.36 g) of silver.`}
            value={v.silverRate}
            onChange={set("silverRate")}
          />
        </div>
      </fieldset>

      <div className="neu-inset mt-6 p-5" aria-live="polite">
        <dl>
          <Row label="Total you own" value={money(assets)} />
          <Row label="Minus debts due now" value={money(amountOf(v.debts))} />
          <Row label="Savings counted for zakat" value={money(net)} strong />
          <Row label={`Nisab (${SILVER_NISAB_TOLA} tola silver)`} value={nisab === null ? "Add the silver price" : money(nisab)} />
        </dl>
        <div className="gold-rule my-4" aria-hidden />
        {nisab === null ? (
          <p className="text-sm leading-6 text-muted">
            Add today&apos;s silver price per tola to see whether zakat is due on your savings.
          </p>
        ) : due ? (
          <div className="metal-gold rounded-[var(--radius-control)] px-5 py-4">
            <p className="text-sm font-semibold">Zakat due (2.5%)</p>
            <p className="font-display-tight text-4xl font-semibold tabular-nums">{money(net * ZAKAT_RATE)}</p>
            <p lang="ur" dir="rtl" className="urdu-text inline-block text-base">
              واجب الادا زکوٰۃ
            </p>
          </div>
        ) : (
          <p className="text-sm leading-6">
            Your savings are below the nisab, so this calculator shows no zakat due on them.
          </p>
        )}
        <p className="mt-4 text-sm leading-6 text-muted">
          Zakat is due on savings that have stayed at or above the nisab for one full Islamic year. Nothing you type here
          is saved or sent.
        </p>
      </div>
    </section>
  );
}

export function FitranaCalculator() {
  const [people, setPeople] = useState("1");
  const [perPerson, setPerPerson] = useState("");
  const count = Math.floor(amountOf(people));
  const total = count * amountOf(perPerson);

  return (
    <section aria-labelledby="fitrana-calc-title" className="neu-raised p-6 sm:p-8">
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
          label="People in your household"
          urdu="گھر کے افراد"
          hint="Everyone you give fitrana for, young and old."
          value={people}
          onChange={(value) => setPeople(value.replace(/\D/g, ""))}
          prefix=""
          inputMode="numeric"
        />
        <AmountField
          label="Fitrana per person"
          urdu="فی کس فطرانہ"
          hint="Use this year's amount announced by your mosque or a trusted religious body. It is different for wheat, barley, dates and raisins."
          value={perPerson}
          onChange={setPerPerson}
        />
      </div>

      <div className="neu-inset mt-6 p-5" aria-live="polite">
        <dl>
          <Row label="People" value={String(count)} />
          <Row label="Per person" value={money(amountOf(perPerson))} />
        </dl>
        <div className="gold-rule my-4" aria-hidden />
        <p className="text-sm font-semibold">Total fitrana</p>
        <p className="font-display-tight text-4xl font-semibold tabular-nums text-accent">{money(total)}</p>
        <p className="mt-3 text-sm leading-6 text-muted">When to give it is in the hadith from Sahih al-Bukhari below.</p>
      </div>
    </section>
  );
}
