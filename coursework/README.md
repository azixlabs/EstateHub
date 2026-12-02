# Материалы курсового проекта EstateHub

| Файл | Содержание |
|---|---|
| `EstateHub_Kursovaya.docx` / `.pdf` | Отчёт по форме методических указаний: титульный лист (новый шаблон), аннотация, содержание, введение, главы 1–3 (по два подраздела и выводы), заключение, список источников — 34 страницы; приложение 1 «Листинг основных функций» — страницы 35–39. Times New Roman 12 пт, интервал 1,5, поля 30/15/15/20 мм. Колонтитулы — только с первой главы: номер страницы вверху по центру, «Шекербеков М.Б., ПКС-1-24» внизу справа. Таблицы и листинги без заливки |
| `EstateHub_Presentation.pptx` / `.pdf` | Презентация для защиты, 15 слайдов 16:9; первый слайд — официальный шаблон, остальные — белый фон, Times New Roman, таблицы без заливки, схемы «от руки» |
| `EstateHub_Defense.docx` | Речь для защиты по слайдам и 28 вопросов комиссии с ответами |
| `screenshots/` | Реальные скриншоты сайта (Playwright) |
| `diagrams/` | `hand_*.jpg` — упрощённые схемы в виде фотографии тетрадного листа (используются в отчёте и презентации); остальные — прежние схемы Graphviz |
| `generation/` | Скрипты, которыми созданы все файлы, и журналы тестирования (`evidence/`) |

## Данные автора

Выполнил: Шекербеков Максат Бактыбекович, группа ПКС-1-24. Проверила: Эрнистова А.Э. Данные внесены в титульный лист, колонтитулы, первый слайд и речь.

## Как пересоздать файлы

Нужны запущенные MySQL (с `database/seed.sql`), backend на `localhost:8000` и frontend на `localhost:3000`, а также Python 3 с `python-docx`, `python-pptx`, `Pillow`, Graphviz, LibreOffice и Playwright.

```bash
node coursework/generation/e2e_and_screenshots.js   # тесты в браузере + скриншоты (изменяет данные в БД — затем заново импортируйте seed.sql)
php backend/tests/run.php http://localhost:8000/api > coursework/generation/evidence/api_tests.txt
python3 coursework/generation/diagrams.py
python3 coursework/generation/handdraw.py         # схемы «от руки»: нужен шрифт Caveat (Caveat-Regular.ttf, Caveat-Bold.ttf с Google Fonts) в ~/.fonts
node coursework/generation/logo_shot.js
python3 coursework/generation/build_report.py        # DOCX + PDF (текст — report_content_v3.py), номера страниц в содержании рассчитываются по PDF
python3 coursework/generation/build_presentation.py  # PPTX + PDF
python3 coursework/generation/build_defense.py
```

## Особенности

- Скриншоты сняты в среде без доступа к images.unsplash.com и tile.openstreetmap.org, поэтому вместо фото демо-объектов видна штатная заглушка интерфейса, а карты — без подложки (метки объектов отображаются). Это указано в отчёте.
- Тестирование выполнялось на MariaDB 10.11 (MySQL-совместимая СУБД); импорт в MySQL 8 отдельно не проверялся.
- PDF-версии и подсчёт страниц получены в LibreOffice со шрифтом Liberation Serif (метрически совместим с Times New Roman); в Microsoft Word разбиение на страницы может немного отличаться — при необходимости обновите оглавление (правый клик → «Обновить поле»).
