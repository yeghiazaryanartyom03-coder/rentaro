import "dotenv/config";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { BodyType, FuelType, GearboxType, PrismaClient } from "@prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set");
}

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  const cars = [
    {
      brand: "Porsche",
      model: "911 Carrera S",
      year: 2023,
      priceAMD: 95000,
      priceUSD: 245,
      priceRUB: 22000,
      quantity: 2,
      seats: 4,
      engine: "3.0L Twin-Turbo",
      horsePower: 450,
      fuel: FuelType.PETROL,
      body: BodyType.COUPE,
      gearbox: GearboxType.AUTOMATIC,
      color: { ru: "Серый мел", en: "Crayon Gray" },
      description: {
        ru: "Легендарный немецкий спорткар с идеальной управляемостью.",
        en: "Legendary German sports car with perfect handling.",
      },
      images: {
        create: [
          {
            url: "https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&w=800&q=80",
          },
        ],
      },
      seasonalRate: {
        create: [
          {
            name: "Летний пик",
            startDate: new Date("2026-06-01T00:00:00.000Z"),
            endDate: new Date("2026-08-31T23:59:59.999Z"),
            priceAMD: 115000,
            priceUSD: 300,
            priceRUB: 26000,
            priority: 1,
          },
          {
            name: "Новогодний ажиотаж",
            startDate: new Date("2026-12-25T00:00:00.000Z"),
            endDate: new Date("2027-01-10T23:59:59.999Z"),
            priceAMD: 140000,
            priceUSD: 360,
            priceRUB: 32000,
            priority: 10,
          },
        ],
      },
    },
    {
      brand: "BMW",
      model: "M5 Competition",
      year: 2022,
      priceAMD: 75000,
      priceUSD: 195,
      priceRUB: 17500,
      quantity: 3,
      seats: 5,
      engine: "4.4L V8 Twin-Turbo",
      horsePower: 625,
      fuel: FuelType.PETROL,
      body: BodyType.SEDAN,
      gearbox: GearboxType.AUTOMATIC,
      color: { ru: "Черный матовый", en: "Frozen Black" },
      description: {
        ru: "Бескомпромиссный бизнес-седан с динамикой суперкара.",
        en: "Uncompromising business sedan with supercar dynamics.",
      },
      images: {
        create: [
          {
            url: "https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=800&q=80",
          },
        ],
      },
      seasonalRate: {
        create: [
          {
            name: "Летний драйв",
            startDate: new Date("2026-06-01T00:00:00.000Z"),
            endDate: new Date("2026-08-31T23:59:59.999Z"),
            priceAMD: 90000,
            priceUSD: 235,
            priceRUB: 21000,
            priority: 1,
          },
        ],
      },
    },
    {
      brand: "Mercedes-Benz",
      model: "G63 AMG",
      year: 2023,
      priceAMD: 120000,
      priceUSD: 310,
      priceRUB: 28000,
      quantity: 1,
      seats: 5,
      engine: "4.0L V8 BiTurbo",
      horsePower: 585,
      fuel: FuelType.PETROL,
      body: BodyType.SUV,
      gearbox: GearboxType.AUTOMATIC,
      color: { ru: "Черный обсидиан", en: "Obsidian Black" },
      description: {
        ru: "Внедорожная легенда, сочетающая брутальность и абсолютный комфорт.",
        en: "Off-road legend combining brutality and absolute comfort.",
      },
      images: {
        create: [
          {
            url: "https://images.unsplash.com/photo-1520050206274-a1ae446cb3cc?auto=format&fit=crop&w=800&q=80",
          },
        ],
      },
      seasonalRate: {
        create: [
          {
            name: "Свадебный и летний сезон",
            startDate: new Date("2026-05-15T00:00:00.000Z"),
            endDate: new Date("2026-09-30T23:59:59.999Z"),
            priceAMD: 150000,
            priceUSD: 390,
            priceRUB: 35000,
            priority: 2,
          },
        ],
      },
    },
    {
      brand: "Tesla",
      model: "Model Y Long Range",
      year: 2023,
      priceAMD: 45000,
      priceUSD: 115,
      priceRUB: 10500,
      quantity: 4,
      seats: 5,
      engine: "Dual Motor Electric",
      horsePower: 384,
      fuel: FuelType.ELECTRIC,
      body: BodyType.SUV,
      gearbox: GearboxType.AUTOMATIC,
      color: { ru: "Белый жемчуг", en: "Pearl White" },
      description: {
        ru: "Просторный электрокроссовер с автопилотом и мгновенным ускорением.",
        en: "Spacious electric crossover with autopilot and instant acceleration.",
      },
      images: {
        create: [
          {
            url: "https://images.unsplash.com/photo-1619767886558-efdc259cde1a?auto=format&fit=crop&w=800&q=80",
          },
        ],
      },
    },
    {
      brand: "Audi",
      model: "RS6 Avant",
      year: 2022,
      priceAMD: 85000,
      priceUSD: 220,
      priceRUB: 19800,
      quantity: 2,
      seats: 5,
      engine: "4.0L Twin-Turbo V8",
      horsePower: 600,
      fuel: FuelType.PETROL,
      body: BodyType.SEDAN,
      gearbox: GearboxType.AUTOMATIC,
      color: { ru: "Серый нард", en: "Nardo Gray" },
      description: {
        ru: "Практичный семейный универсал, который не уступает на треке спорткарам.",
        en: "Practical family wagon that competes with sports cars on the track.",
      },
      images: {
        create: [
          {
            url: "https://images.unsplash.com/photo-1606016159991-dfe4f2746ad5?auto=format&fit=crop&w=800&q=80",
          },
        ],
      },
    },
    {
      brand: "Ford",
      model: "Mustang Mach-E GT",
      year: 2023,
      priceAMD: 50000,
      priceUSD: 130,
      priceRUB: 11600,
      quantity: 2,
      seats: 5,
      engine: "Electric Extended Range",
      horsePower: 480,
      fuel: FuelType.ELECTRIC,
      body: BodyType.SUV,
      gearbox: GearboxType.AUTOMATIC,
      color: { ru: "Ярко-синий", en: "Grabber Blue" },
      description: {
        ru: "Дерзкий электрический кроссовер со спортивным характером Mustang.",
        en: "Bold electric crossover with a Mustang sports character.",
      },
      images: {
        create: [
          {
            url: "https://images.unsplash.com/photo-1612462551364-70335f6068b0?auto=format&fit=crop&w=800&q=80",
          },
        ],
      },
    },
    {
      brand: "Mazda",
      model: "MX-5 Miata",
      year: 2022,
      priceAMD: 30000,
      priceUSD: 78,
      priceRUB: 7000,
      quantity: 1,
      seats: 2,
      engine: "2.0L SkyActiv-G",
      horsePower: 184,
      fuel: FuelType.PETROL,
      body: BodyType.COUPE,
      gearbox: GearboxType.MANUAL,
      color: { ru: "Красный кристалл", en: "Soul Red Crystal" },
      description: {
        ru: "Легкий и культовый родстер для идеальных поездок с открытым верхом.",
        en: "Lightweight and iconic roadster for perfect open-top drives.",
      },
      images: {
        create: [
          {
            url: "https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=800&q=80",
          },
        ],
      },
      seasonalRate: {
        create: [
          {
            name: "Кабрио-сезон",
            startDate: new Date("2026-05-01T00:00:00.000Z"),
            endDate: new Date("2026-09-30T23:59:59.999Z"),
            priceAMD: 40000,
            priceUSD: 105,
            priceRUB: 9300,
            priority: 5,
          },
        ],
      },
    },
  ];

  await prisma.$transaction(async (tx) => {
    console.log("🧹 Очистка базы данных...");
    await tx.booking.deleteMany();
    await tx.seasonalRate.deleteMany();
    await tx.image.deleteMany();
    await tx.car.deleteMany();

    console.log("🚀 Заселение автопарка Rentaro...");

    for (const carData of cars) {
      const car = await tx.car.create({
        data: carData,
        include: {
          seasonalRate: true,
          images: true,
        },
      });

      console.log(
        `✅ ${car.brand} ${car.model} | Сезонных тарифов: ${car.seasonalRate.length}`
      );
    }
  });

  console.log("✨ База данных успешно заполнена!");
}

main()
  .catch((e) => {
    console.error("❌ Ошибка при выполнении сида:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });




// import "dotenv/config";
// import { PrismaPg } from "@prisma/adapter-pg";
// import { PrismaClient, Prisma } from "@prisma/client";

// const connectionString = process.env.DATABASE_URL;

// if (!connectionString) {
//   throw new Error("DATABASE_URL is not set");
// }

// const prisma = new PrismaClient({
//   adapter: new PrismaPg({ connectionString }),
// });

// type AddonCreateInput = Prisma.AddonCreateInput;

// async function main() {
//   const addons: AddonCreateInput[] = [
//     {
//       slug: "full_insurance",
//       labelKey: "addons.fullInsurance",
//       descKey: "addons.fullInsuranceDesc",
//       pricePerDay: 6000,
//       isAvailable: true,
//     },
//     {
//       slug: "additional_driver",
//       labelKey: "addons.additionalDriver",
//       descKey: "addons.additionalDriverDesc",
//       pricePerDay: 2000,
//       isAvailable: true,
//     },
//     {
//       slug: "child_seat",
//       labelKey: "addons.childSeat",
//       descKey: "addons.childSeatDesc",
//       pricePerDay: 1500,
//       isAvailable: true,
//     },
//   ];

//   console.log("Синхронизация дополнительных услуг...");

//   for (const addonData of addons) {
//     await prisma.addon.upsert({
//       where: { slug: addonData.slug },
//       update: {
//         pricePerDay: addonData.pricePerDay,
//         labelKey: addonData.labelKey,
//         descKey: addonData.descKey,
//         isAvailable: addonData.isAvailable,
//       },
//       create: addonData,
//     });
//   }

//   console.log("Доп. услуги успешно добавлены/обновлены!");
// }

// main()
//   .catch((error: unknown) => {
//     console.error("Ошибка при сидировании:", error);
//     process.exit(1);
//   })
//   .finally(async () => {
//     await prisma.$disconnect();
//   });