"use client"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { currencies, type CurrencyCode } from "@/lib/currency-data";
import { cn } from "@/lib/utils";

interface CurrencySelectProps {
  id: string;
  value: CurrencyCode;
  onValueChange: (value: CurrencyCode) => void;
  compact: boolean;
}

export function CurrencySelect({ id, value, onValueChange, compact }: CurrencySelectProps) {
  return (
    <Select value={value} onValueChange={(code) => onValueChange(code as CurrencyCode)}>
      <SelectTrigger
        id={id}
        className={cn(
          "h-11 gap-1 px-2 sm:px-3 [&>svg]:shrink-0",
          "[&_.currency-name]:hidden max-[359px]:[&_.currency-icon]:hidden",
          compact
            ? "border-term-surface2 bg-term-surface text-term-fg"
            : "sm:[&_.currency-name]:inline",
        )}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="max-h-[min(300px,var(--radix-select-content-available-height))]">
        {currencies.map((currency) => (
          <SelectItem key={currency.code} value={currency.code}>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <img
                src={`https://flagcdn.com/w40/${currency.countryCode}.png`}
                srcSet={`https://flagcdn.com/w80/${currency.countryCode}.png 2x`}
                width={20}
                height={15}
                alt=""
                className="currency-icon shrink-0 rounded-sm object-cover shadow-sm"
                loading="lazy"
              />
              <span className="font-medium">{currency.code}</span>
              <span className="currency-name truncate text-xs text-muted-foreground">
                {currency.name}
              </span>
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
