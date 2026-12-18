// Конфигурация Supabase для отдельного магазина Minina.
// Заполняется из безопасных публичных значений в store-config.js.
(function () {
  const config = window.MININA_STORE || {};
  window.MININA_SUPABASE_URL = String(config.supabaseUrl || '').trim();
  window.MININA_SUPABASE_PUBLISHABLE_KEY = String(config.supabasePublishableKey || '').trim();
})();
