import { defineConfig } from "astro/config";
export default defineConfig({
  output: "static",
  base: "/newexp/",
  outDir: "./.compiled",
  compressHTML: true,
  devToolbar: { enabled: false },
});
