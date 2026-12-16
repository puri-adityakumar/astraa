"use client"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cryptocurrencies, type CryptoId } from "@/lib/crypto-data";
import { cn } from "@/lib/utils";

interface CryptoSelectProps {
  id: string;
  value: CryptoId;
  onValueChange: (value: CryptoId) => void;
  compact: boolean;
}

export function CryptoSelect({ id, value, onValueChange, compact }: CryptoSelectProps) {
  return (
    <Select value={value} onValueChange={(crypto) => onValueChange(crypto as CryptoId)}>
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
        {cryptocurrencies.map((crypto) => (
          <SelectItem key={crypto.id} value={crypto.id}>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <img
                src={`https://assets.coincap.io/assets/icons/${crypto.symbol.toLowerCase()}@2x.png`}
                width={20}
                height={20}
                alt=""
                className="currency-icon shrink-0 rounded-full object-cover"
                loading="lazy"
                onError={(e) => {
                  const fallback = "https://cdn-icons-png.flaticon.com/512/1213/1213032.png";
                  if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
                }}
              />
              <span className="font-medium">{crypto.symbol}</span>
              <span className="currency-name truncate text-xs text-muted-foreground">
                {crypto.name}
              </span>
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
