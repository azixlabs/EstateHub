# Материалы курсового проекта EstateHub

| Файл | Содержание |
|---|---|
| `EstateHub_Kursovaya.docx` / `.pdf` | Отчёт по уточнённым требованиям: титульный лист, аннотация, содержание, введение, главы 1–3 с выводами, заключение, список источников — 40 страниц; приложения 1–5 — страницы 41–73. Times New Roman 12 пт, интервал 1,5, поля 30/15/15/20 мм, номер страницы в верхнем колонтитуле, «Шекербеков М.Б., ПКС-1-24» — в нижнем |
| `EstateHub_Presentation.pptx` / `.pdf` | Презентация для защиты, 15 слайдов 16:9; первый слайд — официальный шаблон |
| `EstateHub_Defense.docx` | Речь для защиты по слайдам и 28 вопросов комиссии с ответами |
| `screenshots/` | Реальные скриншоты сайта (Playwright) |
| `diagrams/` | Схемы и диаграммы (Graphviz): архитектура, карта сайта, Use Case, ER, блок-схемы, диаграммы состояний |
| `generation/` | Скрипты, которыми созданы все файлы, и журналы тестирования (`evidence/`) |

## Данные автора

Выполнил: Шекербеков Максат Бактыбекович, группа ПКС-1-24. Руководитель: Эрнистова А.Э. Данные внесены в титульный лист, колонтитулы, первый слайд и речь.

## Как пересоздать файлы

Нужны запущенные MySQL (с `database/seed.sql`), backend на `localhost:8000` и frontend на `localhost:3000`, а также Python 3 с `python-docx`, `python-pptx`, `Pillow`, Graphviz, LibreOffice и Playwright.

```bash
node coursework/generation/e2e_and_screenshots.js   # тесты в браузере + скриншоты (изменяет данные в БД — затем заново импортируйте seed.sql)
php backend/tests/run.php http://localhost:8000/api > coursework/generation/evidence/api_tests.txt
python3 coursework/generation/diagrams.py
node coursework/generation/logo_shot.js
python3 coursework/generation/build_report.py        # DOCX + PDF (текст — report_content.py на основе report_content_v1.py), номера страниц в содержании рассчитываются по PDF
python3 coursework/generation/build_presentation.py  # PPTX + PDF
python3 coursework/generation/build_defense.py
```

## Особенности

- Скриншоты сняты в среде без доступа к images.unsplash.com и tile.openstreetmap.org, поэтому вместо фото демо-объектов видна штатная заглушка интерфейса, а карты — без подложки (метки объектов отображаются). Это указано в отчёте.
- Тестирование выполнялось на MariaDB 10.11 (MySQL-совместимая СУБД); импорт в MySQL 8 отдельно не проверялся.
- PDF-версии и подсчёт страниц получены в LibreOffice со шрифтом Liberation Serif (метрически совместим с Times New Roman); в Microsoft Word разбиение на страницы может немного отличаться — при необходимости обновите оглавление (правый клик → «Обновить поле»).
