import { Link } from "@/navigation";
import { useTranslations } from "next-intl";

export function FooterHome() {
  const t = useTranslations("Footer");

  return (
    <footer className="border-t border-[#2A2A2A] text-[#D4D4D4]" style={{ backgroundColor: "#181818" }}>
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-12 sm:px-6 lg:px-8 md:py-12">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold tracking-wider text-white">
              RENTARO<span className="text-[#FF7A00]">.</span>
            </span>
          </div>
          <p className="max-w-sm text-sm leading-6 text-[#A3A3A3]">
            {t("description")}
          </p>

          <a
            href="https://www.trustpilot.com"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex max-w-xs flex-col gap-1 rounded-lg border border-[#2A2A2A] bg-[#171717] p-3 transition hover:border-[#FF7A00]"
          >
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#FF7A00]">
                Trustpilot
              </span>
              <div className="flex text-[#FF7A00]">
                {"★".repeat(5)}
              </div>
            </div>
            <p className="text-xs text-[#A3A3A3]">
              {t("ratingSubtext")}
            </p>
          </a>
        </div>

        <div className="flex flex-col gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FF7A00]">
            {t("navTitle")}
          </p>
          <ul className="flex flex-col gap-2.5 text-sm">
            <li>
              <Link href="/" className="transition hover:text-white">
                {t("nav.home")}
              </Link>
            </li>
            <li>
              <Link href="/cars" className="transition hover:text-white">
                {t("nav.fleet")}
              </Link>
            </li>
            <li>
              <Link href="/about" className="transition hover:text-white">
                {t("nav.about")}
              </Link>
            </li>
            <li>
              <Link href="/terms-and-conditions" className="transition hover:text-white">
                {t("nav.terms")}
              </Link>
            </li>
          </ul>
        </div>

        <div className="flex flex-col gap-3 sm:col-span-2 lg:col-span-1">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FF7A00]">
            {t("contactsTitle")}
          </p>
          
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
            <a
              href="tel:+37400000000"
              className="rounded-lg border border-[#2A2A2A] bg-[#171717] p-3 transition hover:border-[#FF7A00]"
            >
              <p className="text-xs text-[#A3A3A3]">{t("phoneLabel")}</p>
              <p className="mt-0.5 text-sm font-semibold text-white sm:text-base">
                +374 00 000 000
              </p>
            </a>

            <a
              href="mailto:hello@rentaro.am"
              className="rounded-lg border border-[#2A2A2A] bg-[#171717] p-3 transition hover:border-[#FF7A00]"
            >
              <p className="text-xs text-[#A3A3A3]">{t("emailLabel")}</p>
              <p className="mt-0.5 break-all text-sm font-semibold text-white sm:text-base">
                hello@rentaro.am
              </p>
            </a>
          </div>
        </div>

      </div>

      <div className="border-t border-[#2A2A2A] bg-[#0B0B0B] py-6">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-[#A3A3A3] sm:flex-row sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} Rentaro. {t("copyright")}</p>
          <div>
            <Link href="/terms-and-conditions" className="transition hover:text-white">
              {t("nav.terms")}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
