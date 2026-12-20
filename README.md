# Компоненты системы

[GitHub Pages](https://ilyadevj.github.io/system-components-frontend/) · [Веб-сервис и запуск стенда](https://github.com/Ilyadevj/system_components) · [Задание](https://github.com/iu5git/Web#дополнительные-задания-дз)

[Клиент Tauri](https://github.com/Ilyadevj/system-components-native) · [NestJS](https://github.com/Ilyadevj/system-components-rotation) · [Диаграммы](https://github.com/Ilyadevj/system_components/tree/main/docs/extras)

Ветка lab7 содержит мобильную форму с предпросмотром фото и видео. GitHub Pages работает только на демонстрационных данных. В main подключены дополнительные задания. Для локального запуска с API нужны обе ветки main.

## Дополнительные задания

1. Запустите Go, NestJS и хранилища по инструкции веб-сервиса. Для веб-интерфейса выполните `npm ci`, затем `npm run dev`. На плитке выберите «Хранилище», примените фильтр и переключите страницы. При возврате из карточки сохраняются фильтр и страница.
2. Откройте `/feed?next=true`. Лента получает очередную карточку из сессии Redis. Через шесть секунд сервер меняет углы. Клиент читает их раз в секунду по id. У старых карточек без GLB видна встроенная модель серверной стойки. В редакторе приложите автономную модель GLB до 10 МиБ и введите английское описание длиной 50-100 символов.
3. Для гостевого клиента нужны Rust, инструменты сборки Tauri 2 и Node.js 22. Сравните `ipconfig getifaddr en0` с адресом в native/SystemComponents.js и src-tauri/capabilities/guest.json. При смене сети исправьте оба адреса. Соберите `npm run desktop` и откройте `open "src-tauri/target/release/bundle/macos/Components Guest.app"`. Проверьте обновление данных после правки записи в PostgreSQL. Чтобы увидеть исходящий порт, используйте `sudo tcpdump -ni lo0 'tcp dst port 8080'` на том же Mac или en0 для двух устройств.
4. На плитке выберите группу и фотографию. При первом поиске Transformers.js скачивает CLIP, поэтому нужен интернет. Изображение остаётся на устройстве. Сервер выдаёт по одному представителю каждого английского описания, включая страницы за пределами первой. Векторы описаний сохраняются в Redux до закрытия приложения. Для фото сетевого оборудования близость описания шлюза составила 0,286, хранилища 0,248. Порог 0,26 разделяет эти примеры. TopK ограничивает выдачу пятью результатами. Это настройка на учебном примере, при смене набора её стоит проверить заново.

## Лабораторная 7

### Запуск с Go API и доступ с телефона

1. В репозитории `system_components` переключитесь на `lab7`, запустите хранилища и дождитесь готовности PostgreSQL. Миграция добавляет демонстрационные данные в пустую БД.

   ```sh
   git switch lab7
   docker compose up -d postgres redis minio
   go run ./cmd/migrate
   go run ./cmd/system_components
   ```

2. В этом репозитории используйте Node.js 22. Определите IP ноутбука в сети Wi-Fi (на macOS обычно `ipconfig getifaddr en0`). Передайте свой IP при создании сертификата.

   ```sh
   git switch lab7
   npm ci
   npm run generate-cert -- 192.168.1.42
   npm run build
   npm run serve:https
   ```

3. Подключите телефон к той же Wi-Fi сети. Передайте на телефон `ca.crt` и установите его как доверенный корневой сертификат. На iOS включите полное доверие к нему в настройках доверия сертификатам. На Android установите его как сертификат CA через настройки безопасности. Откройте `https://<IP-ноутбука>:8443/`. Если IP сменится, повторите генерацию серверного сертификата с новым IP и перезапустите прокси. Скрипт переиспользует локальный CA.

Node.js раздаёт сборку и передаёт `/api/*` и `/static/*` в Go на `127.0.0.1:8080`, а файлы из `/system-components/*` в MinIO на `127.0.0.1:9000`. Для демонстрации можно войти под учётной записью из начальных данных миграции. Раздел «Добавление» загружает существующий черновик пользователя либо предлагает создать новый, если черновика нет.

### GitHub Pages и PWA

Основной способ публикации — [Settings → Pages](https://github.com/Ilyadevj/system-components-frontend/settings/pages), **Source → GitHub Actions**. Workflow **Deploy lab7 to GitHub Pages** запускается при push в `lab7`. После первоначальной настройки можно перезапустить последний запуск для `lab7` во вкладке **Actions** или отправить следующий коммит в эту ветку. Если у окружения `github-pages` ограничен список веток, добавьте `lab7` в разрешённые.

При публикации из ветки выберите **Source → Deploy from a branch → gh-pages → /(root)**. Для обновления сборки в этой ветке выполните `npm ci` и `npm run deploy` из `lab7`. GitHub Pages для закрытого репозитория требует подходящий тариф GitHub.

Адрес после успешной публикации — [ilyadevj.github.io/system-components-frontend/](https://ilyadevj.github.io/system-components-frontend/). Для локальной проверки той же сборки выполните:

```sh
npm run build:gh-pages
npm run preview -- --mode gh-pages
```

Откройте `http://localhost:4173/system-components-frontend/`. В сборке Pages все действия используют mock-данные. После первого онлайн-запуска офлайн доступны интерфейс, каталог и изображения. Для видео требуется соединение. В Chrome или Safari на телефоне установите PWA через меню браузера, примените фильтр, откройте карточку и вернитесь в плитку. Выбранный фильтр сохраняется до выхода из приложения или сброса.

### Адаптивность

В каталоге 1 колонка до 460 px, 2 до 768 px, 3 до 1024 px и 4 на более широком экране. Обложка карточки сохраняет пропорцию 16:10. В ленте на телефоне видео занимает доступную высоту экрана, а на широком экране ширина ограничена 960 px. Редактор складывает поля в один столбец на телефоне и располагает группы полей рядом на широком экране. Для показа откройте DevTools в режиме устройства и проверьте ширины 320, 545, 768, 1024 и 1440 px.

### Медиа в демонстрационном каталоге

Обложки пяти карточек взяты из соответствующих роликов. Короткие версии роликов включены в сборку.

- API Gateway — [Blue Colored Cables, Dima Krivoy](https://www.pexels.com/video/blue-colored-cables-1085656/)
- Auth Service — [Programming a Computer, José Alfredo Munguía Lira](https://www.pexels.com/video/programming-a-computer-1992325/)
- MinIO — [Close Up Shot of an Electronic Device, MrColo](https://www.pexels.com/video/close-up-shot-of-a-electronic-device-7140931/)
- Kafka — [A Close-Up Video of Cable Wires Connected on a Motherboard, MrColo](https://www.pexels.com/video/a-close-up-video-of-cable-wires-connected-on-a-motherboard-7140937/)
- ClickHouse — [Man Working with Computers and Taking Notes, ArtHouse Studio](https://www.pexels.com/video/man-working-with-computers-and-taking-notes-8212367/)
