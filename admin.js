let D;
const db = live ? supabase.createClient(CFG.url, CFG.key) : null;

async function start() {
  if (live && !(await db.auth.getSession()).data.session) {
    $("#app").innerHTML =
      '<h3>دخول المدير</h3><input id="em" type="email" placeholder="الإيميل"> <input id="pw" type="password" placeholder="الباسورد"> <button data-a="login">دخول</button><p id="msg"></p>';
    return;
  }

  try {
    D = await loadMenu({ fresh: true });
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
<h3>صور الواجهة</h3><div class="box">${D.top.map((t, k) => `<div class="row">${tools("top." + k, t)}<input data-f="top.${k}.mood" value="${esc(t.mood)}"><input type="color" data-f="top.${k}.color" value="${esc(t.color)}"></div>`).join("")}</div>
<h3>أسعار الإكسترا</h3><div class="box">${D.extras.map(([n, p], k) => `<div class="row"><span class="n">${esc(n)}</span><input type="number" min="0" data-f="extras.${k}.1" value="${+p}"></div>`).join("")}</div>
${D.cats.map((c, a) => `<h3>${esc(c.name)}</h3><div class="box">${c.items.map((i, b) => `<div class="row">${tools(`cats.${a}.items.${b}`, i)}<button class="red" data-a="del" data-c="${a}" data-i="${b}">حذف</button></div>`).join("")}<div class="row"><button data-a="add" data-c="${a}">+ صنف جديد</button></div></div>`).join("")}
<p><button class="lite" data-a="cat">+ قسم جديد</button></p><button class="bar" data-a="save">حفظ التعديلات</button>`;

  scrollTo(0, y);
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
    const f = t.files[0];

    try {
      if (!f.type.startsWith("image/")) throw Error("اختار ملف صورة.");
      if (f.size > 15 * 1024 * 1024)
        throw Error("حجم الصورة أكبر من 15 ميجابايت.");

      const image = await createImageBitmap(f);
      const scale = Math.min(1, 900 / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      const context = canvas.getContext("2d");
      if (!context) throw Error("المتصفح لم يتمكن من تجهيز الصورة.");
      context.imageSmoothingQuality = "high";
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      image.close();

      const compressed = await new Promise((resolve, reject) =>
        canvas.toBlob(
          (blob) =>
            blob
              ? resolve(blob)
              : reject(Error("فشل ضغط الصورة. جرّب صورة بصيغة مختلفة.")),
          "image/webp",
          0.82,
        ),
      );

      if (live) {
        const parts = d.img.split(".");
        const target = get(d.img);
        const name =
          parts[0] === "top"
            ? `top/${parts[1]}`
            : `products/${parts[1]}-${target.id}`;
        const { error } = await db.storage
          .from("images")
          .upload(name, compressed, {
            contentType: compressed.type,
            upsert: true,
          });
        if (error) throw Error(error.message);

        get(d.img).img = db.storage.from("images").getPublicUrl(name).data.publicUrl;
      } else {
        get(d.img).img = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(Error("فشل قراءة الصورة."));
          reader.readAsDataURL(compressed);
        });
      }

      draw();
    } catch (e) {
      alert(`تعذر تجهيز أو رفع الصورة: ${e.message}`);
    } finally {
      t.value = "";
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
      if (live) {
        const { data, error } = await db
          .from("menu")
          .upsert({ id: 1, data: D })
          .select();
        if (error || !data.length) throw 0;
        cacheMenu(D);
      } else {
        localStorage.setItem("mood", JSON.stringify(D));
      }

      b.textContent = "اتحفظ ✓";
    } catch (x) {
      b.textContent = "الحفظ فشل، جرّب تاني";
    }

    return;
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
