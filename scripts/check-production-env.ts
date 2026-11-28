import "dotenv/config";

const requiredVariables = [
  "DATABASE_URL",
  "DIRECT_URL",
  "ADMIN_LOGIN",
  "ADMIN_PASSWORD",
  "JWT_SECRET",
  "AUTH_COOKIE_NAME",
  "RESEND_API_KEY",
  "BOOKING_NOTIFICATION_FROM",
  "BOOKING_NOTIFICATION_TO",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
] as const;

const placeholderValues = [
  "change-me",
  "replace-me",
  "re_replace-me",
  "generate-a-long-random-secret",
];

const errors: string[] = [];

for (const name of requiredVariables) {
  const value = process.env[name]?.trim();

  if (!value) {
    errors.push(`${name}: missing`);
    continue;
  }

  if (placeholderValues.some((placeholder) => value.includes(placeholder))) {
    errors.push(`${name}: still uses an example value`);
  }
}

for (const name of ["DATABASE_URL", "DIRECT_URL"] as const) {
  const value = process.env[name];

  if (!value) continue;

  try {
    const url = new URL(value);

    if (url.protocol !== "postgresql:" && url.protocol !== "postgres:") {
      errors.push(`${name}: must be a PostgreSQL URL`);
    }
  } catch {
    errors.push(`${name}: invalid URL`);
  }
}

if ((process.env.JWT_SECRET?.length ?? 0) < 32) {
  errors.push("JWT_SECRET: must contain at least 32 characters");
}

if ((process.env.ADMIN_PASSWORD?.length ?? 0) < 12) {
  errors.push("ADMIN_PASSWORD: must contain at least 12 characters");
}

if (
  process.env.BOOKING_NOTIFICATION_TO &&
  !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(process.env.BOOKING_NOTIFICATION_TO)
) {
  errors.push("BOOKING_NOTIFICATION_TO: invalid email address");
}

if (errors.length > 0) {
  console.error("Production environment is not ready:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Production environment variables are configured.");
