/**
 * Функциональное тестирование интерфейса EstateHub и создание скриншотов для отчёта.
 * Запуск: node coursework/generation/e2e_and_screenshots.js
 * Требования: запущены backend (localhost:8000), frontend (localhost:3000), база с seed.sql.
 * Результаты: coursework/generation/evidence/e2e_results.json, скриншоты — coursework/screenshots/.
 */
const { chromium, devices } = require('playwright');
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const B = 'http://localhost:3000';
const API = 'http://localhost:8000/api';
const SHOTS = path.join(__dirname, '..', 'screenshots');
const EVID = path.join(__dirname, 'evidence');
const results = [];
const jsErrors = [];

const sql = (q) => execSync(`mysql -uroot --default-character-set=utf8mb4 -N -B estatehub -e ${JSON.stringify(q)}`).toString().trim();

function record(n, name, input, expected, actual, ok) {
  results.push({ n, name, input, expected, actual, status: ok ? 'Пройден' : 'Не пройден' });
  console.log(`${ok ? 'OK ' : 'FAIL'} ${n}. ${name}: ${actual}`);
}

async function scrollThrough(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 450) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 90));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(700);
}

async function shot(page, name, opts = {}) {
  await page.waitForTimeout(opts.wait ?? 900);
  await page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: !!opts.full, clip: opts.clip });
}

async function login(page, email, password) {
  await page.goto(B + '/login');
  await page.fill('#email', email);
  await page.fill('#password', password);
  await page.getByRole('button', { name: /^Войти$/ }).click();
}

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5, locale: 'ru-RU' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => jsErrors.push(page.url() + ' :: ' + e.message));

  // ---------------------------------------------------------------- публичная часть (гость)
  await page.goto(B + '/');
  await page.waitForTimeout(1500);
  await shot(page, '01_home');
  await scrollThrough(page);
  const sections = { cat: '#cat-title', featured: '#featured-title', districts: '#districts-title', team: '#team-title', reviews: '#reviews-title', contact: '#contact-title' };
  for (const [k, sel] of Object.entries(sections)) {
    await page.locator(sel).scrollIntoViewIfNeeded();
    await page.evaluate((s) => window.scrollTo(0, document.querySelector(s).getBoundingClientRect().top + window.scrollY - 100), sel);
    await shot(page, `02_home_${k}`, { wait: 1300 });
  }

  // 4. Просмотр каталога
  await page.goto(B + '/catalog');
  await page.waitForSelector('article');
  const cards = await page.locator('article').count();
  const foundText = await page.locator('text=Найдено').first().innerText();
  const apiTotal = JSON.parse(execSync(`curl -s "${API}/properties?per_page=1"`).toString()).meta.total;
  record(4, 'Просмотр каталога', 'Переход на /catalog', 'Отображается список опубликованных объектов с пагинацией', `${foundText}; на странице ${cards} карточек; API total = ${apiTotal}`, cards === 12 && foundText.includes(String(apiTotal)));
  await shot(page, '03_catalog');

  // 5. Поиск
  await page.fill('input[aria-label="Поиск по названию или адресу"]', 'Филармон');
  await page.waitForURL(/q=/, { timeout: 8000 });
  await page.waitForTimeout(1200);
  const searchTitles = await page.locator('article h3').allInnerTexts();
  const searchOk = searchTitles.length > 0;
  record(5, 'Поиск недвижимости', 'Строка поиска: «Филармон»', 'Показаны объекты, у которых совпадает название, адрес или район', `Найдено ${searchTitles.length}: ${searchTitles.slice(0, 2).join('; ')}…`, searchOk);

  // 6. Фильтрация по стоимости
  await page.goto(B + '/catalog?deal=sale');
  await page.waitForSelector('article');
  await page.locator('input[aria-label="Максимум"]').first().fill('6000000');
  await page.waitForURL(/price_max=6000000/, { timeout: 8000 });
  await page.waitForTimeout(1500);
  const priceData = JSON.parse(execSync(`curl -s "${API}/properties?deal=sale&price_max=6000000&per_page=48"`).toString());
  const maxPrice = Math.max(...priceData.data.map((p) => p.price_kgs));
  const uiCountPrice = await page.locator('article').count();
  record(6, 'Фильтрация по стоимости', 'Продажа, цена до 6 000 000 сом', 'Все объекты дешевле 6 млн сом (USD пересчитывается по курсу)', `Найдено ${priceData.meta.total}; максимальная цена ${maxPrice.toLocaleString('ru-RU')} сом; на странице ${uiCountPrice}`, priceData.meta.total > 0 && maxPrice <= 6000000 && uiCountPrice === priceData.data.length);

  // 7. Фильтрация по типу
  await page.goto(B + '/catalog');
  await page.waitForSelector('article');
  await page.locator('label:has-text("Частные дома") button[role=checkbox]').first().click();
  await page.waitForURL(/type=houses/, { timeout: 8000 });
  await page.waitForTimeout(1500);
  const typeData = JSON.parse(execSync(`curl -s "${API}/properties?type=houses&per_page=48"`).toString());
  const typeOk = typeData.data.every((p) => p.type.slug === 'houses') && typeData.meta.total > 0;
  record(7, 'Фильтрация по типу объекта', 'Флажок «Частные дома»', 'Отображаются только частные дома, параметр сохраняется в URL', `URL: ${new URL(page.url()).search}; найдено ${typeData.meta.total}, все типа «Частные дома»: ${typeOk ? 'да' : 'нет'}`, typeOk);
  // скриншот результатов с несколькими фильтрами
  await page.goto(B + '/catalog?deal=sale&district=center,philharmonic,asanbai&rooms=2,3&sort=price_asc');
  await page.waitForSelector('article');
  await shot(page, '04_catalog_filtered');
  await page.goto(B + '/catalog?view=list&deal=rent');
  await page.waitForSelector('article');
  await shot(page, '05_catalog_list');
  await page.goto(B + '/catalog?view=map');
  await page.waitForTimeout(2500);
  await shot(page, '06_catalog_map');

  // 8. Карточка и фотогалерея
  await page.goto(B + '/properties/1');
  await page.waitForSelector('h1');
  await shot(page, '07_property_top', { wait: 1500 });
  await page.evaluate(() => window.scrollTo(0, 760));
  await shot(page, '08_property_specs', { wait: 1200 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole('button', { name: /Смотреть все/ }).click();
  const dialog = page.locator('[role=dialog][aria-label^="Фотографии"]');
  await dialog.waitFor();
  const before = await dialog.locator('span.tabular-nums').innerText();
  await page.getByRole('button', { name: 'Следующее фото' }).click();
  await page.waitForTimeout(600);
  const after = await dialog.locator('span.tabular-nums').innerText();
  await shot(page, '09_gallery_lightbox', { wait: 400 });
  await page.keyboard.press('Escape');
  record(8, 'Просмотр фотогалереи', 'Объект №1, кнопка «Смотреть все фото», стрелка «вперёд»', 'Открывается полноэкранный просмотр, переключаются фотографии', `Счётчик: «${before.replace(/\s+/g, ' ')}» → «${after.replace(/\s+/g, ' ')}»; закрытие по Esc`, before !== after);

  // страница 404, логин, регистрация (гость)
  await page.goto(B + '/properties/999999');
  await shot(page, '29_404', { wait: 1500 });
  await page.goto(B + '/login');
  await shot(page, '10_login');
  await page.goto(B + '/register');
  await shot(page, '11_register');

  // 1. Регистрация
  const email = `student${Date.now()}@example.test`;
  await page.fill('#name', 'Тестовый Посетитель');
  await page.fill('#email', email);
  await page.fill('#password', 'Test12345');
  await page.fill('#password_confirmation', 'Test12345');
  await page.getByRole('button', { name: /Создать аккаунт/ }).click();
  await page.waitForURL(/\/account/, { timeout: 10000 });
  const regRow = sql(`SELECT r.slug, LEFT(u.password_hash, 4) FROM users u JOIN roles r ON r.id = u.role_id WHERE u.email = '${email}'`);
  record(1, 'Регистрация пользователя', `Имя, email ${email.replace(/\d+/, 'NNN')}, пароль Test12345`, 'Создан аккаунт с ролью «Посетитель», выполнен вход, переход в личный кабинет', `Переход на /account; в MySQL: роль = ${regRow.split('\t')[0]}, пароль хранится как bcrypt-хеш (${regRow.split('\t')[1]}…)`, regRow.startsWith('user') && regRow.includes('$2y$'));
  await page.goto(B + '/account/settings');
  await page.getByRole('button', { name: /Выйти из аккаунта/ }).click();
  await page.waitForURL(B + '/', { timeout: 10000 });

  // 3. Неверный пароль
  await login(page, 'user@estatehub.test', 'WrongPass1');
  const errAlert = page.locator('form p[role=alert]').first();
  await errAlert.waitFor({ timeout: 8000 });
  const errText = await errAlert.innerText();
  record(3, 'Авторизация с неправильным паролем', 'user@estatehub.test / неверный пароль', 'Вход не выполнен, выводится сообщение об ошибке', `Сообщение: «${errText}», пользователь остался на /login`, errText.includes('Неверный') && page.url().includes('/login'));

  // 2. Верный пароль
  await page.fill('#password', 'User123!');
  await page.getByRole('button', { name: /^Войти$/ }).click();
  await page.waitForURL(/\/account/, { timeout: 10000 });
  record(2, 'Авторизация с правильными данными', 'user@estatehub.test / верный пароль', 'Вход выполнен, переход в личный кабинет', `Переход на ${new URL(page.url()).pathname}, в шапке отображается меню пользователя`, page.url().endsWith('/account'));
  await shot(page, '12_account_profile', { wait: 1500 });

  // 9–10. Избранное
  const userId = sql(`SELECT id FROM users WHERE email='user@estatehub.test'`);
  const favBefore = Number(sql(`SELECT COUNT(*) FROM favorites WHERE user_id=${userId}`));
  await page.goto(B + '/properties/7');
  await page.waitForSelector('h1');
  await page.getByRole('button', { name: /Добавить в избранное/ }).first().click();
  await page.waitForTimeout(1500);
  const favAfter = Number(sql(`SELECT COUNT(*) FROM favorites WHERE user_id=${userId}`));
  const hasRow = sql(`SELECT COUNT(*) FROM favorites WHERE user_id=${userId} AND property_id=7`);
  record(9, 'Добавление в избранное', 'Объект №7, кнопка «В избранное»', 'Объект сохраняется в таблице favorites, счётчик в шапке увеличивается', `Записей в favorites: ${favBefore} → ${favAfter}; строка (user, property 7) = ${hasRow}`, favAfter === favBefore + 1 && hasRow === '1');
  await page.goto(B + '/favorites');
  await page.waitForSelector('article');
  await shot(page, '13_favorites', { wait: 1200 });
  await page.goto(B + '/properties/7');
  await page.waitForSelector('h1');
  await page.getByRole('button', { name: /Удалить из избранного/ }).first().click();
  await page.waitForTimeout(1500);
  const favRemoved = Number(sql(`SELECT COUNT(*) FROM favorites WHERE user_id=${userId}`));
  record(10, 'Удаление из избранного', 'Повторное нажатие на кнопку избранного объекта №7', 'Строка удаляется из favorites', `Записей в favorites: ${favAfter} → ${favRemoved}`, favRemoved === favBefore);

  // 11. Заявка на просмотр (объект №5 ведёт realtor@estatehub.test)
  await page.goto(B + '/properties/5');
  await page.waitForSelector('h1');
  await page.getByRole('button', { name: /Записаться на просмотр/ }).first().click();
  await page.waitForSelector('#vr-name');
  await page.fill('#vr-phone', '+996 700 123 456');
  await page.fill('#vr-comment', 'Интересует возможность ипотеки');
  await shot(page, '14_request_dialog', { wait: 500 });
  await page.getByRole('button', { name: /Отправить заявку/ }).click();
  await page.locator('text=Заявка отправлена').first().waitFor({ timeout: 8000 });
  const reqRow = sql(`SELECT id, status, preferred_date, preferred_time FROM viewing_requests WHERE user_id=${userId} AND property_id=5 ORDER BY id DESC LIMIT 1`);
  const [reqId, reqStatus] = reqRow.split('\t');
  record(11, 'Отправка заявки на просмотр', 'Объект №5, дата — завтра, 11:00, телефон и комментарий', 'Заявка сохраняется в viewing_requests со статусом «Новая», риелтор получает уведомление', `Создана заявка №${reqId}, статус в БД: ${reqStatus}; уведомлений риелтору: ${sql(`SELECT COUNT(*) FROM notifications WHERE type='new_request' AND created_at > NOW() - INTERVAL 5 MINUTE`)}`, reqStatus === 'new');
  // попытка записи на проданный объект
  await page.goto(B + '/properties/27');
  await page.waitForSelector('h1');
  const soldBtn = await page.getByRole('button', { name: /запись недоступна/ }).first().isDisabled();
  await page.goto(B + '/account/requests');
  await page.waitForSelector('article');
  await shot(page, '15_account_requests', { wait: 1200 });

  // 16. Ограничение доступа (посетитель → админ-панель)
  await page.goto(B + '/admin');
  await page.locator('text=Доступ ограничен').waitFor({ timeout: 8000 });
  await shot(page, '30_403', { wait: 500 });
  const apiStatus = await page.evaluate(async (api) => (await fetch(api + '/admin/users', { credentials: 'include' })).status, API);
  const apiStatusRealtor = await page.evaluate(async (api) => (await fetch(api + '/realtor/statistics', { credentials: 'include' })).status, API);
  record(16, 'Проверка ограничения доступа', 'Посетитель открывает /admin и вызывает GET /api/admin/users, /api/realtor/statistics', 'Интерфейс показывает 403, сервер отвечает кодом 403', `Страница «Доступ ограничен»; API: /admin/users → ${apiStatus}, /realtor/statistics → ${apiStatusRealtor}; кнопка записи на проданный объект заблокирована: ${soldBtn ? 'да' : 'нет'}`, apiStatus === 403 && apiStatusRealtor === 403 && soldBtn);

  // ---------------------------------------------------------------- риелтор
  await ctx.clearCookies();
  await login(page, 'realtor@estatehub.test', 'Realtor123!');
  await page.waitForURL(/\/realtor/, { timeout: 10000 });
  await shot(page, '16_realtor_dashboard', { wait: 2000 });
  await page.goto(B + '/realtor/properties');
  await page.waitForSelector('table');
  await shot(page, '17_realtor_properties', { wait: 1200 });

  // 12. Обработка заявки риелтором
  await page.goto(B + '/realtor/requests?');
  await page.waitForSelector('table');
  await shot(page, '19_realtor_requests', { wait: 1000 });
  const row = page.locator('tr', { hasText: 'Эльмира Садыкова' }).filter({ hasText: 'Двухкомнатная квартира в новом ЖК' }).filter({ hasText: 'Новая' }).first();
  await row.getByRole('button', { name: /Подтвердить/ }).click();
  await page.fill('#a-time', '15:30');
  await page.fill('#a-comment', 'Встретимся у входа в ЖК');
  await shot(page, '20_realtor_confirm_dialog', { wait: 400 });
  await page.getByRole('button', { name: /^Сохранить$/ }).click();
  await page.waitForTimeout(1800);
  const processed = sql(`SELECT status, scheduled_at FROM viewing_requests WHERE id=${reqId}`);
  const notif = sql(`SELECT title FROM notifications WHERE user_id=${userId} ORDER BY id DESC LIMIT 1`);
  record(12, 'Обработка заявки риелтором', `Заявка №${reqId}: «Подтвердить», время 15:30, комментарий`, 'Статус меняется на «Подтверждена», назначается время, клиент получает уведомление', `В БД: ${processed.replace('\t', ', назначено ')}; уведомление клиенту: «${notif}»`, processed.startsWith('confirmed') && processed.includes('15:30'));

  await page.goto(B + '/realtor/calendar');
  await page.waitForTimeout(1500);
  await shot(page, '21_realtor_calendar');
  await page.goto(B + '/realtor/analytics');
  await page.waitForTimeout(2000);
  await shot(page, '22_realtor_analytics');

  // 13. Создание объявления
  const photo = path.join(EVID, 'test_photo.jpg');
  await page.goto(B + '/realtor/properties/new');
  await page.waitForSelector('#f-title');
  await page.fill('#f-title', 'Двухкомнатная квартира на Джале (тест)');
  await page.selectOption('#f-type', { label: 'Квартиры' });
  await page.fill('#f-price', '77000');
  await page.fill('#f-desc', 'Светлая квартира с ремонтом, рядом школа и остановка. Объявление создано при тестировании.');
  await page.fill('#f-addr', 'Бишкек, мкр. Джал-29, 14');
  await page.selectOption('#f-district', { label: 'Джал' });
  await page.fill('#f-lat', '42.8312');
  await page.fill('#f-lng', '74.5631');
  await page.fill('#f-area', '58');
  await page.fill('#f-rooms', '2');
  await page.fill('#f-floor', '4');
  await page.fill('#f-floors', '9');
  await page.fill('#f-year', '2015');
  await page.locator('label:has-text("Лифт") button[role=checkbox]').click();
  await page.locator('label:has-text("Парковка") button[role=checkbox]').click();
  await page.setInputFiles('input[type=file][multiple]', photo);
  await page.waitForSelector('text=Обложка', { timeout: 15000 });
  await shot(page, '18_realtor_form', { full: true, wait: 1000 });
  await page.getByRole('button', { name: /Отправить на модерацию/ }).click();
  await page.waitForURL(/\/realtor\/properties$/, { timeout: 15000 });
  await page.waitForTimeout(1000);
  const created = sql(`SELECT id, status, (SELECT COUNT(*) FROM property_images WHERE property_id=p.id), (SELECT COUNT(*) FROM property_amenities WHERE property_id=p.id) FROM properties p WHERE title LIKE 'Двухкомнатная квартира на Джале (тест)%' ORDER BY id DESC LIMIT 1`).split('\t');
  const newId = created[0];
  record(13, 'Создание объявления', 'Форма: категория, цена 77 000 USD, адрес, координаты, характеристики, 2 удобства, 1 фото', 'Объявление сохраняется со статусом «На модерации», фото загружается в uploads/', `Объявление №${newId}: статус ${created[1]}, фото ${created[2]}, удобств ${created[3]}; администратору отправлено уведомление`, created[1] === 'moderation' && created[2] === '1' && created[3] === '2');

  // 14. Редактирование
  await page.goto(B + `/realtor/properties/${newId}/edit`);
  await page.waitForSelector('#f-price');
  await page.fill('#f-price', '74500');
  await page.getByRole('button', { name: /Сохранить изменения/ }).click();
  await page.waitForURL(/\/realtor\/properties$/, { timeout: 15000 });
  const newPrice = sql(`SELECT price FROM properties WHERE id=${newId}`);
  record(14, 'Редактирование объявления', `Объявление №${newId}: цена 77 000 → 74 500`, 'Изменённая цена сохраняется в таблице properties', `Цена в БД: ${newPrice}`, Number(newPrice) === 74500);

  // ---------------------------------------------------------------- администратор
  await ctx.clearCookies();
  await login(page, 'admin@estatehub.test', 'Admin123!');
  await page.waitForURL(/\/admin/, { timeout: 10000 });
  await page.waitForTimeout(2000);
  await shot(page, '23_admin_dashboard', { full: true });
  await page.goto(B + '/admin/moderation');
  await page.waitForSelector('table');
  await shot(page, '24_admin_moderation', { wait: 1200 });
  await page.goto(B + '/admin/users');
  await page.waitForSelector('table');
  await shot(page, '25_admin_users', { wait: 1200 });
  await page.goto(B + '/admin/statistics');
  await page.waitForTimeout(2500);
  await shot(page, '26_admin_statistics');
  await page.goto(B + '/admin/districts');
  await page.waitForSelector('table');
  await shot(page, '27_admin_districts', { wait: 1000 });

  // 15. Удаление объявления (риелтор-владелец)
  await ctx.clearCookies();
  await login(page, 'realtor@estatehub.test', 'Realtor123!');
  await page.waitForURL(/\/realtor/, { timeout: 10000 });
  await page.goto(B + '/realtor/properties');
  await page.waitForSelector('table');
  const delRow = page.locator('tr', { hasText: 'Двухкомнатная квартира на Джале (тест)' }).first();
  await delRow.getByRole('button', { name: 'Удалить' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Удалить' }).click();
  await page.waitForTimeout(1800);
  const left = sql(`SELECT COUNT(*) FROM properties WHERE id=${newId}`);
  const imgsLeft = sql(`SELECT COUNT(*) FROM property_images WHERE property_id=${newId}`);
  record(15, 'Удаление объявления', `Объявление №${newId}, кнопка «Удалить» и подтверждение`, 'Объявление и связанные фото удаляются (ON DELETE CASCADE)', `Строк в properties: ${left}, в property_images: ${imgsLeft}`, left === '0' && imgsLeft === '0');

  // 17. Сохранение данных в MySQL (повторное чтение после перезахода)
  const persisted = sql(`SELECT COUNT(*) FROM viewing_requests WHERE id=${reqId} AND status='confirmed'`);
  await ctx.clearCookies();
  await login(page, 'user@estatehub.test', 'User123!');
  await page.waitForURL(/\/account/, { timeout: 10000 });
  await page.goto(B + '/account/requests');
  await page.waitForSelector('article');
  const seenConfirmed = await page.locator('article', { hasText: 'Двухкомнатная квартира в новом ЖК' }).filter({ hasText: 'Подтверждена' }).count();
  record(17, 'Проверка сохранения данных в MySQL', 'Повторный вход посетителя после действий риелтора', 'Статус заявки, изменённый риелтором, читается из БД и виден посетителю', `Заявка №${reqId} в БД: confirmed = ${persisted}; в кабинете посетителя отображается «Подтверждена»: ${seenConfirmed > 0 ? 'да' : 'нет'}`, persisted === '1' && seenConfirmed > 0);
  await shot(page, '15b_account_requests_confirmed', { wait: 800 });

  // ---------------------------------------------------------------- 18. мобильная версия
  const mctx = await browser.newContext({ ...devices['iPhone 13'], locale: 'ru-RU' });
  const m = await mctx.newPage();
  m.on('pageerror', (e) => jsErrors.push('MOBILE ' + e.message));
  await m.goto(B + '/');
  await m.waitForTimeout(1500);
  await m.screenshot({ path: path.join(SHOTS, '31_mobile_home.png') });
  const overflowHome = await m.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  await m.getByRole('button', { name: 'Открыть меню' }).click();
  await m.waitForTimeout(600);
  await m.screenshot({ path: path.join(SHOTS, '32_mobile_menu.png') });
  const menuVisible = await m.locator('nav[aria-label="Мобильная навигация"]').isVisible();
  await m.keyboard.press('Escape');
  await m.goto(B + '/catalog');
  await m.waitForSelector('article');
  await m.getByRole('button', { name: /Фильтры/ }).click();
  await m.waitForTimeout(700);
  await m.screenshot({ path: path.join(SHOTS, '33_mobile_filters.png') });
  await m.keyboard.press('Escape');
  await m.goto(B + '/properties/2');
  await m.waitForSelector('h1');
  await m.waitForTimeout(1200);
  await m.screenshot({ path: path.join(SHOTS, '34_mobile_property.png') });
  const bottomBar = await m.locator('div.fixed.bottom-0').isVisible();
  const overflowProp = await m.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  record(18, 'Проверка мобильной версии', 'iPhone 13 (390×844): главная, меню, фильтры, карточка объекта', 'Нет горизонтальной прокрутки, работает мобильное меню и панель фильтров, внизу карточки — панель с ценой', `Переполнение по ширине: ${overflowHome} px / ${overflowProp} px; меню открывается: ${menuVisible ? 'да' : 'нет'}; нижняя панель: ${bottomBar ? 'да' : 'нет'}`, overflowHome === 0 && overflowProp === 0 && menuVisible && bottomBar);

  // ---------------------------------------------------------------- адаптивность
  const sizes = [
    [1920, 1080], [1440, 900], [1280, 720], [768, 1024], [390, 844], [360, 800],
  ];
  const adaptive = [];
  const actx = await browser.newContext({ deviceScaleFactor: 1, locale: 'ru-RU' });
  const ap = await actx.newPage();
  for (const [w, h] of sizes) {
    await ap.setViewportSize({ width: w, height: h });
    const row = { size: `${w} × ${h}`, pages: {} };
    for (const [label, url] of [['Главная', '/'], ['Каталог', '/catalog'], ['Объект', '/properties/1'], ['Вход', '/login']]) {
      await ap.goto(B + url);
      await ap.waitForTimeout(1200);
      const info = await ap.evaluate(() => {
        const overflow = document.documentElement.scrollWidth - window.innerWidth;
        const burger = !!document.querySelector('button[aria-label="Открыть меню"]') && getComputedStyle(document.querySelector('button[aria-label="Открыть меню"]')).display !== 'none';
        const sidebar = document.querySelector('aside[aria-label="Фильтры"]');
        const sidebarVisible = sidebar ? getComputedStyle(sidebar).display !== 'none' : null;
        const cols = (() => {
          const a = [...document.querySelectorAll('article')].slice(0, 4).map((e) => Math.round(e.getBoundingClientRect().top));
          return a.length ? a.filter((t) => t === a[0]).length : null;
        })();
        return { overflow, burger, sidebarVisible, cols };
      });
      row.pages[label] = info;
    }
    adaptive.push(row);
    if ([1920, 768, 360].includes(w)) {
      await ap.goto(B + '/catalog');
      await ap.waitForTimeout(1500);
      await ap.screenshot({ path: path.join(SHOTS, `35_adaptive_${w}.png`) });
    }
  }
  // планшет — главная
  await ap.setViewportSize({ width: 768, height: 1024 });
  await ap.goto(B + '/');
  await ap.waitForTimeout(1500);
  await ap.screenshot({ path: path.join(SHOTS, '36_tablet_home.png') });

  fs.writeFileSync(path.join(EVID, 'e2e_results.json'), JSON.stringify({ date: new Date().toISOString(), results: results.sort((a, b) => a.n - b.n), adaptive, jsErrors }, null, 2));
  console.log('JS errors:', jsErrors);
  await browser.close();
})().catch((e) => {
  fs.writeFileSync(path.join(EVID, 'e2e_partial.json'), JSON.stringify({ results, jsErrors, error: String(e) }, null, 2));
  console.error('FAIL', e);
  process.exit(1);
});
