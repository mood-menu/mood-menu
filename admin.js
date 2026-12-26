let D;
const db = live ? supabase.createClient(CFG.url, CFG.key) : null;

async function start() {
  if (live && !(await db.auth.getSession()).data.session) {
    $("#app").innerHTML =
      '<h3>دخول المدير</h3><input id="em" type="email" placeholder="الإيميل"> <input id="pw" type="password" placeholder="الباسورد"> <button data-a="login">دخول</button><p id="msg"></p>';
    return;
  }

  try {
    D = await loadMenu();
    draw();
  } catch (e) {
    $("#app").innerHTML = `<p role="alert">تعذر تحميل المنيو: ${esc(e.message)}. لم يتم تحميل بيانات افتراضية لتجنب حفظها فوق بياناتك.</p>`;
  }
}

const tools = (path, o) =>
  `<input class="n" data-f="${path}.${"n" in o ? "n" : "name"}" value="${esc(o.n ?? o.name)}"><input type="number" min="0" data-f="${path}.${"p" in o ? "p" : "price"}" value="${+(o.p ?? o.price)}">
<label><input type="checkbox" data-f="${path}.off" ${o.off ? "" : "checked"}>متاح</label>${o.img ? `<img src="${esc(o.img)}" alt=""><button class="lite" data-a="noimg" data-path="${path}">شيل الصورة</button>` : ""}<input type="file" accept="image/*" data-img="${path}">
<details><summary>الإضافات المسموحة</summary>${D.extras.map(([n]) => `<label><input type="checkbox" data-x="${path}" value="${esc(n)}" ${(o.x || []).includes(n) ? "checked" : ""}>${esc(n)}</label>`).join("")}</details>`;

const get = (p) => p.split(".").reduce((o, k) => o[k], D);

function draw() {
  const y = scrollY;

  $("#app").innerHTML = `<h2>لوحة تحكم مود</h2>${live ? "" : '<p><b>وضع تجربة:</b> الحفظ على الجهاز ده بس لحد ما تربط Supabase.</p>'}
<p><button class="lite" data-a="import">استيراد المنيو بالكامل من ملف البيانات</button></p><p id="status" role="status"></p>
<h3>صور الواجهة</h3><div class="box">${D.top.map((t, k) => `<div class="row">${tools("top." + k, t)}<input data-f="top.${k}.mood" value="${esc(t.mood)}"><input type="color" data-f="top.${k}.color" value="${esc(t.color)}"></div>`).join("")}</div>
<h3>أسعار الإكسترا</h3><div class="box">${D.extras.map(([n, p], k) => `<div class="row"><span class="n">${esc(n)}</span><input type="number" min="0" data-f="extras.${k}.1" value="${+p}"></div>`).join("")}</div>
${D.cats.map((c, a) => `<h3>${esc(c.name)}</h3><div class="box"><div class="row">اسم القسم <input class="n" data-f="cats.${a}.name" value="${esc(c.name)}"></div>${c.items.map((i, b) => `<div class="row">${tools(`cats.${a}.items.${b}`, i)}<button class="lite" data-a="up" data-c="${a}" data-i="${b}">▲ طلّعه</button><button class="red" data-a="del" data-c="${a}" data-i="${b}">حذف</button></div>`).join("")}<div class="row"><button data-a="add" data-c="${a}">+ صنف جديد</button></div></div>`).join("")}
<p><button class="lite" data-a="cat">+ قسم جديد</button></p><button class="bar" data-a="save">حفظ التعديلات</button>`;

  scrollTo(0, y);
}

async function saveMenu() {
  if (live) {
    const save = () =>
      db.from("menu").upsert({ id: 1, data: D }).select();
    let result = await save();
    let { data, error } = result;

    if (error && (result.status === 401 || error.status === 401)) {
      const refreshed = await db.auth.refreshSession();
      if (refreshed.error || !refreshed.data.session) {
        const signedOut = await db.auth.signOut();
        if (signedOut.error) {
          throw Error(`انتهت الجلسة وتعذر تسجيل الخروج: ${signedOut.error.message}`);
        }

        const expired = Error("انتهت جلسة المدير. سجل الدخول مرة أخرى.");
        expired.authExpired = true;
        throw expired;
      }

      result = await save();
      ({ data, error } = result);
    }

    if (error) throw error;
    if (!data.length) throw Error("لم يتم حفظ المنيو في قاعدة البيانات");
  } else {
    localStorage.setItem("mood", JSON.stringify(D));
  }
}

addEventListener("change", async (e) => {
  const t = e.target;
  const d = t.dataset;

  if (d.f) {
    const k = d.f.split(".");
    const last = k.pop();
    get(k.join("."))[last] =
      last === "off" ? !t.checked : t.type === "number" ? +t.value : t.value;
  } else if (d.x) {
    const o = get(d.x);
    o.x = (o.x || []).filter((n) => n !== t.value);
    if (t.checked) o.x.push(t.value);
  } else if (d.img && t.files[0]) {
    const f = await shrink(t.files[0]);

    if (live) {
      const name = Date.now() + "." + f.name.split(".").pop();
      const { error } = await db.storage.from("images").upload(name, f);
      if (error) return alert(error.message);

      get(d.img).img = db.storage.from("images").getPublicUrl(name).data.publicUrl;
      draw();
    } else {
      const r = new FileReader();
      r.onload = () => {
        get(d.img).img = r.result;
        draw();
      };
      r.readAsDataURL(f);
    }
  }
});

addEventListener("click", async (e) => {
  const b = e.target.closest("[data-a]");
  if (!b) return;

  const { a, c, i, path } = b.dataset;

  if (a === "login") {
    const { error } = await db.auth.signInWithPassword({
      email: $("#em").value,
      password: $("#pw").value,
    });

    return error ? ($("#msg").textContent = "بيانات غلط") : start();
  }

  if (a === "save") {
    try {
      await saveMenu();
      $("#status").textContent = "اتحفظت التعديلات ✓";
    } catch (x) {
      if (x.authExpired) {
        await start();
        $("#msg").textContent = x.message;
      } else {
        $("#status").textContent = `فشل الحفظ: ${x.message || x}`;
      }
    }

    return;
  }

  if (a === "import") {
    if (!confirm("سيتم استبدال المنيو الحالي بالكامل بالبيانات الموجودة في data.js. هل تريد المتابعة؟")) return;

    D = structuredClone(DEFAULT);
    draw();
    try {
      await saveMenu();
      $("#status").textContent = "تم استيراد المنيو بالكامل وحفظه ✓";
    } catch (x) {
      $("#status").textContent = `تم تحميل بيانات الملف لكن فشل حفظها: ${x.message || x}`;
    }
    return;
  }

  if (a === "up" && +i > 0) {
    const l = D.cats[c].items;
    [l[i - 1], l[+i]] = [l[+i], l[i - 1]];
  }

  if (a === "noimg") get(path).img = "";

  if (a === "del") {
    if (b.textContent !== "تأكيد الحذف") {
      b.textContent = "تأكيد الحذف";
      return;
    }

    D.cats[c].items.splice(i, 1);
  }

  if (a === "add") {
    D.cats[c].items.push({
      id: Date.now(),
      n: "صنف جديد",
      p: 0,
      img: "",
      off: false,
      x: [],
    });
  }

  if (a === "cat") D.cats.push({ name: "قسم جديد", items: [] });

  draw();
});

start();

// تصغير الصورة قبل الرفع بنفس مقاس باقي الصور
async function shrink(file) {
  const im = await createImageBitmap(file);
  const c = document.createElement("canvas");
  c.width = 400;
  c.height = 533;
  const s = Math.max(400 / im.width, 533 / im.height);
  c.getContext("2d").drawImage(im, (400 - im.width * s) / 2, (533 - im.height * s) / 2, im.width * s, im.height * s);
  const blob = await new Promise((r) => c.toBlob(r, "image/webp", 0.7));
  return new File([blob], "photo." + blob.type.split("/")[1], { type: blob.type });
}
