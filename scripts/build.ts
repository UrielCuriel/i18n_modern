/**
 * Builds the package: JavaScript with Bun's bundler, declarations with tsc.
 * (bunfig.toml has no effect on `bun build`, so the options live here.)
 */
import { rmSync } from "node:fs";
import { $ } from "bun";
import pkg from "../package.json";

rmSync("dist", { recursive: true, force: true });

const shared = {
  outdir: "dist",
  root: "src",
  format: "esm",
  minify: true,
  define: { BUILD_VERSION: JSON.stringify(pkg.version) },
} as const;

const builds = [
  // browsers, webviews and any bundler
  {
    ...shared,
    target: "browser",
    entrypoints: ["src/index.ts", "src/runtime.ts"],
  },
  // framework bindings: the framework itself is never bundled
  {
    ...shared,
    target: "browser",
    external: ["react", "vue"],
    entrypoints: ["src/react.ts", "src/vue.ts", "src/store.ts"],
  },
  // file system helpers, macros and the CLI
  {
    ...shared,
    target: "node",
    entrypoints: ["src/fs.ts", "src/macro.ts", "src/cli.ts"],
  },
] as const;

for (const options of builds) {
  const result = await Bun.build(options);
  if (!result.success) {
    for (const log of result.logs) console.error(log);
    process.exit(1);
  }
  for (const output of result.outputs) {
    console.log(
      `${output.path.replace(process.cwd() + "/", "")}  ${(
        output.size / 1024
      ).toFixed(2)} KB`
    );
  }
}

await $`tsc --declaration --emitDeclarationOnly --outDir dist`;
