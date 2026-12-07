// Generates an index.html that links to every file published by the Netlify deploy.
// Usage: node Scripts/generate-netlify-index.mjs [rootDir] [outputFile]

import { readdirSync, writeFileSync, statSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";

const rootDir = resolve(process.argv[2] ?? ".");
const outputFile = resolve(process.argv[3] ?? join(rootDir, "index.html"));

// Netlify does not deploy dotfiles/dot-directories or node_modules, so they are not listed.
const isExcluded = (name) => name.startsWith(".") || name === "node_modules";

function collectFiles(dir) {
  const files = [];
  const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    if (isExcluded(entry.name)) continue;
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectFiles(fullPath));
    } else if (entry.isFile() && fullPath !== outputFile) {
      files.push(fullPath);
    }
  }
  return files;
}

const escapeHTML = (value) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const formatSize = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const files = collectFiles(rootDir).map((fullPath) => {
  const relativePath = relative(rootDir, fullPath).split(sep).join("/");
  return {
    relativePath,
    href: "/" + relativePath.split("/").map(encodeURIComponent).join("/"),
    size: statSync(fullPath).size,
  };
});

const rows = files
  .map(
    (file) =>
      `      <li><a href="${escapeHTML(file.href)}">${escapeHTML(file.relativePath)}</a> <span>${formatSize(file.size)}</span></li>`
  )
  .join("\n");

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>VirtualBuddy — Repository Files</title>
    <style>
      body { font: 14px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; max-width: 960px; margin: 2rem auto; padding: 0 1rem; color: #1d1d1f; }
      h1 { font-size: 1.5rem; }
      ul { list-style: none; padding: 0; }
      li { padding: 2px 0; border-bottom: 1px solid #eee; display: flex; justify-content: space-between; gap: 1rem; }
      a { color: #0066cc; text-decoration: none; word-break: break-all; }
      a:hover { text-decoration: underline; }
      span { color: #86868b; white-space: nowrap; }
      @media (prefers-color-scheme: dark) {
        body { background: #1d1d1f; color: #f5f5f7; }
        li { border-color: #333; }
        a { color: #2997ff; }
      }
    </style>
  </head>
  <body>
    <h1>VirtualBuddy — Repository Files</h1>
    <p>${files.length} files</p>
    <ul>
${rows}
    </ul>
  </body>
</html>
`;

writeFileSync(outputFile, html);
console.log(`Wrote ${outputFile} listing ${files.length} files.`);
