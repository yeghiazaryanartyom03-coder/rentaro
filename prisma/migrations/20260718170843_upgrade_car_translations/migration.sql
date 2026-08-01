-- 1. Создаем новые типы перечислений (Enums) в PostgreSQL
CREATE TYPE "FuelType" AS ENUM ('PETROL', 'DIESEL', 'ELECTRIC', 'HYBRID');
CREATE TYPE "BodyType" AS ENUM ('SEDAN', 'SUV', 'HATCHBACK', 'COUPE', 'MINIVAN');
CREATE TYPE "GearboxType" AS ENUM ('AUTOMATIC', 'MANUAL');

-- 2. Безопасно меняем типы колонок "color" и "description" на JSONB
-- Старая строка (например, "Черный") автоматически обернется в объект {"ru": "Черный", "en": ""}
ALTER TABLE "Car" ALTER COLUMN "color" TYPE JSONB USING jsonb_build_object('ru', "color", 'en', '');
ALTER TABLE "Car" ALTER COLUMN "description" TYPE JSONB USING jsonb_build_object('ru', "description", 'en', '');

-- 3. Конвертируем существующие текстовые значения КПП в системный Enum
ALTER TABLE "Car" ALTER COLUMN "gearbox" TYPE "GearboxType" USING (
  CASE 
    WHEN "gearbox" IN ('Автомат', 'automatic', 'Automatic', 'AUTOMATIC') THEN 'AUTOMATIC'::"GearboxType"
    ELSE 'MANUAL'::"GearboxType"
  END
);

-- 4. Конвертируем существующие типы кузова в Enum
ALTER TABLE "Car" ALTER COLUMN "body" TYPE "BodyType" USING (
  CASE 
    WHEN "body" IN ('Седан', 'sedan', 'Sedan') THEN 'SEDAN'::"BodyType"
    WHEN "body" IN ('Внедорожник', 'Джип', 'suv', 'SUV') THEN 'SUV'::"BodyType"
    WHEN "body" IN ('Хэтчбек', 'hatchback', 'Hatchback') THEN 'HATCHBACK'::"BodyType"
    WHEN "body" IN ('Купе', 'coupe', 'Coupe') THEN 'COUPE'::"BodyType"
    ELSE 'SEDAN'::"BodyType" -- Безопасный фоллбек
  END
);

-- 5. Конвертируем топливо в Enum (с поддержкой NULL значений)
ALTER TABLE "Car" ALTER COLUMN "fuel" TYPE "FuelType" USING (
  CASE 
    WHEN "fuel" IN ('Бензин', 'petrol', 'Petrol') THEN 'PETROL'::"FuelType"
    WHEN "fuel" IN ('Дизель', 'diesel', 'Diesel') THEN 'DIESEL'::"FuelType"
    WHEN "fuel" IN ('Электро', 'electric', 'Electric') THEN 'ELECTRIC'::"FuelType"
    WHEN "fuel" IN ('Гибрид', 'hybrid', 'Hybrid') THEN 'HYBRID'::"FuelType"
    ELSE NULL
  END
);