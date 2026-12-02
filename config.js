/* config.js - горим сонгох файл.

   ТУРШИЛТЫН горим (анхдагч): доорх хоёр утгыг хоосон үлдээвэл бүх өгөгдөл зөвхөн
   энэ хөтөчийн localStorage-д хадгалагдана. Олон хүн нэг өгөгдөл хараад ажиллахгүй.

   БОДИТ горим: Supabase төсөл үүсгээд (SETUP.md-г үз) Project URL болон
   "anon public" key-г оруулна. anon key нь нийтэд харагдахад аюулгүй (эрхийг database-ийн
   Row Level Security хамгаална). Харин "service_role" key-г ХЭЗЭЭ Ч энд бүү оруул. */
window.APP_CONFIG = {
  supabaseUrl: "https://iyhwzknlqhjpdejaksoe.supabase.co",
  supabaseKey: "sb_publishable_5Xh3Stqw5VMA7LjxIDIaKw_z1H1kQOX"   // publishable (anon) key, нийтэд харагдахад аюулгүй
};

// Supabase горимд л сангаа ачаална (core.js-ээс өмнө, дарааллаар)
if (window.APP_CONFIG.supabaseUrl && window.APP_CONFIG.supabaseKey) {
  document.write('<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"><\/script>');
}
