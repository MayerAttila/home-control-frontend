import { chromium } from "playwright-core";
import { readFile, writeFile } from "node:fs/promises";
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
});
try {
  const page = await browser.newPage();
  const svg = await readFile("public/icon.svg", "utf8");
  for (const size of [180, 192, 512]) {
    const data = await page.evaluate(
      async ({ svg, size }) => {
        const image = new Image();
        image.src =
          "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = size;
        canvas.getContext("2d").drawImage(image, 0, 0, size, size);
        return canvas.toDataURL().split(",")[1];
      },
      { svg, size },
    );
    await writeFile(
      "public/icon-" + size + ".png",
      Buffer.from(data, "base64"),
    );
  }
} finally {
  await browser.close();
}
