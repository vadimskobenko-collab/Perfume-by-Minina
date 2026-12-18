// Публичные настройки магазина Perfume by Minina.
// Этот файл виден посетителям сайта. Не добавляйте сюда пароль, service_role или secret key.
window.MININA_STORE = {
  displayName: 'Perfume by Minina',
  brandName: 'PERFUME BY MININA',
  heroKicker: 'MININA · COLLECTION',

  // Заполнить после получения данных магазина.
  address: '',
  addressUrl: '',
  orderTelegramUsername: '', // username чата/аккаунта для заказов, без символа @

  // Supabase отдельного магазина Minina — НЕ используйте проект Gagarin Parfum.
  supabaseUrl: '',
  supabasePublishableKey: '', // только Publishable/anon key, НЕ secret/service_role
  adminUserId: '', // UUID пользователя, созданного в Supabase Authentication

  storageBucket: 'product-images'
};
