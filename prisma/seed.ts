// import { PrismaClient } from "@prisma/client";
// import { PrismaPg } from "@prisma/adapter-pg";

// // Инициализируем адаптер для PostgreSQL так же, как в вашем основном конфиге
// const adapter = new PrismaPg({
//   connectionString: process.env.DATABASE_URL,
// });

// const prisma = new PrismaClient({ adapter });

// const addons = [
//   {
//     slug: "minimal-insurance",
//     labelKey: "addons.minimalInsurance.label",
//     descKey: "addons.minimalInsurance.desc",
//     priceUSD: 0,
//     priceAMD: 0,
//     priceRUB: 0,
//     isAvailable: true,
//   },
//   {
//     slug: "basic-insurance",
//     labelKey: "addons.basicInsurance.label",
//     descKey: "addons.basicInsurance.desc",
//     priceUSD: 15,
//     priceAMD: 6000,
//     priceRUB: 1400,
//     isAvailable: true,
//   },
//   {
//     slug: "full-insurance",
//     labelKey: "addons.fullInsurance.label",
//     descKey: "addons.fullInsurance.desc",
//     priceUSD: 20,
//     priceAMD: 8000,
//     priceRUB: 1800,
//     isAvailable: true,
//   },
//   {
//     slug: "child-seat-infant",
//     labelKey: "addons.childSeatInfant.label",
//     descKey: "addons.childSeatInfant.desc",
//     priceUSD: 5,
//     priceAMD: 2000,
//     priceRUB: 450,
//     isAvailable: true,
//   },
//   {
//     slug: "child-seat",
//     labelKey: "addons.childSeat.label",
//     descKey: "addons.childSeat.desc",
//     priceUSD: 5,
//     priceAMD: 2000,
//     priceRUB: 450,
//     isAvailable: true,
//   },
//   {
//     slug: "booster-seat",
//     labelKey: "addons.boosterSeat.label",
//     descKey: "addons.boosterSeat.desc",
//     priceUSD: 5,
//     priceAMD: 2000,
//     priceRUB: 450,
//     isAvailable: true,
//   },
//   {
//     slug: "additional-driver",
//     labelKey: "addons.additionalDriver.label",
//     descKey: "addons.additionalDriver.desc",
//     priceUSD: 4,
//     priceAMD: 1600,
//     priceRUB: 370,
//     isAvailable: true,
//   },
//   {
//     slug: "gyumri-delivery",
//     labelKey: "addons.gyumriDelivery.label",
//     descKey: "addons.gyumriDelivery.desc",
//     priceUSD: 85,
//     priceAMD: 34000,
//     priceRUB: 7900,
//     isAvailable: true,
//   },
// ];

// const durationRateDiscounts = [
//   { minDays: 1, discountPercent: 0 },
//   { minDays: 3, discountPercent: 5 },
//   { minDays: 5, discountPercent: 10 },
//   { minDays: 10, discountPercent: 15 },
//   { minDays: 30, discountPercent: 25 },
// ];

// function buildDurationRates(car: {
//   priceAMD: number;
//   priceUSD: number;
//   priceRUB: number;
// }) {
//   return durationRateDiscounts.map(({ minDays, discountPercent }) => {
//     const multiplier = 1 - discountPercent / 100;

//     return {
//       minDays,
//       priceAMD: Math.round(car.priceAMD * multiplier),
//       priceUSD: Math.round(car.priceUSD * multiplier),
//       priceRUB: Math.round(car.priceRUB * multiplier),
//     };
//   });
// }

// async function main() {
//   console.log("Очистка предыдущих доп. услуг...");
//   await prisma.addon.deleteMany();
//   await prisma.durationRate.deleteMany();

//   const cars = await prisma.car.findMany({
//     select: {
//       id: true,
//       brand: true,
//       model: true,
//       priceAMD: true,
//       priceUSD: true,
//       priceRUB: true,
//     },
//   });

//   if (cars.length === 0) {
//     console.log("Машины не найдены, доп. услуги не созданы.");
//     return;
//   }

//   console.log("Создание доп. услуг для каждой машины...");
//   for (const car of cars) {
//     for (const addon of addons) {
//       await prisma.addon.create({
//         data: {
//           ...addon,
//           carId: car.id,
//         },
//       });
//     }

//     for (const durationRate of buildDurationRates(car)) {
//       await prisma.durationRate.create({
//         data: {
//           ...durationRate,
//           carId: car.id,
//         },
//       });
//     }
//   }

//   console.log(`Успешно добавлено ${addons.length * cars.length} доп. услуг!`);
//   console.log(`Успешно добавлено ${durationRateDiscounts.length * cars.length} тарифов по длительности!`);
// }

// main()
//   .catch((e) => {
//     console.error("Ошибка при выполнении сида:", e);
//     process.exit(1);
//   })
//   .finally(async () => {
//     await prisma.$disconnect();
//   });
