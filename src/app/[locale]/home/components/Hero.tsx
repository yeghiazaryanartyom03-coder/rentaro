"use client";

import { motion } from "framer-motion";
import { Link } from "@/navigation";
import { useTranslations } from "next-intl";

const easeOut = [0.22, 1, 0.36, 1] as const;

export function Hero() {
  const t = useTranslations("Hero");

  return (
    <section className="relative flex min-h-[calc(100svh-8rem)] items-center overflow-hidden px-4 py-10 sm:min-h-screen sm:items-end sm:px-6 sm:pb-14 sm:pt-28 lg:px-8">
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage:
            "linear-gradient(180deg, rgba(11,11,11,0.34), rgba(11,11,11,0.78)), url('/mountains.jpeg')",
        }}
      />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,122,0,0.22),transparent_34%)]" />

      <motion.div
        initial={{ opacity: 0, y: 34 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, ease: easeOut }}
        className="relative z-10 mx-auto w-full max-w-7xl"
      >
        <p className="text-sm font-medium uppercase tracking-[0.28em] text-[#FF9A3D]">
          {t("badge")}
        </p>
        <h1 className="mt-4 max-w-4xl text-4xl font-semibold leading-[1.08] sm:mt-5 sm:text-6xl lg:text-7xl">
          {t("title")}
        </h1>
        <p className="mt-5 max-w-xl text-base leading-7 text-white/82 sm:mt-6 sm:text-xl sm:leading-8">
          {t("subtitle")}
        </p>
        <motion.div
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.98 }}
          transition={{ duration: 0.24, ease: easeOut }}
          className="mt-8 inline-flex"
        >
          <Link
            href="/cars"
            className="inline-flex min-h-12 items-center justify-center rounded-lg bg-[#FF7A00] px-6 py-3 text-sm font-semibold text-black shadow-[0_18px_55px_rgba(255,122,0,0.28)] transition-colors hover:bg-[#ff9026] sm:py-4"
          >
            {t("cta")}
          </Link>
        </motion.div>
      </motion.div>
    </section>
  );
}
