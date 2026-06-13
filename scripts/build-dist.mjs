#!/usr/bin/env node
import process from "node:process";
import { existsSync, mkdirSync, rmSync, copyFileSync } from "fs";
import { resolve } from "path";

/**
 * Build a clean distribution package for the OCR Extractor plugin.
 * 
 * Usage:
 *   node scripts/build-dist.mjs [options]
 * 
 * Options:
 *   --no-build         Skip the build step (use existing main.js)
 *   --target <path>    Copy the dist files to a target vault plugin directory
 *   --help             Show this help message
 * 
 * Examples:
 *   node scripts/build-dist.mjs
 *   node scripts/build-dist.mjs --no-build
 *   node scripts/build-dist.mjs --target /path/to/vault/.obsidian/plugins/ocr-extractor
 */

const args = process.argv.slice(2);
const shouldBuild = !args.includes("--no-build");
const targetIndex = args.indexOf("--target");
const targetPath = targetIndex !== -1 ? args[targetIndex + 1] : null;
const showHelp = args.includes("--help") || args.includes("-h");

if (showHelp) {
  console.log(`
Build a clean distribution package for OCR Extractor.

Usage:
  node scripts/build-dist.mjs [options]

Options:
  --no-build         Skip the build step (use existing main.js)
  --target <path>    Copy the dist files to a target vault plugin directory
  --help             Show this help message

Examples:
  node scripts/build-dist.mjs
  node scripts/build-dist.mjs --no-build
  node scripts/build-dist.mjs --target ~/Documents/Vaults/MyVault/.obsidian/plugins/ocr-extractor
`);
  process.exit(0);
}

const projectRoot = resolve(import.meta.dirname, "..");
const distDir = resolve(projectRoot, "dist");

const runtimeFiles = [
  { name: "main.js", required: true },
  { name: "manifest.json", required: true },
  { name: "styles.css", required: true },
];

// Step 1: Build if requested
if (shouldBuild) {
  console.log("Building plugin...");
  const { execSync } = await import("child_process");
  try {
    execSync("npm run build", {
      cwd: projectRoot,
      stdio: "inherit",
    });
    console.log("Build successful.");
  } catch (e) {
    console.error("Build failed. Aborting.");
    process.exit(1);
  }
}

// Step 2: Verify runtime files exist
for (const file of runtimeFiles) {
  const filePath = resolve(projectRoot, file.name);
  if (!existsSync(filePath)) {
    if (file.required) {
      console.error(`Error: Required file '${file.name}' not found.`);
      process.exit(1);
    } else {
      console.warn(`Warning: Optional file '${file.name}' not found.`);
    }
  }
}

// Step 3: Create clean dist directory
console.log("Creating dist package...");
if (existsSync(distDir)) {
  rmSync(distDir, { recursive: true });
}
mkdirSync(distDir, { recursive: true });

// Step 4: Copy runtime files
for (const file of runtimeFiles) {
  const srcPath = resolve(projectRoot, file.name);
  const destPath = resolve(distDir, file.name);
  if (existsSync(srcPath)) {
    copyFileSync(srcPath, destPath);
    console.log(`  ✓ ${file.name}`);
  }
}

// Step 5: Copy to target vault if requested
if (targetPath) {
  const targetPluginDir = resolve(targetPath);
  if (!existsSync(targetPluginDir)) {
    console.log(`Creating target directory: ${targetPluginDir}`);
    mkdirSync(targetPluginDir, { recursive: true });
  }

  console.log(`Copying to target vault: ${targetPluginDir}`);
  for (const file of runtimeFiles) {
    const srcPath = resolve(distDir, file.name);
    const destPath = resolve(targetPluginDir, file.name);
    if (existsSync(srcPath)) {
      copyFileSync(srcPath, destPath);
      console.log(`  ✓ ${file.name}`);
    }
  }
  console.log("\nDone! The plugin is ready to use in your target vault.");
  console.log("Remember to enable it in Settings → Community Plugins.");
}

console.log("\nDist package created at: dist/");
