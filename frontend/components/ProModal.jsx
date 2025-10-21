"use client";

import { useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Check,
  X,
  Crown,
  Sparkles,
  ShieldCheck,
  Clock,
  BarChart3,
  HelpCircle,
  Globe2,
} from "lucide-react";
import { startSubscription } from "@/lib/subscribe";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";

/**
 * Prices per currency (source of truth)
 * Adjust values as needed; labels are formatted via Intl at render time.
 */
const PRICES = {
  BDT: { proMonthly: 499, free: 0, currency: "BDT", locale: "en-BD" },
  USD: { proMonthly: 4.99, free: 0, currency: "USD", locale: "en-US" },
}

function formatMoney(amount, currency) {
  const { currency: ccy, locale } = PRICES[currency];
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: ccy,
    maximumFractionDigits: ccy === "USD" ? 2 : 0,
  }).format(amount);
}

export default function ProModal({ open, onOpenChange }) {
  const [paymentCurrency, setPaymentCurrency] = useState("BDT");

  const freePriceLabel = useMemo(
    () => formatMoney(PRICES[paymentCurrency].free, paymentCurrency),
    [paymentCurrency]
  );

  const proPriceLabel = useMemo(
    () => `${formatMoney(PRICES[paymentCurrency].proMonthly, paymentCurrency)}/mo`,
    [paymentCurrency]
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="
          w-[94vw] sm:w-auto max-w-4xl p-0 overflow-y-auto rounded-2xl 
          max-h-[88dvh] sm:max-h-[86dvh]
        "
      >
        {/* Gradient header band */}
        <div className="relative">
          <div className="absolute inset-0 bg-[radial-gradient(80%_120%_at_50%_0%,hsl(var(--primary)/0.15),transparent_60%)]" />
          <DialogHeader className="relative px-5 sm:px-8 pt-6 pb-3">
            <div className="inline-flex items-center gap-2 text-primary">
              <Crown className="h-5 w-5" />
              <DialogTitle className="text-xl sm:text-2xl leading-none">
                IELTS Pro — Unlock Everything
              </DialogTitle>
            </div>
            <DialogDescription className="mt-2 text-sm sm:text-base">
              Full mock tests, deeper analytics, and premium practice to push your band higher.
            </DialogDescription>

            {/* Currency on top */}
            <div className="mt-4">
              <CurrencyPicker
                value={paymentCurrency}
                onChange={(v) => setPaymentCurrency(v)}
              />
            </div>
          </DialogHeader>
        </div>

        {/* Scrollable body */}
        <div className="px-5 sm:px-8 pb-6 overflow-y-auto">
          {/* Value props */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl border bg-muted/40 p-3">
            <ValueProp
              icon={<ShieldCheck className="h-4 w-4" />}
              title="Official-style mocks"
              subtitle="Timed + band hints"
            />
            <ValueProp
              icon={<BarChart3 className="h-4 w-4" />}
              title="Analytics"
              subtitle="Band trends & skills"
            />
            <ValueProp
              icon={<Clock className="h-4 w-4" />}
              title="Priority access"
              subtitle="New tasks weekly"
            />
          </div>

          {/* Plans */}
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-[1fr_1.15fr] gap-4">
            {/* Free */}
            <PlanCard
              title="Free"
              priceLabel={freePriceLabel}
              badge={<Badge variant="secondary">Start learning</Badge>}
              features={[
                { label: "Practice tasks (limited)", available: true },
                { label: "Vocabulary drills (basic)", available: true },
                { label: "AI tips & feedback (lite)", available: true },
                { label: "Full IELTS mock tests", available: false },
                { label: "Detailed band analytics", available: false },
                { label: "All premium practice sets", available: false },
              ]}
              cta={
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={() => onOpenChange(false)}
                >
                  Continue Free
                </Button>
              }
            />

            {/* Pro */}
            <PlanCard
              highlight
              title="Pro"
              priceLabel={proPriceLabel}
              badge={
                <Badge className="gap-1">
                  <Sparkles className="h-3 w-3" /> Recommended
                </Badge>
              }
              headerAddon={
                <div className="mt-2 text-xs text-muted-foreground">
                  Choose how you want to pay
                </div>
              }
              features={[
                { label: "Unlimited practice tasks", available: true },
                { label: "Vocabulary drills (full)", available: true },
                { label: "AI tips & feedback (full)", available: true },
                { label: "Full IELTS mock tests", available: true },
                { label: "Detailed band analytics", available: true },
                { label: "All premium practice sets", available: true },
              ]}
              cta={
                <div className="space-y-3">
                  <Button
                    className="w-full"
                    onClick={() => startSubscription(paymentCurrency)}
                  >
                    Subscribe
                  </Button>
                </div>
              }
              footNote={
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Globe2 className="h-3.5 w-3.5" />
                  <span>
                    {paymentCurrency === "BDT"
                      ? "Local gateways supported for BDT."
                      : "Use international cards for USD."}
                  </span>
                </div>
              }
            />
          </div>

          <Separator className="my-6" />

          {/* Footer helper */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <HelpCircle className="h-4 w-4" />
              <span>You can continue free anytime. Upgrade later from your dashboard.</span>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ---------- Pieces ---------- */

function ValueProp({ icon, title, subtitle }) {
  return (
    <div className="flex items-start gap-3 rounded-xl bg-background p-3 shadow-sm">
      <div className="mt-0.5">{icon}</div>
      <div>
        <div className="font-medium leading-tight">{title}</div>
        <div className="text-xs text-muted-foreground">{subtitle}</div>
      </div>
    </div>
  );
}

function PlanCard({
  title,
  priceLabel,
  features,
  badge,
  cta,
  highlight,
  headerAddon,
  footNote,
}) {
  return (
    <Card
      className={[
        "relative overflow-hidden",
        highlight ? "border-primary/70 shadow-[0_10px_30px_-10px_hsl(var(--primary)/0.35)]" : "",
      ].join(" ")}
    >
      {highlight && (
        <div className="pointer-events-none absolute inset-x-0 -top-16 h-32 bg-[radial-gradient(60%_100%_at_50%_-10%,hsl(var(--primary)/0.15),transparent_70%)]" />
      )}
      <CardHeader className="space-y-1">
        <div className="flex items-center justify-between">
          <div className="text-lg font-semibold">{title}</div>
          {badge}
        </div>
        <div className="text-3xl font-bold tracking-tight">{priceLabel}</div>
        {headerAddon}
      </CardHeader>
      <CardContent className="pb-6">
        <ul className="space-y-2">
          {features.map((f, i) => (
            <li key={i} className="flex items-start gap-2 text-sm">
              {f.available ? (
                <Check className="h-4 w-4 mt-0.5" />
              ) : (
                <X className="h-4 w-4 mt-0.5 opacity-60" />
              )}
              <span className={!f.available ? "opacity-70" : ""}>{f.label}</span>
            </li>
          ))}
        </ul>

        {footNote ? <div className="mt-4">{footNote}</div> : null}

        <div className="mt-5">{cta}</div>
      </CardContent>
    </Card>
  );
}

/** Top-of-modal pill-style USD/BDT switch */
function CurrencyPicker({
  value,
  onChange,
}) {
  return (
    <div>
      <Label className="text-xs text-muted-foreground">Payment currency</Label>
      <RadioGroup
        value={value}
        onValueChange={(v) => onChange(v)}
        className="mt-2 grid grid-cols-2 gap-2"
      >
        <CurrencyPill code="BDT" label="BDT (Local)" />
        <CurrencyPill code="USD" label="USD (International)" />
      </RadioGroup>
    </div>
  );
}

function CurrencyPill({ code, label }) {
  return (
    <div className="relative">
      <RadioGroupItem
        id={`currency-${code}`}
        value={code}
        className="peer sr-only"
      />
      <Label
        htmlFor={`currency-${code}`}
        className="
          block cursor-pointer rounded-xl border bg-background px-4 py-2.5 text-sm
          peer-data-[state=checked]:border-primary peer-data-[state=checked]:ring-2 peer-data-[state=checked]:ring-primary/30
          transition
        "
      >
        <div className="flex items-center justify-between">
          <span className="font-medium">{label}</span>
          <span className="text-xs opacity-70">{code}</span>
        </div>
      </Label>
    </div>
  );
}
