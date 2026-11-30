import { chromium } from "@playwright/test";
import path from "path";
import fs from "fs";
import { execSync } from "child_process";

const OUT = "/opt/cursor/artifacts";
fs.mkdirSync(OUT, { recursive: true });
const videoDir = "/tmp/pet-rock-demo-video";
fs.rmSync(videoDir, { recursive: true, force: true });
fs.mkdirSync(videoDir, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  recordVideo: { dir: videoDir, size: { width: 390, height: 844 } },
});
const page = await context.newPage();
const base = "http://127.0.0.1:4317";

async function show(n) {
  await page.goto(`${base}/p/pet-rock?fresh&siblings=${n}&dev`, { waitUntil: "networkidle" });
  await page.locator("[data-stage]").waitFor({ state: "visible" });
  if (n > 0) await page.locator("[data-sib-tap]").first().waitFor({ state: "visible" });
  await page.waitForTimeout(1400);
}

await show(1);
await show(2);
await show(3);
await page.goto(`${base}/p/pet-rock?dev`, { waitUntil: "networkidle" });
await page.locator("[data-sib-tap]").first().waitFor({ state: "visible" });
await page.waitForTimeout(1600);

await context.close();
await browser.close();

const videos = fs.readdirSync(videoDir).filter((f) => f.endsWith(".webm"));
if (!videos.length) throw new Error("no video");
const src = path.join(videoDir, videos[0]);
const dest = path.join(OUT, "demo.mp4");
execSync(`ffmpeg -y -i "${src}" -c:v libx264 -pix_fmt yuv420p "${dest}"`, { stdio: "inherit" });
console.log("wrote", dest);
