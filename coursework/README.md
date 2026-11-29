# Материалы курсового проекта EstateHub

| Файл | Содержание |
|---|---|
| `EstateHub_Kursovaya.docx` / `.pdf` | Отчёт курсового проекта: основная часть — 40 страниц (титульный лист, содержание, введение, разделы 1–5, заключение, список источников), приложения А–Д — страницы 41–69 |
| `EstateHub_Presentation.pptx` / `.pdf` | Презентация для защиты, 15 слайдов 16:9; первый слайд — официальный шаблон |
| `EstateHub_Defense.docx` | Речь для защиты по слайдам и 28 вопросов комиссии с ответами |
| `screenshots/` | Реальные скриншоты сайта (Playwright) |
| `diagrams/` | Схемы и диаграммы (Graphviz): архитектура, карта сайта, Use Case, ER, блок-схемы, диаграммы состояний |
| `generation/` | Скрипты, которыми созданы все файлы, и журналы тестирования (`evidence/`) |

## Что заполнить вручную

На титульном листе отчёта, на первом слайде и в речи оставлены поля для ФИО студента, группы и ФИО руководителя («ПКС-_-__», «Фамилия и инициалы», «[ФИО]»).

## Как пересоздать файлы

Нужны запущенные MySQL (с `database/seed.sql`), backend на `localhost:8000` и frontend на `localhost:3000`, а также Python 3 с `python-docx`, `python-pptx`, `Pillow`, Graphviz, LibreOffice и Playwright.

```bash
node coursework/generation/e2e_and_screenshots.js   # тесты в браузере + скриншоты (изменяет данные в БД — затем заново импортируйте seed.sql)
php backend/tests/run.php http://localhost:8000/api > coursework/generation/evidence/api_tests.txt
python3 coursework/generation/diagrams.py
node coursework/generation/logo_shot.js
python3 coursework/generation/build_report.py        # DOCX + PDF, номера страниц в содержании рассчитываются по PDF
python3 coursework/generation/build_presentation.py  # PPTX + PDF
python3 coursework/generation/build_defense.py
```

## Особенности

- Скриншоты сняты в среде без доступа к images.unsplash.com и tile.openstreetmap.org, поэтому вместо фото демо-объектов видна штатная заглушка интерфейса, а карты — без подложки (метки объектов отображаются). Это указано в отчёте.
- Тестирование выполнялось на MariaDB 10.11 (MySQL-совместимая СУБД); импорт в MySQL 8 отдельно не проверялся.
- PDF-версии и подсчёт страниц получены в LibreOffice со шрифтом Liberation Serif (метрически совместим с Times New Roman); в Microsoft Word разбиение на страницы может немного отличаться — при необходимости обновите оглавление (правый клик → «Обновить поле»).
