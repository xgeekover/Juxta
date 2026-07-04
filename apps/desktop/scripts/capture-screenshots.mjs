// README용 스크린샷 캡처. test 모드 빌드(window.juxtaStore 노출) 필요.
// 사용: electron-vite build --mode test  후  node apps/desktop/scripts/capture-screenshots.mjs
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { _electron as electron } from "@playwright/test";

const here = dirname(fileURLToPath(import.meta.url));
const appMain = join(here, "../out/main/index.js");
const outDir = join(here, "../../../docs/img");
mkdirSync(outDir, { recursive: true });

const app = await electron.launch({ args: [appMain] });
const page = await app.firstWindow();
await page.waitForSelector("#root");
await page.waitForTimeout(1400); // Monaco 렌더 대기

async function seedAndRun({ left, right, options = {} }) {
  await page.evaluate(
    ({ left, right, options }) => {
      const s = window.juxtaStore.getState();
      s.setText("left", left);
      s.setText("right", right);
      for (const [k, v] of Object.entries(options)) s.setOption(k, v);
      s.run();
    },
    { left, right, options },
  );
  await page.waitForTimeout(800);
}

// 1) JSON ↔ XML (크로스포맷 diff · 하이라이트)
await seedAndRun({
  left: `{
  "user": {
    "id": 1001,
    "name": "김민준",
    "email": "minjun@example.com",
    "active": true,
    "roles": ["admin", "editor"],
    "profile": { "age": 30, "city": "Seoul" }
  }
}`,
  right: `<user>
  <id>1001</id>
  <name>김민서</name>
  <email>minjun@example.com</email>
  <active>true</active>
  <roles>admin</roles>
  <roles>manager</roles>
  <profile>
    <age>31</age>
    <country>KR</country>
  </profile>
</user>`,
  options: { looseType: true },
});
await page
  .getByText("user.profile.age")
  .first()
  .click()
  .catch(() => {});
await page.waitForTimeout(500);
await page.screenshot({ path: join(outDir, "01-compare.png") });

// 2) CSV ↔ CSV
await seedAndRun({
  left: `sku,name,qty,price
A1,연필,100,500
A2,지우개,50,800
A3,볼펜,200,1000`,
  right: `sku,name,qty,price
A1,연필,120,500
A2,지우개,50,900
A3,형광펜,200,1200`,
});
await page.screenshot({ path: join(outDir, "02-csv.png") });

// 3) 포맷 변환 (JSON → XML, 무손실 확인)
await page.evaluate(() => {
  const s = window.juxtaStore.getState();
  s.setText("left", '{"order":{"@id":"A100","customer":"kim","items":{"item":["사과","바나나"]}}}');
  s.setText("right", "");
  s.setOption("looseType", true);
  s.convertTo("left", "xml");
});
await page.waitForTimeout(900);
await page.screenshot({ path: join(outDir, "03-convert.png") });

await app.close();
console.log("saved:", outDir);
