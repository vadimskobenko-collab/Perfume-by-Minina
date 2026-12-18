# Perfume by Minina — витрина общего каталога

Этот репозиторий содержит отдельную витрину Perfume by Minina. Она использует **ту же базу Supabase и ту же учётную запись администратора**, что и GAGARIN PARFUM.

## Ссылки

- Магазин Minina: https://vadimskobenko-collab.github.io/Perfume-by-Minina/
- Админ-панель Minina: https://vadimskobenko-collab.github.io/Perfume-by-Minina/admin.html
- Основной магазин GAGARIN: https://vadimskobenko-collab.github.io/perfume-app/
- Основная админ-панель GAGARIN: https://vadimskobenko-collab.github.io/perfume-app/admin.html

## Как работает общий каталог

Обе витрины читают одни и те же таблицы `products` и `product_images` в одном проекте Supabase и используют один bucket `product-images`.

Изменения, выполненные в админ-панели GAGARIN или Minina, сохраняются в общей базе и отображаются в обоих магазинах после обновления страницы.

## Вход в админку

Используется существующий аккаунт администратора GAGARIN PARFUM. Входите своим обычным email и паролем Supabase Authentication. Пароль хранится только у владельца и вводится в форму входа; **он нигде не записан в GitHub и не встроен в код**.

## Раздельные настройки магазинов

Файл `store-config.js` содержит название и контакты Minina, а также публичные параметры подключения к общей базе. Адрес, ссылка на карту и Telegram для заказов оставлены пустыми до получения точных данных.

Обратите внимание: заказы из двух витрин должны направляться в разные Telegram-аккаунты. Каталог общий, но адрес и канал приёма заказов — отдельные для каждого магазина.

## Фотографии

Используется общий bucket `product-images`. Загруженные через любую из двух админок фотографии доступны обеим витринам. Рекомендуемый формат — вертикальный 3:4, 1200 × 1600 px. Админка принимает JPG/JPEG, PNG и WebP, оптимизирует длинную сторону до 1600 px и сохраняет WebP до 5 МБ.

## Важно

- Не создавайте вторую базу Supabase для Minina.
- Не запускайте SQL со схемой отдельной базы: она не нужна, таблицы и bucket уже общие.
- Не публикуйте Supabase Secret/service_role key или пароль.
- Публичные настройки в `store-config.js` содержат только URL, Publishable key и ID администратора; доступ к изменению данных ограничивается RLS-политиками общей базы.


## Telegram Minina

- Бот Mini App: [@by_Minina_bot](https://t.me/by_Minina_bot)
- Получатель заказов: [@mr11_mr](https://t.me/mr11_mr)
- URL Mini App для установки в меню бота: https://vadimskobenko-collab.github.io/Perfume-by-Minina/
