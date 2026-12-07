import { test, expect } from '@playwright/test';

const routes = ['/', '/explore', '/leaderboards', '/statistics', '/profile', '/favorites',
  '/settings', '/help', '/about', '/games/reaction-time', '/games/beat-accuracy/play'];

const localeCases = [
  ['en-US', 'en'], ['ja-JP', 'ja'], ['es-MX', 'es'], ['pt-BR', 'pt-BR'],
  ['zh-CN', 'zh-Hans'], ['zh-TW', 'zh-Hant'], ['ko-KR', 'ko'],
  ['de-DE', 'de'], ['fr-FR', 'fr'], ['ru-RU', 'ru'], ['id-ID', 'id'],
  ['hi-IN', 'hi'], ['ar-SA', 'ar'], ['tr-TR', 'tr'], ['vi-VN', 'vi'],
] as const;

for (const [locale, expectedLang] of localeCases) {
  test.describe(locale, () => {
    test.use({ locale });
    for (const width of [320, 390, 768, 1024, 1440]) {
      test(`localized layout at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 844 });
        for (const path of routes) {
          await page.goto(path);
          await expect(page.locator('html')).toHaveAttribute('lang', expectedLang);
          await expect(page.locator('html')).toHaveAttribute('dir', expectedLang === 'ar' ? 'rtl' : 'ltr');
          await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
          await expect.poll(() => page.evaluate(() =>
            document.documentElement.scrollWidth - document.documentElement.clientWidth
          ), { message: `${locale} ${width}px ${path}` }).toBeLessThanOrEqual(1);
        }
      });
    }
  });
}

test.describe('system preference', () => {
  test.use({ locale: 'ja-JP' });
  test('uses device language, preserves manual override, and restores system mode', async ({ page }) => {
    await page.goto('/settings');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
    await page.locator('#settings-language').selectOption('en');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.locator('#settings-language').selectOption('system');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
  });
});

test.describe('Spanish device language', () => {
  test.use({ locale: 'es-MX' });
  test('renders translated home, settings and game instructions', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Elige un juego');
    await page.goto('/settings');
    await expect(page.locator('#settings-language')).toHaveValue('system');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ajustes');
    await page.goto('/games/beat-accuracy/play');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Precisión rítmica');
    await expect(page.getByText(/Pulsa Espacio, haz clic o toca/)).toBeVisible();
  });
});

test.describe('Brazilian Portuguese device language', () => {
  test.use({ locale: 'pt-BR' });
  test('renders translated home, settings and game instructions', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Escolha um jogo');
    await page.goto('/settings');
    await expect(page.locator('#settings-language')).toHaveValue('system');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Configurações');
    await page.goto('/games/beat-accuracy/play');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Precisão rítmica');
    await expect(page.getByText(/Toque, clique ou pressione Espaço/)).toBeVisible();
  });
});

for (const [locale, expectedLang, title, settings, game, rules] of [
  ['zh-CN', 'zh-Hans', '选择游戏', '设置', '节奏精度', '标记经过中心时点击、触碰或按空格键'],
  ['zh-TW', 'zh-Hant', '選擇遊戲', '設定', '節奏精準度', '標記經過中心時點擊、觸碰或按空白鍵'],
  ['zh-HK', 'zh-Hant', '選擇遊戲', '設定', '節奏精準度', '標記經過中心時點擊、觸碰或按空白鍵'],
] as const) {
  test.describe(`Chinese device language: ${locale}`, () => {
    test.use({ locale });
    test('renders the correct script and persists an explicit script override', async ({ page }) => {
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('lang', expectedLang);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
      await page.goto('/games/beat-accuracy/play');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(game);
      await expect(page.getByText(rules, { exact: false })).toBeVisible();
      await page.goto('/settings');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(settings);
      await expect(page.locator('#settings-language')).toHaveValue('system');
      const override = expectedLang === 'zh-Hans' ? 'zh-Hant' : 'zh-Hans';
      await page.locator('#settings-language').selectOption(override);
      await expect(page.locator('html')).toHaveAttribute('lang', override);
      await page.reload();
      await expect(page.locator('html')).toHaveAttribute('lang', override);
      await page.locator('#settings-language').selectOption('system');
      await expect(page.locator('html')).toHaveAttribute('lang', expectedLang);
    });
  });
}

test.describe('Korean device language', () => {
  test.use({ locale: 'ko-KR' });
  test('renders translated home, settings and game instructions', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ko');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('게임 선택');
    await page.goto('/settings');
    await expect(page.locator('#settings-language')).toHaveValue('system');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('설정');
    await page.goto('/games/beat-accuracy/play');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('리듬 정확도');
    await expect(page.getByText(/마커가 중앙을 지날 때 터치, 클릭 또는 Space를 누르세요/)).toBeVisible();
  });
});

for (const [locale, expectedLang, home, settings, game, rules] of [
  ['de-DE', 'de', 'Wähle ein Spiel', 'Einstellungen', 'Rhythmuspräzision', 'Tippe, klicke oder drücke die Leertaste'],
  ['fr-FR', 'fr', 'Choisis un jeu', 'Paramètres', 'Précision rythmique', 'Touchez, cliquez ou appuyez sur Espace'],
  ['fr-CA', 'fr', 'Choisis un jeu', 'Paramètres', 'Précision rythmique', 'Touchez, cliquez ou appuyez sur Espace'],
] as const) {
  test.describe(`European language: ${locale}`, () => {
    test.use({ locale });
    test('renders translated content and persists language changes at mobile width', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 });
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('lang', expectedLang);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(home);
      await page.goto('/games/beat-accuracy/play');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(game);
      await expect(page.getByText(rules, { exact: false })).toBeVisible();
      await page.goto('/settings');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(settings);
      const picker = page.locator('#settings-language');
      await expect(picker).toHaveValue('system');
      const override = expectedLang === 'de' ? 'fr' : 'de';
      await picker.selectOption(override);
      await expect(page.locator('html')).toHaveAttribute('lang', override);
      await page.reload();
      await expect(picker).toHaveValue(override);
      await expect(page.locator('html')).toHaveAttribute('lang', override);
      await picker.selectOption('system');
      await expect(page.locator('html')).toHaveAttribute('lang', expectedLang);
    });
  });
}

for (const [locale, expectedLang, home, settings, game, rules] of [
  ['ru-RU', 'ru', 'Выбери игру', 'Настройки', 'Точность ритма', 'Нажимайте пробел, кнопку мыши или экран'],
  ['id-ID', 'id', 'Pilih game', 'Pengaturan', 'Akurasi Ritme', 'Ketuk, klik, atau tekan Spasi'],
] as const) {
  test.describe(`Device language: ${locale}`, () => {
    test.use({ locale });
    test('renders translated content and persists language changes at mobile width', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 });
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('lang', expectedLang);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(home);
      await page.goto('/games/beat-accuracy/play');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(game);
      await expect(page.getByText(rules, { exact: false })).toBeVisible();
      await page.goto('/settings');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(settings);
      const picker = page.locator('#settings-language');
      await expect(picker).toHaveValue('system');
      const override = expectedLang === 'ru' ? 'id' : 'ru';
      await picker.selectOption(override);
      await expect(page.locator('html')).toHaveAttribute('lang', override);
      await page.reload();
      await expect(picker).toHaveValue(override);
      await expect(page.locator('html')).toHaveAttribute('lang', override);
      await picker.selectOption('system');
      await expect(page.locator('html')).toHaveAttribute('lang', expectedLang);
    });
  });
}

test.describe('narrow German settings regression', () => {
  test.use({ locale: 'de-DE', viewport: { width: 320, height: 568 } });
  test('settings fit with all game details expanded', async ({ page }) => {
    await page.goto('/settings');
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    for (const details of await page.locator('main details > summary').all()) {
      await details.click();
    }
    const layout = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      overflowing: [...document.querySelectorAll('main *')].filter((element) => {
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && (rect.right > document.documentElement.clientWidth + 1 || rect.left < -1);
      }).map((element) => ({ tag: element.tagName, className: element.getAttribute('class'), text: element.textContent?.slice(0, 80) })).slice(0, 12),
    }));
    expect(layout.overflow, JSON.stringify(layout.overflowing)).toBeLessThanOrEqual(1);
    await expect(page.locator('#settings-volume')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Testton abspielen' })).toBeVisible();
  });
});

for (const [locale, expectedLang, home, settings, game, rules] of [
  ['hi-IN', 'hi', 'गेम चुनें', 'सेटिंग्स', 'लय सटीकता', 'मार्कर केंद्र से गुज़रे तब टैप, क्लिक या Space दबाएँ'],
  ['ar-SA', 'ar', 'اختر لعبة', 'الإعدادات', 'دقة الإيقاع', 'انقر أو المس الشاشة أو اضغط المسافة'],
  ['ar-EG', 'ar', 'اختر لعبة', 'الإعدادات', 'دقة الإيقاع', 'انقر أو المس الشاشة أو اضغط المسافة'],
] as const) {
  test.describe(`Device language: ${locale}`, () => {
    test.use({ locale });
    test('renders translated content and restores text direction with language preference', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 });
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('lang', expectedLang);
      await expect(page.locator('html')).toHaveAttribute('dir', expectedLang === 'ar' ? 'rtl' : 'ltr');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(home);
      await page.goto('/games/beat-accuracy/play');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(game);
      await expect(page.getByText(rules, { exact: false })).toBeVisible();
      await page.goto('/settings');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(settings);
      const picker = page.locator('#settings-language');
      await expect(picker).toHaveValue('system');
      const override = expectedLang === 'ar' ? 'hi' : 'ar';
      await picker.selectOption(override);
      await expect(page.locator('html')).toHaveAttribute('lang', override);
      await expect(page.locator('html')).toHaveAttribute('dir', override === 'ar' ? 'rtl' : 'ltr');
      await page.reload();
      await expect(picker).toHaveValue(override);
      await expect(page.locator('html')).toHaveAttribute('dir', override === 'ar' ? 'rtl' : 'ltr');
      await picker.selectOption('system');
      await expect(page.locator('html')).toHaveAttribute('lang', expectedLang);
      await expect(page.locator('html')).toHaveAttribute('dir', expectedLang === 'ar' ? 'rtl' : 'ltr');
    });
  });
}

test.describe('Arabic physical input order', () => {
  test.use({ locale: 'ar-SA', viewport: { width: 390, height: 844 } });
  test('RTL interface preserves left-to-right four-key bindings and playing lanes', async ({ page }) => {
    await page.goto('/settings');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    const bindingPositions = [];
    for (let i = 0; i < 4; i++) {
      const key = page.locator(`#keybind-${i}`);
      await expect(key).toHaveValue(['D', 'F', 'J', 'K'][i]);
      bindingPositions.push((await key.boundingBox())!.x);
    }
    expect(bindingPositions).toEqual([...bindingPositions].sort((a, b) => a - b));
    await page.goto('/games/four-key-accuracy/play');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('دقة أربعة مفاتيح');
    await page.getByRole('button', { name: 'ابدأ', exact: true }).click();
    const surface = page.getByTestId('physical-game-surface');
    await expect(surface).toBeVisible();
    await expect(surface).toHaveCSS('direction', 'ltr');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    const lanePositions = [];
    for (let i = 0; i < 4; i++) {
      const lane = surface.getByRole('button', { name: `المسار ${i + 1} – ${['D', 'F', 'J', 'K'][i]}`, exact: true });
      await expect(lane).toBeVisible();
      lanePositions.push((await lane.boundingBox())!.x);
    }
    expect(lanePositions).toEqual([...lanePositions].sort((a, b) => a - b));
    expect(new Set(lanePositions).size).toBe(4);
  });
});

for (const [locale, expectedLang, home, settings, game, rules] of [
  ['tr-TR', 'tr', 'Bir oyun seç', 'Ayarlar', 'Ritim Doğruluğu', 'İşaretçi merkezden geçerken dokun, tıkla veya Boşluk tuşuna bas'],
  ['vi-VN', 'vi', 'Chọn trò chơi', 'Cài đặt', 'Độ Chính Xác Nhịp Điệu', 'Chạm, nhấp hoặc nhấn Space'],
] as const) {
  test.describe(`Device language: ${locale}`, () => {
    test.use({ locale });
    test('renders translated content and persists language changes at mobile width', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 });
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('lang', expectedLang);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(home);
      await page.goto('/games/beat-accuracy/play');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(game);
      await expect(page.getByText(rules, { exact: false })).toBeVisible();
      await page.goto('/settings');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(settings);
      const picker = page.locator('#settings-language');
      await expect(picker).toHaveValue('system');
      const override = expectedLang === 'tr' ? 'vi' : 'tr';
      await picker.selectOption(override);
      await expect(page.locator('html')).toHaveAttribute('lang', override);
      await page.reload();
      await expect(picker).toHaveValue(override);
      await expect(page.locator('html')).toHaveAttribute('lang', override);
      await picker.selectOption('system');
      await expect(page.locator('html')).toHaveAttribute('lang', expectedLang);
    });
  });
}
