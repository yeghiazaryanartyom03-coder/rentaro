import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const cloudinaryCloudName = process.env.CLOUDINARY_CLOUD_NAME;

const nextConfig: NextConfig = {
  allowedDevOrigins: ["172.20.10.2"],

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      ...(cloudinaryCloudName
        ? [
            {
              protocol: "https" as const,
              hostname: "res.cloudinary.com",
              pathname: `/${cloudinaryCloudName}/image/upload/**`,
            },
          ]
        : []),
    ],
  },

  devIndicators: {
    position: "bottom-right",
  },
};

const withNextIntl = createNextIntlPlugin();

export default withNextIntl(nextConfig);
