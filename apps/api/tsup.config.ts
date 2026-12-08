import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/server.mts"],
  format: ["esm"],
  target: "node22",
  platform: "node",
  outDir: "dist",
  clean: true,
  splitting: false,
  noExternal: [/.*/],
  external: ["pg-native"],
  outExtension() {
    return { js: ".mjs" };
  },
  banner: {
    js: 'import { createRequire as __createRequire } from "node:module"; const require = __createRequire(import.meta.url);',
  },
});
