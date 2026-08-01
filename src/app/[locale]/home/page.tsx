import { FooterCTA } from "./components/FooterCTA";
import { Hero } from "./components/Hero";
import { Philosophy } from "./components/Philosophy";
import { CarCard } from "./components/CarCard";
import { TravelPlanner } from "./components/TravelPlanner";
import { HowItWorks } from "./components/HowItWorks";
import { useTranslations } from "next-intl";

type FeaturedCar = {
  key: "mercedes" | "bmw" | "porsche";
  name: string;
  image: string;
};

const featuredCars: FeaturedCar[] = [
  {
    key: "mercedes",
    name: "Mercedes-Benz S 500",
    image:
      "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1200&q=85",
  },
  {
    key: "bmw",
    name: "BMW X7",
    image:
      "https://images.unsplash.com/photo-1556189250-72ba954cfc2b?auto=format&fit=crop&w=1200&q=85",
  },
  {
    key: "porsche",
    name: "Porsche Panamera",
    image:
      "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=85",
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
            // Собираем локализованный объект для CarCard
            const localizedCar = {
              name: car.name,
              image: car.image,
              description: t(`cars.${car.key}.description`),
              price: t(`cars.${car.key}.price`),
            };

            return (
              <CarCard key={car.key} car={localizedCar} index={index} />
            );
          })}
        </div>
      </section>
      
      <HowItWorks />   
      <FooterCTA />
    </main>
  );
}