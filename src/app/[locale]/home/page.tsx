import { FooterCTA } from "./components/FooterCTA";
import { FooterHome } from "./components/FooterHome";
import { Hero } from "./components/Hero";
import { Philosophy } from "./components/Philosophy";
import { CarCard, type FeaturedCar } from "./components/CarCard";
import { TravelPlanner } from "./components/TravelPlanner";
import { HowItWorks } from "./components/HowItWorks";
import { useTranslations } from "next-intl";

type FeaturedCarConfig = {
  key: "m5" | "g63" | "rs6";
  name: string;
  image: string;
};

const featuredCars: FeaturedCarConfig[] = [
  {
    key: "m5",
    name: "BMW M5 Competition",
    image:
      "/cars/bmw-m5.jpg.webp",
  },
  {
    key: "g63",
    name: "Mercedes-AMG G63",
    image:
      "/cars/g63-amg.jpeg",
  },
  {
    key: "rs6",
    name: "Audi RS6 Avant",
    image:
      "/cars/rs6-avant.jpg.avif",
  },
];

export default function HomePage() {
  const t = useTranslations("CarGallery");

  return (
    <main className="overflow-x-hidden bg-[#0B0B0B] text-white">
      <Hero />
      <Philosophy />
      <TravelPlanner />

      <section className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <div className="max-w-2xl">
          <p className="text-sm font-medium uppercase tracking-[0.24em] text-[#FF7A00]">
            {t("badge")}
          </p>
          <h2 className="mt-3 text-3xl font-semibold leading-tight sm:text-5xl">
            {t("title")}
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {featuredCars.map((car, index) => {
            const localizedCar = {
              name: car.name,
              image: car.image,
              description: t(`cars.${car.key}.description`),
              price: t(`cars.${car.key}.price`),
            } satisfies FeaturedCar;

            return (
              <CarCard key={car.key} car={localizedCar} index={index} />
            );
          })}
        </div>
      </section>

      <HowItWorks />
      <FooterCTA />
      <FooterHome />
    </main>
  );
}
