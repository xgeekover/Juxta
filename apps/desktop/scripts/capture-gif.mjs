// README용 데모 GIF 생성. test 모드 빌드(window.juxtaStore) 필요.
// Playwright로 프레임 캡처 → 2x 다운스케일 → gifenc로 애니메이션 GIF 인코딩.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { _electron as electron } from "@playwright/test";
import gifenc from "gifenc";
import { PNG } from "pngjs";

const { GIFEncoder, applyPalette, quantize } = gifenc;

const here = dirname(fileURLToPath(import.meta.url));
const appMain = join(here, "../out/main/index.js");
const outDir = join(here, "../../../docs/img");
mkdirSync(outDir, { recursive: true });

function down2({ width, height, data }) {
  const nw = width >> 1;
  const nh = height >> 1;
  const out = new Uint8Array(nw * nh * 4);
  for (let y = 0; y < nh; y++) {
    for (let x = 0; x < nw; x++) {
      const sy = y * 2;
      const sx = x * 2;
      const o = (y * nw + x) * 4;
      for (let c = 0; c < 4; c++) {
        const a = data[(sy * width + sx) * 4 + c];
        const b = data[(sy * width + sx + 1) * 4 + c];
        const cc = data[((sy + 1) * width + sx) * 4 + c];
        const d = data[((sy + 1) * width + sx + 1) * 4 + c];
        out[o + c] = (a + b + cc + d) >> 2;
      }
    }
  }
  return { width: nw, height: nh, data: out };
}

const LEFT = `{
  "user": {
    "id": 1001,
    "name": "김민준",
    "active": true,
    "roles": ["admin", "editor"],
    "profile": { "age": 30, "city": "Seoul" }
  }
}`;
const RIGHT = `<user>
  <id>1001</id>
  <name>김민서</name>
  <active>true</active>
  <roles>admin</roles>
  <roles>manager</roles>
  <profile>
    <age>31</age>
    <country>KR</country>
  </profile>
</user>`;

const app = await electron.launch({ args: [appMain] });
const page = await app.firstWindow();
await page.waitForSelector("#root");
await page.waitForTimeout(1400);

const frames = [];
async function snap() {
  const png = PNG.sync.read(await page.screenshot());
  frames.push(down2(png));
}
const setFilter = (f) => page.evaluate((f) => window.juxtaStore.getState().setFilter(f), f);

// 1) 입력
await page.evaluate(
  ({ left, right }) => {
    const s = window.juxtaStore.getState();
    s.setText("left", left);
    s.setText("right", right);
    s.setOption("looseType", true);
  },
  { left: LEFT, right: RIGHT },
);
await page.waitForTimeout(700);
await snap();

// 2) 비교 → 전체 diff
await page.evaluate(() => window.juxtaStore.getState().run());
await page.waitForTimeout(900);
await snap();

// 3~5) 필터 전환
for (const f of ["changed", "added", "removed"]) {
  await setFilter(f);
  await page.waitForTimeout(650);
  await snap();
}

// 6) 전체 + 항목 클릭(원문 하이라이트)
await setFilter("all");
await page.waitForTimeout(300);
await page
  .getByText("user.profile.age")
  .first()
  .click()
  .catch(() => {});
await page.waitForTimeout(650);
await snap();

await app.close();

// 인코딩
const enc = GIFEncoder();
frames.forEach((f, i) => {
  const palette = quantize(f.data, 256);
  const index = applyPalette(f.data, palette);
  enc.writeFrame(index, f.width, f.height, {
    palette,
    delay: i === frames.length - 1 ? 1800 : 800,
  });
});
enc.finish();
const out = join(outDir, "demo.gif");
writeFileSync(out, enc.bytes());
console.log(`gif: ${frames.length} frames, ${frames[0].width}x${frames[0].height} -> ${out}`);
