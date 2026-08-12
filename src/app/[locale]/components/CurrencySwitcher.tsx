// src/app/[locale]/components/CurrencySwitcher.tsx
'use client';

import { useCurrency, CurrencyType } from '@/app/[locale]/context/CurrencyContext';

export default function CurrencySwitcher() {
  const { currency, setCurrency } = useCurrency();

  const list: { value: CurrencyType; label: string; symbol: string }[] = [
    { value: 'AMD', label: 'AMD (֏)', symbol: '֏' },
    { value: 'RUB', label: 'RUB (₽)', symbol: '₽' },
    { value: 'USD', label: 'USD ($)', symbol: '$' },
  ];

  return (
    <div className="flex h-10 shrink-0 items-center gap-1 rounded-lg border border-[#2A2A2A] bg-[#171717] p-1">
      {list.map((item) => {
        const isCurrentActive = currency === item.value;

        const baseStyles = "flex h-8 min-w-9 items-center justify-center rounded-md px-2 text-xs font-semibold transition ";
        const activeStyles = "bg-[#FF7A00] text-black shadow-md";
        const inactiveStyles = "text-[#A3A3A3] hover:text-white hover:bg-[#2A2A2A]";

        const finalClass = isCurrentActive 
          ? baseStyles + activeStyles 
          : baseStyles + inactiveStyles;

        return (
          <button
            key={item.value}
            onClick={() => setCurrency(item.value)}
            className={finalClass} // Никакой логики внутри, просто готовая строка
            type="button"
            aria-label={item.label}
          >
            <span className="sm:hidden">{item.symbol}</span>
            <span className="hidden sm:inline">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}
