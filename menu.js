let D;
const items = {};
const cart = {};
let cur;
const dl = $("dialog");

const row = (i) =>
  `<div class="it ${i.off ? "off" : ""}">${i.img ? `<img src="${esc(i.img)}" alt="" loading="lazy">` : ""}<span>${esc(i.n)}</span><b>${+i.p} ج</b>${i.off ? "<small>مش متاح</small>" : `<button class="add" data-id="${i.id}" aria-label="ضيف">+</button>`}</div>`;

const fig = (i) =>
  `<figure class="${i.off ? "off" : ""}"><img src="${esc(i.img)}" alt="" loading="lazy"><figcaption>${esc(i.n)}<b>${+i.p} ج</b></figcaption>${i.off ? "<small>مش متاح</small>" : `<button class="add" data-id="${i.id}" aria-label="ضيف">+</button>`}</figure>`;

loadMenu()
  .then((d) => {
    D = d;

    $("#top").innerHTML = d.top
      .map((t, k) => {
        items["t" + k] = {
          id: "t" + k,
          full: t.name,
          p: t.price,
          x: t.x || [],
        };

        return `<section class="s" style="--c:${esc(t.color)}"><b>${esc(t.mood)}</b>${t.img ? `<img src="${esc(t.img)}" alt="">` : ""}<h2>${esc(t.name)}</h2><p>${+t.price} جنيه</p>${t.off ? "<p>مش متاح دلوقتي</p>" : `<button data-id="t${k}">+ ضيف لطلبك</button>`}</section>`;
      })
      .join("");

    d.cats.forEach((c) =>
      c.items.forEach((i) => {
        items[i.id] = { ...i, full: c.name + ": " + i.n };
      }),
    );

    $("nav").innerHTML = d.cats
      .map((c, k) => `<a href="#k${k}">${esc(c.name)}</a>`)
      .join("");

    $("#list").innerHTML =
      d.cats
        .map(
          (c, k) =>
            `<h3 id="k${k}">${esc(c.name)}</h3>${c.items.some((i) => i.img) ? `<div class="fg">${c.items.filter((i) => i.img).map(fig).join("")}</div>` : ""}<div class="box">${c.items.filter((i) => !i.img).map(row).join("")}</div>`,
        )
        .join("") +
      `<h3>الإكسترا</h3><div class="box">${d.extras.map(([n, p]) => `<div class="it"><span>${esc(n)}</span><b>${+p} ج</b></div>`).join("")}</div>`;

    scroll();
  })
  .catch((e) => {
    $("#list").innerHTML = `<div class="box" role="alert">تعذر تحميل المنيو: ${esc(e.message)}. حاول تحديث الصفحة.</div>`;
  });

function scroll() {
  document.querySelectorAll(".s").forEach((s) =>
    s.style.setProperty(
      "--p",
      Math.min(1, Math.max(0, 1 - s.getBoundingClientRect().top / innerHeight)),
    ),
  );
}

addEventListener("scroll", scroll, { passive: true });

function put(n, p) {
  (cart[n] ??= { q: 0, p }).q++;
  draw();
}

function draw() {
  const e = Object.entries(cart);
  const c = e.reduce((a, [, v]) => a + v.q, 0);
  const t = e.reduce((a, [, v]) => a + v.q * v.p, 0);

  $(".bar").hidden = !c;
  $(".bar").textContent = `طلبك (${c}) · ${t} جنيه`;

  return { e, c, t };
}

function show() {
  const { e, t } = draw();

  dl.innerHTML = `<h4>طلبك (ورّي الشاشة للويتر)</h4>${e
    .map(
      ([n, v]) =>
        `<div class="it"><span>${v.q} × ${esc(n)}</span><b>${v.q * v.p} ج</b><button class="add" data-r="${esc(n)}">−</button></div>`,
    )
    .join("")}<h4>الإجمالي: ${t} جنيه</h4><button data-x="1">رجوع</button>`;

  if (!dl.open) dl.showModal();
}

addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;

  const d = b.dataset;

  if (d.id) {
    cur = items[d.id];
    const list = D.extras.filter(([n]) => cur.x.includes(n));
    if (!list.length) return put(cur.full, +cur.p);

    dl.innerHTML = `<h4>تحب تزود على ${esc(cur.full)}؟</h4>${list
      .map(
        ([n, p]) =>
          `<label><input type="checkbox" value="${esc(n)}" data-p="${+p}"><span>${esc(n)}</span><b>+${+p} ج</b></label>`,
      )
      .join("")}<button data-ok="1">ضيف للطلب</button> <button data-skip="1">تخطي</button>`;
    dl.showModal();
  } else if (d.ok || d.skip) {
    const s = d.ok ? [...dl.querySelectorAll("input:checked")] : [];
    put(
      cur.full + s.map((i) => " + " + i.value).join(""),
      +cur.p + s.reduce((a, i) => a + +i.dataset.p, 0),
    );
    dl.close();
  } else if (d.r) {
    if (!--cart[d.r].q) delete cart[d.r];
    draw().c ? show() : dl.close();
  } else if (d.x) {
    dl.close();
  } else if (b.classList.contains("bar")) {
    show();
  }
});
