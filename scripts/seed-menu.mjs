// Adds the bundled dishes to the menu through the admin API.
// Usage: node scripts/seed-menu.mjs <backend-url>
import { readFile } from "node:fs/promises";
import { createInterface } from "node:readline";

const api = process.argv[2]?.replace(/\/$/, "");
if (!api) {
    console.error("Usage: node scripts/seed-menu.mjs <backend-url>");
    process.exit(1);
}

function ask(question, hidden = false) {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    return new Promise((resolve) => {
        rl.question(question, (answer) => {
            rl.close();
            if (hidden) process.stdout.write("\n");
            resolve(answer.trim());
        });
        if (hidden) rl._writeToOutput = () => {};
    });
}

async function call(path, options) {
    const response = await fetch(api + path, options);
    return response.json();
}

const email = await ask("Admin email: ");
const password = await ask("Admin password (not shown): ", true);
const login = await call("/api/user/admin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
});
if (!login.success) {
    console.error(login.message);
    process.exit(1);
}

const assets = new URL("../frontend/src/assets/", import.meta.url);
const source = await readFile(new URL("assets.js", assets), "utf8");
const dishes = [...source.matchAll(
    /name:\s*"([^"]+)",\s*image:\s*(food_\d+),\s*price:\s*(\d+),\s*description:\s*"([^"]+)",\s*category:\s*"([^"]+)"/g,
)];
const existing = new Set((await call("/api/food/list")).data.map((food) => food.name));

for (const [, name, image, price, description, category] of dishes) {
    if (existing.has(name)) {
        console.log(`skip   ${name} (already on the menu)`);
        continue;
    }
    const form = new FormData();
    form.append("name", name);
    form.append("description", description);
    form.append("category", category);
    form.append("price", String(Number(price) * 10)); // sample prices are small; make them rupee prices
    form.append("image", new Blob([await readFile(new URL(`${image}.png`, assets))], { type: "image/png" }), `${image}.png`);

    const result = await call("/api/food/add", { method: "POST", headers: { token: login.token }, body: form });
    console.log(`${result.success ? "added " : "FAILED"} ${name}${result.success ? "" : `: ${result.message}`}`);
}

console.log("Done.");
process.exit(0);
