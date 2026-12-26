const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const live = !!(window.CFG && CFG.url && CFG.key);
const MENU_CACHE_KEY = "mood:menu-cache:v1";
const MENU_CACHE_TTL = 60 * 60 * 1000;
window.menuWarning = "";

function readMenuCache(allowExpired = false) {
  try {
    const stored = localStorage.getItem(MENU_CACHE_KEY);
    if (!stored) return null;

    const cached = JSON.parse(stored);
    const age = Date.now() - cached.savedAt;
    if (
      age >= 0 &&
      (allowExpired || age < MENU_CACHE_TTL) &&
      Array.isArray(cached.data?.top) &&
      Array.isArray(cached.data?.cats) &&
      Array.isArray(cached.data?.extras)
    ) {
      return cached.data;
    }
  } catch (e) {
    console.warn("تعذر قراءة نسخة المنيو المحفوظة، سيتم جلبها من Supabase.", e);
  }

  return null;
}

function cacheMenu(data) {
  try {
    localStorage.setItem(
      MENU_CACHE_KEY,
      JSON.stringify({ savedAt: Date.now(), data }),
    );
  } catch (e) {
    console.warn("تعذر حفظ نسخة المنيو على الجهاز؛ قد يتكرر طلب Supabase.", e);
  }
}

async function loadMenu({ fresh = false } = {}) {
  window.menuWarning = "";

  if (live) {
    if (!fresh) {
      const cached = readMenuCache();
      if (cached) return cached;
    }

    const controller = new AbortController();
    const requestTimeout = setTimeout(() => controller.abort(), 8000);

    try {
      const response = await fetch(
        CFG.url + "/rest/v1/menu?id=eq.1&select=data",
        {
          headers: {
            apikey: CFG.key,
            Authorization: `Bearer ${CFG.key}`,
          },
          cache: "no-store",
          signal: controller.signal,
        },
      );

      if (!response.ok) {
        throw Error(`تعذر تحميل المنيو (HTTP ${response.status})`);
      }

      const menu = await response.json();
      if (menu[0]) {
        cacheMenu(menu[0].data);
        return menu[0].data;
      }
    } catch (e) {
      if (fresh) throw e;

      const cached = readMenuCache(true);
      if (cached) {
        window.menuWarning =
          "تعذر الاتصال بـSupabase؛ المعروض آخر نسخة محفوظة وقد لا تشمل أحدث التعديلات.";
        console.warn("تعذر الاتصال بـSupabase؛ سيتم عرض آخر نسخة محفوظة.", e);
        return cached;
      }

      if (window.DEFAULT) {
        window.menuWarning =
          "تعذر الاتصال بـSupabase ولا توجد نسخة محفوظة؛ المعروض نسخة المنيو الأساسية وقد تختلف عن الأسعار الحالية.";
        console.warn("تعذر الاتصال بـSupabase؛ سيتم عرض المنيو الأساسية.", e);
        return structuredClone(DEFAULT);
      }

      throw e;
    } finally {
      clearTimeout(requestTimeout);
    }
  } else {
    const savedMenu = localStorage.getItem("mood");
    if (savedMenu) return JSON.parse(savedMenu);
  }

  return structuredClone(DEFAULT);
}
