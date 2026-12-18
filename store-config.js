// Публичные настройки Perfume by Minina.
// Каталог и фотографии используют ту же базу Supabase, что и GAGARIN PARFUM.
// Никогда не добавляйте сюда пароль, Supabase Secret key или service_role key.
window.MININA_STORE = {
  displayName: 'Perfume by Minina',
  brandName: 'PERFUME BY MININA',
  heroKicker: 'MININA · COLLECTION',

  // Контакты Минниной витрины — заполним отдельно.
  address: '',
  addressUrl: '',
  botUsername: 'by_Minina_bot', // Telegram-бот, который запускает Mini App
  orderTelegramUsername: 'mr11_mr', // Получатель заказов, без символа @

  // Общая база GAGARIN PARFUM + PERFUME BY MININA.
  supabaseUrl: 'https://lsfvqgbcgykyyrdbgdtn.supabase.co',
  supabasePublishableKey: 'sb_publishable_S5pCoXPFy-du30YsyJljHA_AnrGP1cO',
  adminUserId: '790e859f-04ee-414c-8743-f32fa3c7f532',

  storageBucket: 'product-images'
};
