"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { useTranslations } from "next-intl";

const easeOut = [0.22, 1, 0.36, 1] as const;

// Оставляем только технические данные регионов, тексты переносим в JSON
type RegionId = "yerevan" | "sevan" | "tatev" | "dilijan" | "gyumri";

type Region = {
  id: RegionId;
  car: string;
  image: string;
  position: {
    x: number;
    y: number;
  };
};

const regions: Region[] = [
  {
    id: "yerevan",
    car: "Mercedes-Benz S 500",
    image:
      "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1200&q=85",
    position: { x: 45, y: 63 },
  },
  {
    id: "sevan",
    car: "BMW X7",
    image:
      "https://images.unsplash.com/photo-1556189250-72ba954cfc2b?auto=format&fit=crop&w=1200&q=85",
    position: { x: 63, y: 38 },
  },
  {
    id: "tatev",
    car: "Toyota Land Cruiser 300",
    image:
      "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1200&q=85",
    position: { x: 55, y: 83 },
  },
  {
    id: "dilijan",
    car: "Range Rover Sport",
    image:
      "https://images.unsplash.com/photo-1661956600684-97d3a4320e45?auto=format&fit=crop&w=1200&q=85",
    position: { x: 50, y: 28 },
  },
  {
    id: "gyumri",
    car: "Audi RS7 Sportback",
    image: "/cars/audi.jpeg",
    position: { x: 35, y: 40 },
  },
];

export function TravelPlanner() {
  const t = useTranslations("TravelPlanner");
  const [activeRegion, setActiveRegion] = useState<Region>(regions[0]);

  return (
    <section className="mx-auto w-full max-w-7xl overflow-x-hidden px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.65, ease: easeOut }}
        className="max-w-2xl"
      >
        <p className="text-sm font-medium uppercase tracking-[0.24em] text-[#FF7A00]">
          {t("badge")}
        </p>
        <h2 className="mt-3 text-3xl font-semibold leading-tight sm:text-5xl">
          {t("title")}
        </h2>
        <p className="mt-4 text-base leading-7 text-[#BDBDBD]">
          {t("description")}
        </p>
      </motion.div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:items-center">
        <motion.div
          initial={{ opacity: 0, x: -28 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.75, ease: easeOut }}
          className="relative min-h-[360px] overflow-hidden rounded-lg bg-[#121212] p-4 sm:p-6"
        >
          <svg
            viewBox="0 0 620 520"
            role="img"
            aria-label="Схематичная карта маршрутов Армении"
            className="h-full min-h-[330px] w-full"
          >
            <defs>
              <linearGradient id="routeGradient" x1="0" x2="1" y1="0" y2="1">
                <stop offset="0%" stopColor="#FF7A00" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#FFD6A3" stopOpacity="0.35" />
              </linearGradient>
            </defs>

            <motion.path
              d="M303 54 C382 72 449 130 480 205 C517 295 485 392 415 454 C348 510 246 500 179 447 C102 386 82 284 117 193 C150 105 215 50 303 54Z"
              fill="#181818"
              stroke="#2F2F2F"
              strokeWidth="2"
              initial={{ pathLength: 0, opacity: 0.35 }}
              whileInView={{ pathLength: 1, opacity: 1 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ duration: 1.2, ease: easeOut }}
            />
            <path
              d="M279 324 C316 274 337 223 389 196 M279 324 C320 365 338 407 343 432 M279 324 C264 246 283 188 310 144 M279 324 C252 290 228 248 217 208"
              fill="none"
              stroke="url(#routeGradient)"
              strokeDasharray="8 12"
              strokeLinecap="round"
              strokeWidth="4"
            />

            {regions.map((region) => {
              const isActive = activeRegion.id === region.id;
              const cx = (region.position.x / 100) * 620;
              const cy = (region.position.y / 100) * 520;
              const regionName = t(`regions.${region.id}.name`);

              return (
                <g key={region.id}>
                  <title>{regionName}</title>
                  <motion.circle
                    cx={cx}
                    cy={cy}
                    r={isActive ? 28 : 20}
                    fill={isActive ? "rgba(255,122,0,0.22)" : "rgba(255,255,255,0.08)"}
                    initial={false}
                    animate={{ scale: isActive ? 1.08 : 1 }}
                    transition={{ duration: 0.3, ease: easeOut }}
                  />
                  <motion.circle
                    tabIndex={0}
                    role="button"
                    aria-label={regionName}
                    cx={cx}
                    cy={cy}
                    r="11"
                    fill={isActive ? "#FF7A00" : "#F5F5F5"}
                    stroke="#0B0B0B"
                    strokeWidth="4"
                    className="cursor-pointer outline-none"
                    onMouseEnter={() => setActiveRegion(region)}
                    onFocus={() => setActiveRegion(region)}
                    onClick={() => setActiveRegion(region)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setActiveRegion(region);
                      }
                    }}
                    aria-pressed={isActive}
                    whileHover={{ scale: 1.28 }}
                    transition={{ duration: 0.22, ease: easeOut }}
                  />
                  <text
                    x={cx + 18}
                    y={cy + 5}
                    fill={isActive ? "#FFFFFF" : "#A3A3A3"}
                    fontSize="18"
                    fontWeight={isActive ? 700 : 500}
                    className="pointer-events-none select-none"
                  >
                    {regionName}
                  </text>
                </g>
              );
            })}
          </svg>
        </motion.div>

        <motion.aside
          initial={{ opacity: 0, x: 28 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.75, ease: easeOut }}
          className="overflow-hidden rounded-lg bg-[#171717]"
        >
          <div className="relative aspect-[16/10] overflow-hidden bg-[#101010]">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeRegion.image}
                initial={{ opacity: 0, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.45, ease: easeOut }}
                className="absolute inset-0 bg-cover bg-center"
                style={{ backgroundImage: `url(${activeRegion.image})` }}
              />
            </AnimatePresence>
            <div className="absolute inset-0 bg-gradient-to-t from-black/72 via-black/10 to-transparent" />
          </div>

          <div className="p-5 sm:p-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeRegion.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.38, ease: easeOut }}
              >
                <p className="text-sm font-medium uppercase tracking-[0.2em] text-[#FF7A00]">
                  {t(`regions.${activeRegion.id}.label`)}
                </p>
                <h3 className="mt-3 text-3xl font-semibold text-white">
                  {t(`regions.${activeRegion.id}.name`)}
                </h3>
                <p className="mt-4 text-base leading-7 text-[#C7C7C7]">
                  {t(`regions.${activeRegion.id}.recommendation`)}
                </p>
                <div className="mt-6 inline-flex rounded-lg bg-[#FF7A00] px-4 py-3 text-sm font-semibold text-black">
                  {activeRegion.car}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.aside>
      </div>
    </section>
  );
}
