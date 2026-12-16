import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import JavaScriptObfuscator from "javascript-obfuscator";
import { minify as minifyHtml } from "html-minifier-terser";
import { minify as minifyTerser } from "terser";
import CleanCSS from "clean-css";

const root = process.cwd();
const output = process.env.VORTEX_BUILD_DIR || path.join(os.tmpdir(), "vortex-protected-build");
const buildVersion = (process.env.VORTEX_BUILD_VERSION || String(Date.now())).slice(0, 12);
const excluded = new Set([".git", ".github", "node_modules", "scripts"]);
const walk = (dir) => {
  const found = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (excluded.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...walk(full));
    else if (entry.isFile()) found.push(full);
  }
  return found;
};

fs.rmSync(output, { recursive: true, force: true });
fs.cpSync(root, output, {
  recursive: true,
  filter: (source) => {
    const rel = path.relative(root, source).split(path.sep);
    return !rel.some((part) => excluded.has(part)) &&
      !rel.some((part) => part === "node_modules") &&
      !/^package(-lock)?\.json$/.test(path.basename(source));
  }
});

const outputFiles = walk(output);
const jsFiles = outputFiles.filter((file) => file.endsWith(".js"));
const cssFiles = outputFiles.filter((file) => file.endsWith(".css"));
const htmlFiles = outputFiles.filter((file) => file.endsWith(".html"));

const obfuscatorOptions = {
  compact: true,
  identifierNamesGenerator: "hexadecimal",
  renameGlobals: false,
  renameProperties: false,
  selfDefending: false,
  debugProtection: false,
  disableConsoleOutput: false,
  controlFlowFlattening: false,
  deadCodeInjection: false,
  numbersToExpressions: false,
  simplify: true,
  splitStrings: true,
  splitStringsChunkLength: 8,
  stringArray: true,
  stringArrayEncoding: ["base64"],
  stringArrayCallsTransform: true,
  stringArrayCallsTransformThreshold: 0.55,
  stringArrayIndexShift: true,
  stringArrayRotate: true,
  stringArrayShuffle: true,
  stringArrayWrappersCount: 2,
  stringArrayWrappersChainedCalls: true,
  stringArrayWrappersParametersMaxCount: 3,
  stringArrayWrappersType: "function",
  stringArrayThreshold: 0.65,
  transformObjectKeys: false,
  unicodeEscapeSequence: false,
  sourceMap: false,
  target: "browser-no-eval",
  log: false
};

const isModule = (source) => /^\s*(?:import\s|export\s)/m.test(source);
const validateJs = (source, filePath, moduleMode = false) => {
  const ext = moduleMode ? ".mjs" : ".js";
  const temp = path.join(os.tmpdir(), "vortex-check-" + process.pid + ext);
  fs.writeFileSync(temp, source, "utf8");
  try {
    execFileSync(process.execPath, ["--check", temp], { stdio: "pipe" });
  } catch (error) {
    const detail = error.stderr?.toString() || error.stdout?.toString() || error.message;
    throw new Error("JavaScript syntax check failed for " + filePath + ":\n" + detail);
  } finally {
    fs.rmSync(temp, { force: true });
  }
};

let obfuscated = 0;
let compactedJs = 0;
for (const file of jsFiles) {
  const source = fs.readFileSync(file, "utf8");
  const relative = path.relative(output, file);
  const moduleMode = isModule(source);
  validateJs(source, relative, moduleMode);

  let result;
  if (moduleMode || relative === "service-worker.js" || relative.endsWith("/service-worker.js") || relative === "api-config.js") {
    const minified = await minifyTerser(source, {
      module: moduleMode,
      compress: { passes: 1 },
      mangle: true,
      format: { comments: false, ascii_only: false }
    });
    if (!minified.code) throw new Error("Terser produced empty output for " + relative);
    result = minified.code;
    if (relative.endsWith("service-worker.js")) {
      result = result
        .replace(/vortex-static-v[\\w-]+/g, "vortex-static-v" + buildVersion)
        .replace(/vortex-runtime-v[\\w-]+/g, "vortex-runtime-v" + buildVersion);
    }
    compactedJs++;
  } else {
    result = JavaScriptObfuscator.obfuscate(source, obfuscatorOptions).getObfuscatedCode();
    obfuscated++;
  }
  validateJs(result, relative + " (built)", moduleMode);
  fs.writeFileSync(file, result, "utf8");
}

for (const file of cssFiles) {
  const source = fs.readFileSync(file, "utf8");
  const result = new CleanCSS({ level: 1 }).minify(source);
  if (result.errors?.length) throw new Error("CSS minification failed for " + path.relative(output, file) + ": " + result.errors.join("; "));
  fs.writeFileSync(file, result.styles, "utf8");
}

let inlineObfuscated = 0;
for (const file of htmlFiles) {
  let html = fs.readFileSync(file, "utf8");
  const relative = path.relative(output, file);
  const scriptTagPattern = new RegExp("(<script\\b([^>]*)>)([\\s\\S]*?)(<\\/script\\s*>)", "gi");
  html = html.replace(scriptTagPattern, (whole, open, attrs, body, close) => {
    if (!body.trim() || new RegExp("\\bsrc\\s*=", "i").test(attrs)) return whole;
    const type = (attrs.match(new RegExp("type\\s*=\\s*([\\x22\\x27])([^\\x22\\x27]+)\\1", "i"))?.[2] || "").toLowerCase();
    if (type === "module") return whole;
    const built = JavaScriptObfuscator.obfuscate(body, obfuscatorOptions).getObfuscatedCode();
    validateJs(built, relative + " (inline script)");
    inlineObfuscated++;
    return open + built + close;
  });

  const result = await minifyHtml(html, {
    collapseWhitespace: true,
    conservativeCollapse: true,
    removeComments: true,
    removeEmptyAttributes: true,
    removeRedundantAttributes: true,
    removeOptionalTags: false,
    keepClosingSlash: true,
    caseSensitive: true,
    minifyCSS: true,
    minifyJS: false,
    decodeEntities: false
  });
  fs.writeFileSync(file, result, "utf8");
}

console.log(JSON.stringify({
  output,
  obfuscatedJavaScriptFiles: obfuscated,
  minifiedJavaScriptFiles: compactedJs,
  obfuscatedInlineScripts: inlineObfuscated,
  minifiedCssFiles: cssFiles.length,
  minifiedHtmlFiles: htmlFiles.length
}, null, 2));
