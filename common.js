const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const live = !!(window.CFG && CFG.url && CFG.key);

async function loadMenu() {
  if (live) {
    const response = await fetch(
      CFG.url + "/rest/v1/menu?id=eq.1&select=data",
      {
        headers: {
          apikey: CFG.key,
          Authorization: `Bearer ${CFG.key}`,
        },
        cache: "no-store",
      },
    );

    if (!response.ok) {
      throw Error(`تعذر تحميل المنيو (HTTP ${response.status})`);
    }

    const menu = await response.json();
    if (menu[0]) return menu[0].data;
  } else {
    const savedMenu = localStorage.getItem("mood");
    if (savedMenu) return JSON.parse(savedMenu);
  }

  return structuredClone(DEFAULT);
}

async function recordVisit() {
  if (!live) {
    throw Error("عداد الزيارات يحتاج إعداد Supabase.");
  }

  const response = await fetch(CFG.url + "/rest/v1/rpc/increment_visits", {
    method: "POST",
    headers: {
      apikey: CFG.key,
      Authorization: `Bearer ${CFG.key}`,
      "Content-Type": "application/json",
    },
    body: "{}",
    cache: "no-store",
  });

  if (!response.ok) {
    throw Error(`تعذر تحديث عداد الزيارات (HTTP ${response.status})`);
  }

  const visits = await response.json();
  if (!Number.isSafeInteger(visits) || visits < 1) {
    throw Error("استجابة عداد الزيارات غير صالحة.");
  }

  return visits;
}
