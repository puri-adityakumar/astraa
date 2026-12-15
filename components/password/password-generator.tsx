"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  Clipboard, Eye, EyeOff, Hash, LockKeyhole, RotateCw, Shuffle, WholeWord,
} from "lucide-react";

import { copyToClipboard } from "@/lib/clipboard";
import {
  generateMemorablePassword,
  generatePassword,
  generatePin,
  MAX_MEMORABLE_WORDS,
} from "@/lib/password/password-utils";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/use-toast";
import { PasswordDisplay } from "./password-display";
import type { PasswordResult } from "@/lib/password/password-utils";

type Mode = "random" | "memorable" | "pin";
type Settings = {
  mode: Mode;
  random: number;
  memorable: number;
  pin: number;
  numbers: boolean;
  symbols: boolean;
  capitalize: boolean;
};
type Generation =
  | { status: "pending" }
  | { status: "failed"; message: string; needsReload: boolean }
  | { status: "ready"; password: string; request: number };

const DEFAULT_SETTINGS: Settings = {
  mode: "random",
  random: 20,
  memorable: 5,
  pin: 4,
  numbers: true,
  symbols: false,
  capitalize: true,
};

const MODES = {
  random: {
    name: "Random",
    icon: Shuffle,
    label: "Password length",
    unit: "characters",
    min: 6,
    max: 64,
    description: "Mix letters with optional numbers and symbols.",
  },
  memorable: {
    name: "Memorable",
    icon: WholeWord,
    label: "Word count",
    unit: "words",
    min: 3,
    max: MAX_MEMORABLE_WORDS,
    description: "Join random words with hyphens for a passphrase you can type.",
  },
  pin: {
    name: "PIN",
    icon: Hash,
    label: "PIN length",
    unit: "digits",
    min: 3,
    max: 12,
    description: "Use digits only where a PIN is required.",
  },
} as const;

const MODE_ORDER = ["random", "memorable", "pin"] as const;

function createPassword(settings: Settings): PasswordResult | Promise<PasswordResult> {
  switch (settings.mode) {
    case "random":
      return generatePassword(settings.random, {
        uppercase: true,
        lowercase: true,
        numbers: settings.numbers,
        symbols: settings.symbols,
      });
    case "memorable":
      return generateMemorablePassword(settings.memorable, settings.capitalize);
    case "pin":
      return generatePin(settings.pin);
  }
}

export function PasswordGeneratorClient({ variant = "page" }: { variant?: "page" | "panel" }) {
  const panel = variant === "panel";
  const id = useId();
  const { toast } = useToast();
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [generation, setGeneration] = useState<Generation>({ status: "pending" });
  const [revealed, setRevealed] = useState(false);
  const lifecycle = useRef({ request: 0 });

  const generate = useCallback(async (next: Settings) => {
    const request = ++lifecycle.current.request;
    setRevealed(false);
    setGeneration({ status: "pending" });

    let result: PasswordResult;
    try {
      result = await createPassword(next);
    } catch {
      result = { success: false, error: "Couldn't generate a password in this browser." };
    }

    if (request !== lifecycle.current.request) return;
    setGeneration(result.success
      ? { status: "ready", password: result.password, request }
      : {
        status: "failed",
        message: result.error,
        needsReload: result.reason === "wordlist-load-failed",
      });
  }, []);

  useEffect(() => {
    const active = lifecycle.current;
    const request = active.request;
    const frame = requestAnimationFrame(() => {
      if (request === active.request) void generate(DEFAULT_SETTINGS);
    });
    return () => {
      cancelAnimationFrame(frame);
      active.request++;
    };
  }, [generate]);

  function updateSettings(change: Partial<Settings>) {
    const next = { ...settings, ...change };
    setSettings(next);
    void generate(next);
  }

  async function copyPassword() {
    if (generation.status !== "ready" || generation.request !== lifecycle.current.request) return;

    const result = await copyToClipboard(generation.password);
    if (generation.request !== lifecycle.current.request) return;
    if (result.success) {
      toast({ title: "Copied!", description: "Password copied to clipboard." });
    } else {
      toast({ title: "Copy failed", description: result.error, variant: "destructive" });
    }
  }

  const { mode } = settings;
  const { name, label, unit, min, max, description } = MODES[mode];
  const count = settings[mode];
  const ready = generation.status === "ready";
  const pending = generation.status === "pending";
  const failed = generation.status === "failed";
  const needsReload = failed && generation.needsReload;
  const status = ready
    ? `${name} output ready · ${count} ${unit}`
    : pending
      ? mode === "memorable" ? "Preparing passphrase…" : "Generating…"
      : generation.message;
  const toggles = mode === "random"
    ? ([["numbers", "Numbers"], ["symbols", "Symbols"]] as const)
    : mode === "memorable" ? ([["capitalize", "Capitalize"]] as const) : [];

  const controlClass = panel
    ? "min-h-touch border-term-surface2 bg-term-surface text-term-fg hover:bg-term-surface2"
    : "min-h-touch";

  const controls = (
    <section
      aria-labelledby={`${id}-settings`}
      className={cn(
        "min-w-0",
        panel ? "space-y-3" : "space-y-4 rounded-xl border bg-card p-4 sm:p-6",
      )}
    >
      <h2
        id={`${id}-settings`}
        className={cn(
          "font-semibold",
          panel ? "text-xs uppercase tracking-wider text-term-muted" : "text-base",
        )}
      >
        {panel ? "Settings" : "Choose a password type"}
      </h2>
      <div
        role="group"
        aria-label="Password type"
        className={cn(
          "grid grid-cols-3 gap-1 rounded-lg p-1",
          panel ? "border border-term-surface2 bg-term-bg" : "bg-muted",
        )}
      >
        {MODE_ORDER.map((key) => {
          const { icon: Icon, name } = MODES[key];
          return (
            <button
              key={key}
              type="button"
              aria-pressed={mode === key}
              onClick={() => updateSettings({ mode: key })}
              className={cn(
                "flex min-h-touch min-w-0 items-center justify-center gap-2 rounded-md px-1",
                "text-xs font-medium focus-visible:outline focus-visible:outline-2",
                "focus-visible:outline-offset-2 sm:text-sm",
                panel ? "focus-visible:outline-term-accent" : "focus-visible:outline-ring",
                panel
                  ? mode === key
                    ? "bg-term-surface2 text-term-accent"
                    : "text-term-muted hover:bg-term-surface"
                  : mode === key
                    ? "bg-primary text-primary-foreground"
                    : "text-foreground hover:bg-background",
              )}
            >
              {!panel && <Icon aria-hidden="true" className="hidden size-4 shrink-0 sm:block" />}
              {name}
            </button>
          );
        })}
      </div>
      {!panel && <p className="text-sm text-muted-foreground">{description}</p>}

      <div>
        <div className="flex items-center justify-between gap-3">
          <span id={`${id}-length`} className="text-sm font-medium">{label}</span>
          <span className={cn(
            "font-mono text-xs tabular-nums",
            panel ? "text-term-accent" : "text-muted-foreground",
          )}>
            {count} {unit}
          </span>
        </div>
        <Slider
          value={[count]}
          min={min}
          max={max}
          onValueChange={([value]) => {
            if (value !== undefined) updateSettings({ [mode]: value });
          }}
          thumbProps={{
            "aria-labelledby": `${id}-length`,
            "aria-valuetext": `${count} ${unit}`,
          }}
          className={cn(
            "min-h-touch",
            panel && "[&>span:first-child]:bg-term-surface2",
            panel && "[&>span:first-child>span]:bg-term-accent",
            panel && "[&_[role=slider]]:border-term-accent [&_[role=slider]]:bg-term-bg",
            panel && "[&_[role=slider]]:focus-visible:ring-term-accent",
          )}
        />
      </div>

      {toggles.length > 0 && (
        <div className="flex flex-wrap gap-x-5 gap-y-1">
          {toggles.map(([key, text]) => (
            <Label
              key={key}
              htmlFor={`${id}-${key}`}
              className="flex min-h-touch cursor-pointer items-center gap-2 text-sm font-normal"
            >
              <Switch
                id={`${id}-${key}`}
                checked={settings[key]}
                onCheckedChange={(checked) => updateSettings({ [key]: checked })}
                className={cn(
                  panel && "data-[state=checked]:bg-term-accent",
                  panel && "data-[state=unchecked]:bg-term-surface2 focus-visible:ring-term-accent",
                  panel && "[&>span]:bg-term-bg",
                )}
              />
              {text}
            </Label>
          ))}
        </div>
      )}
    </section>
  );

  const output = (
    <section
      aria-labelledby={`${id}-output`}
      className={cn(
        "min-w-0 space-y-3 rounded-xl border",
        panel ? "border-term-surface2 bg-term-surface p-3 sm:p-4" : "bg-card p-4 sm:p-6",
      )}
    >
      <h2
        id={`${id}-output`}
        className={cn(
          "font-semibold",
          panel ? "text-xs uppercase tracking-wider text-term-muted" : "text-base",
        )}
      >
        {panel ? "Current output" : "Your result"}
      </h2>
      <PasswordDisplay
        password={ready ? generation.password : ""}
        revealed={revealed}
        panel={panel}
      />
      <p
        role="status"
        className={cn(
          "min-h-5 text-xs",
          failed
            ? panel ? "text-term-red" : "text-destructive"
            : panel ? "text-term-muted" : "text-muted-foreground",
        )}
      >
        {status}
        {needsReload && (
          <>
            {" Reload, then choose Memorable again."}
            {panel && " Reloading clears this Terminal session."}
          </>
        )}
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Button
          type="button"
          variant="outline"
          className={cn(controlClass, panel && "text-xs")}
          disabled={!ready}
          onClick={() => setRevealed((shown) => !shown)}
        >
          {revealed ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
          {revealed ? "Hide" : "Reveal"}
        </Button>
        <Button
          type="button"
          variant={panel ? "outline" : "default"}
          className={cn(
            "min-h-touch",
            panel && "border-term-accent bg-term-surface text-xs text-term-accent",
            panel && "hover:bg-term-surface2 hover:text-term-accent",
          )}
          disabled={!ready}
          onClick={() => void copyPassword()}
        >
          <Clipboard aria-hidden="true" />
          Copy<span className="sr-only"> password</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          className={cn(
            controlClass, "col-span-2 sm:col-span-1",
            panel && "text-xs", "aria-disabled:opacity-50",
          )}
          aria-disabled={pending}
          onClick={() => {
            if (needsReload) window.location.reload();
            else if (!pending) void generate(settings);
          }}
        >
          <RotateCw aria-hidden="true" />
          {needsReload ? "Reload to retry" : failed ? "Try again" : "Regenerate"}
        </Button>
      </div>
    </section>
  );

  if (panel) {
    return (
      <div className="w-full space-y-4 font-mono text-sm text-term-fg">
        <p className="text-xs leading-5 text-term-muted">
          Quick random: <code className="text-term-accent">/password 24</code>
          {" · "}Help: <code className="text-term-accent">/help password</code>
        </p>
        {output}
        {controls}
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-2xl space-y-4 px-4 pt-24 pb-6 sm:px-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Password Generator</h1>
        <p className="text-sm text-muted-foreground sm:text-base">
          Make a random password, a memorable passphrase, or a PIN.
        </p>
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <LockKeyhole aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
          All generation happens locally in your browser.
        </p>
      </header>
      {controls}
      {output}
    </div>
  );
}
