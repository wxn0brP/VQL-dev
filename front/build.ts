import esbuild from "esbuild";
import stylePlugin from "esbuild-style-plugin";
import { copyFileSync } from "fs";

esbuild.build({
    entryPoints: [
        "src/index.ts",
        "src/server/index.ts",
    ],
    outdir: "dist",
    format: "esm",
    target: "es2022",
    bundle: true,
    sourcemap: true,
    external: [
        "@wxn0brp/vql"
    ],
    splitting: false,
    minify: true,
    plugins: [
        stylePlugin({
            renderOptions: {
                sassOptions: {
                    silenceDeprecations: ["legacy-js-api"],
                    style: "compressed"
                }
            }
        })
    ],
    loader: {
        ".ttf": "file",
        ".ts": "ts"
    }
}).catch(() => process.exit(1)).then(() => {
    copyFileSync("./node_modules/@wxn0brp/vql-client/dist/vql.d.ts", "./dist/vql.d.ts");
    copyFileSync("./node_modules/@wxn0brp/flanker-editor/dist/ts.worker.js", "./dist/ts.worker.js");
});
