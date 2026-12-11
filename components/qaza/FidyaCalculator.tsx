"use client";

import { useState } from "react";
import { BowlFoodIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";
import { FITRANA_FOODS, fitranaOf, type FitranaFood } from "@/lib/zakat";
import { AmountField, Row, amountOf, money } from "@/components/zakat/Calculators";

/**
 * Fidya: for someone who cannot fast and cannot make the fasts up later, feeding one poor person for each day
 * (Quran 2:184). The amount per day is worked out like fitrana, from a food's weight and today's price, or typed
 * in directly. Simple arithmetic on what is typed; nothing is saved or sent. The figures are for a scholar to
 * confirm.
 */
export function FidyaCalculator() {
  const [days, setDays] = useState("30");
  const [food, setFood] = useState<FitranaFood>("wheat");
  const [kg, setKg] = useState<Record<FitranaFood, string>>({ wheat: "", barley: "", dates: "", raisins: "" });
  const [price, setPrice] = useState("");
  const [direct, setDirect] = useState(false);
  const [perDayDirect, setPerDayDirect] = useState("");

  const info = FITRANA_FOODS.find((f) => f.id === food) ?? FITRANA_FOODS[0];
  const byFood = fitranaOf(amountOf(days), amountOf(kg[food]) || info.kg, amountOf(price));
  const count = byFood.count;
  const perDay = direct ? amountOf(perDayDirect) : byFood.perPerson;

  return (
    <section aria-labelledby="fidya-title" className="neu-raised p-5 sm:p-8">
      <div className="flex items-center gap-3">
        <span className="neu-raised-sm inline-flex size-12 shrink-0 items-center justify-center text-accent" aria-hidden>
          <BowlFoodIcon size={24} weight="light" />
        </span>
        <div>
          <h2 id="fidya-title" className="font-display-tight text-2xl font-semibold">
            Fidya
          </h2>
          <p lang="ur" dir="rtl" className="urdu-text inline-block text-muted">
            فدیہ
          </p>
        </div>
      </div>
      <p className="mt-4 text-sm leading-6 text-muted">
        For those who cannot fast and cannot make the fasts up later, such as the very old or someone with a lasting
        illness: one poor person is fed for each day. Someone who can make the days up later keeps the qaza fasts
        instead.
      </p>

      <div className="mt-6 grid gap-4">
        <AmountField
          label="Fasts not kept"
          urdu="روزوں کی تعداد"
          value={days}
          onChange={(value) => setDays(value.replace(/\D/g, "").slice(0, 3))}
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
              className={cn(
                "min-h-12 rounded-[var(--radius-control)] px-3 text-sm font-semibold",
                direct === value ? "metal-gold" : "neu-raised-sm neu-press",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {direct ? (
          <AmountField
            label="Fidya for one day"
            urdu="ایک دن کا فدیہ"
            hint="Use the amount announced by your mosque or a trusted religious body."
            value={perDayDirect}
            onChange={setPerDayDirect}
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
                  className={cn(
                    "min-h-12 rounded-[var(--radius-control)] px-3 text-sm font-semibold",
                    food === f.id ? "metal-gold" : "neu-raised-sm neu-press",
                  )}
                >
                  {f.en}
                  <span lang="ur" className="urdu-text ms-1 font-normal">
                    {f.ur}
                  </span>
                </button>
              ))}
            </div>
            <AmountField
              label="Kilograms for one day"
              urdu="ایک دن کا وزن (کلو)"
              hint={`Many scholars set one day's fidya at the same amount as one fitrana: commonly ${info.kg} kg of ${info.en.toLowerCase()}. Your mosque's figure may differ: type it here.`}
              value={kg[food]}
              onChange={(value) => setKg((old) => ({ ...old, [food]: value }))}
              prefix="kg"
            />
            <AmountField
              label={`Price of ${info.en.toLowerCase()} per kg today`}
              urdu="آج کی فی کلو قیمت"
              value={price}
              onChange={setPrice}
            />
          </>
        )}
      </div>

      <div className="neu-inset mt-6 p-5" aria-live="polite">
        <dl>
          <Row label="Days" value={String(count)} />
          <Row label="For one day" value={money(perDay)} />
        </dl>
        <div className="gold-rule my-4" aria-hidden />
        <p className="text-sm font-semibold">Total fidya</p>
        <p className="font-display-tight text-3xl font-semibold tabular-nums text-accent sm:text-4xl">
          {money(count * perDay)}
        </p>
        <p className="mt-3 text-sm leading-6 text-muted">
          Give it yourself, as food or its value, to those in need. The App never takes, holds or sends money.
        </p>
      </div>
    </section>
  );
}
