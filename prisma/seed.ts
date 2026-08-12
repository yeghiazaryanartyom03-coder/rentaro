import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

// Инициализируем адаптер для PostgreSQL так же, как в вашем основном конфиге
const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});

const prisma = new PrismaClient({ adapter });

const addons = [
  {
    slug: "minimal-insurance",
    labelKey: "addons.minimalInsurance.label",
    descKey: "addons.minimalInsurance.desc",
    priceUSD: 0,
    priceAMD: 0,
    priceRUB: 0,
    isAvailable: true,
  },
  {
    slug: "basic-insurance",
    labelKey: "addons.basicInsurance.label",
    descKey: "addons.basicInsurance.desc",
    priceUSD: 15,
    priceAMD: 6000,
    priceRUB: 1400,
    isAvailable: true,
  },
  {
    slug: "full-insurance",
    labelKey: "addons.fullInsurance.label",
    descKey: "addons.fullInsurance.desc",
    priceUSD: 20,
    priceAMD: 8000,
    priceRUB: 1800,
    isAvailable: true,
  },
  {
    slug: "child-seat-infant",
    labelKey: "addons.childSeatInfant.label",
    descKey: "addons.childSeatInfant.desc",
    priceUSD: 5,
    priceAMD: 2000,
    priceRUB: 450,
    isAvailable: true,
  },
  {
    slug: "child-seat",
    labelKey: "addons.childSeat.label",
    descKey: "addons.childSeat.desc",
    priceUSD: 5,
    priceAMD: 2000,
    priceRUB: 450,
    isAvailable: true,
  },
  {
    slug: "booster-seat",
    labelKey: "addons.boosterSeat.label",
    descKey: "addons.boosterSeat.desc",
    priceUSD: 5,
    priceAMD: 2000,
    priceRUB: 450,
    isAvailable: true,
  },
  {
    slug: "additional-driver",
    labelKey: "addons.additionalDriver.label",
    descKey: "addons.additionalDriver.desc",
    priceUSD: 4,
    priceAMD: 1600,
    priceRUB: 370,
    isAvailable: true,
  },
];

async function main() {
  console.log("Очистка предыдущих доп. услуг...");
  await prisma.addon.deleteMany();

  const cars = await prisma.car.findMany({
    select: { id: true, brand: true, model: true },
  });

  if (cars.length === 0) {
    console.log("Машины не найдены, доп. услуги не созданы.");
    return;
  }

  console.log("Создание доп. услуг для каждой машины...");
  for (const car of cars) {
    for (const addon of addons) {
      await prisma.addon.create({
        data: {
          ...addon,
          carId: car.id,
        },
      });
    }
  }

  console.log(`Успешно добавлено ${addons.length * cars.length} доп. услуг!`);
}

main()
  .catch((e) => {
    console.error("Ошибка при выполнении сида:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
