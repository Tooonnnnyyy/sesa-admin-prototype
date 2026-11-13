import type { NextConfig } from "next";

const config: NextConfig = {
    output: "export",
    transpilePackages: ["@repo/ui"],
    devIndicators: false,
};

export default config;
