import { join } from "node:path";
import {
  type ElectronApplication,
  _electron as electron,
  expect,
  type Page,
  test,
} from "@playwright/test";

/** test 모드 빌드에서 window에 노출되는 store seam의 최소 형태. */
interface TestStore {
  getState(): {
    setText(side: "left" | "right", text: string): void;
    setOption(key: string, value: unknown): void;
  };
}

let app: ElectronApplication;
let page: Page;

test.beforeAll(async () => {
  app = await electron.launch({ args: [join(__dirname, "../out/main/index.js")] });
  page = await app.firstWindow();
  await page.waitForSelector("#root");
});

test.afterAll(async () => {
  await app.close();
});

test("크로스포맷(JSON↔XML) 비교 → 요약·항목·하이라이트", async () => {
  // 좌: JSON, 우: XML (age만 다름). 느슨한 타입으로 숫자/문자 동등 비교.
  await page.evaluate(() => {
    const store = (window as unknown as { juxtaStore: TestStore }).juxtaStore;
    const s = store.getState();
    s.setText("left", '{"user":{"name":"kim","age":30}}');
    s.setText("right", "<user><name>kim</name><age>31</age></user>");
    s.setOption("looseType", true);
  });

  await page
    .getByRole("button", { name: /비교|Compare/ })
    .first()
    .click();

  // 차이 항목에 user.age 경로가 나타난다.
  await expect(page.getByText("user.age").first()).toBeVisible();

  // 항목을 클릭하면 에디터에 하이라이트 데코레이션이 생긴다.
  await page.getByText("user.age").first().click();
  await expect(page.locator(".juxta-hl-inline").first()).toBeVisible();
});

test("빈 입력이면 안내 문구를 유지한다", async () => {
  await page.evaluate(() => {
    const s = (window as unknown as { juxtaStore: TestStore }).juxtaStore.getState();
    s.setText("left", "");
    s.setText("right", "");
  });
  await page
    .getByRole("button", { name: /비교|Compare/ })
    .first()
    .click();
  await expect(page.getByText(/입력하고 비교|Enter data/).first()).toBeVisible();
});
