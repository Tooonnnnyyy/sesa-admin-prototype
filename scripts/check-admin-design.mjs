import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";

const manifest = JSON.parse(
    await readFile(
        new URL("../docs/admin-prototype/design-manifest.json", import.meta.url),
        "utf8",
    ),
);
const tokens = JSON.parse(
    await readFile(new URL("../docs/admin-prototype/tokens.json", import.meta.url), "utf8"),
);
const css = await readFile(
    new URL("../packages/ui/src/styles/admin-tokens.css", import.meta.url),
    "utf8",
);
assert.equal(manifest.visibility, "private");
assert.equal(manifest.figma.fileKey, "kasjCG1BmPLoU2RkCcTFMB");
assert.equal(new Set(manifest.screens.map(s => s.id)).size, manifest.screens.length);
assert.deepEqual(Object.keys(tokens.themes.dark).sort(), Object.keys(tokens.themes.light).sort());
for (const theme of ["dark", "light"]) {
    for (const name of ["canvas", "surface", "text", "muted", "brand", "border", "danger"]) {
        const value = tokens.themes[theme][`color/${name}`];
        assert.ok(
            value && ["r", "g", "b"].every(channel => value[channel] >= 0 && value[channel] <= 1),
            `${theme}: ${name}`,
        );
    }
}
assert.match(css, /\[data-theme="light"\]/);
assert.match(css, /\[data-theme="dark"\]/);
for (const path of [
    "README.md",
    "IMPLEMENTATION.md",
    "REVIEW.md",
    "VERIFICATION.md",
    "CHANGELOG.md",
]) {
    await access(new URL(`../docs/admin-prototype/${path}`, import.meta.url));
}
console.log(
    `PASS: private design manifest, ${manifest.screens.length} unique frames, theme parity, token ranges, CSS selectors and handoff files.`,
);
