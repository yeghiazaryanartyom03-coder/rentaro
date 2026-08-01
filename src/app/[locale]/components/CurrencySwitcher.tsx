// src/app/[locale]/components/CurrencySwitcher.tsx
'use client';

import { useCurrency, CurrencyType } from '@/app/[locale]/context/CurrencyContext';

export default function CurrencySwitcher() {
  const { currency, setCurrency } = useCurrency();

  const list: { value: CurrencyType; label: string }[] = [
    { value: 'AMD', label: 'AMD (֏)' },
    { value: 'RUB', label: 'RUB (₽)' },
    { value: 'USD', label: 'USD ($)' },
  ];

  return (
    <div className="flex items-center gap-1 bg-[#171717] border border-[#2A2A2A] p-1 rounded-lg">
      {list.map((item) => {
        // 1. Проверяем активность через обычную переменную
        const isCurrentActive = currency === item.value;
        
        // 2. Базовые стили кнопки (одинаковые для всех)
        const baseStyles = "px-3 py-1.5 text-xs font-semibold rounded-md transition-all duration-200 ";
        
        // 3. Берем фирменные цвета Rentaro (как на кнопках фильтров кузова)
        const activeStyles = "bg-[#FF7A00] text-black shadow-md";
        const inactiveStyles = "text-[#A3A3A3] hover:text-white hover:bg-[#2A2A2A]";
        
        // 4. Собираем финальную строку через обычный плюс без всяких ${}
        const finalClass = isCurrentActive 
          ? baseStyles + activeStyles 
          : baseStyles + inactiveStyles;

        return (
          <button
            key={item.value}
            onClick={() => setCurrency(item.value)}
            className={finalClass} // Никакой логики внутри, просто готовая строка
            type="button"
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}