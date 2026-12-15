import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // @sparkr/shared ships raw TypeScript (main: index.ts, no build step), same as both
  // mobile apps consume it — Next needs to transpile it like first-party source.
  transpilePackages: ["@sparkr/shared"],
};

export default nextConfig;
