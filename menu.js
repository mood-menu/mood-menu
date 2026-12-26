const fig = (i) =>
  `<article class="product ${i.off ? "off" : ""}"><span class="product-image">${i.img ? `<img src="${esc(i.img)}" alt="" width="400" height="533" fetchpriority="low" decoding="async">` : "<span>الصورة قريبًا</span>"}</span><span class="product-copy"><span>${esc(i.n)}</span><b>${+i.p} ج</b>${i.off ? "<small>مش متاح</small>" : ""}</span></article>`;

loadMenu()
  .then((d) => {
    $("#top").innerHTML = d.top
      .map((t) => `<section class="s" style="--c:${esc(t.color)}"><b>${esc(t.mood)}</b>${t.img ? `<img src="${esc(t.img)}" alt="" loading="lazy" decoding="async">` : ""}<h2>${esc(t.name)}</h2><p>${+t.price} جنيه</p>${t.off ? "<p>مش متاح دلوقتي</p>" : ""}</section>`)
      .join("");

    $("nav").innerHTML = d.cats
      .map((c, k) => `<a href="#k${k}">${esc(c.name)}</a>`)
      .join("");

    $("#list").innerHTML =
      d.cats
        .map(
          (c, k) =>
            `<h3 id="k${k}">${esc(c.name)}</h3><div class="fg">${c.items.map(fig).join("")}</div>`,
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

const visits = $("#visits");
recordVisit()
  .then((count) => {
    visits.textContent = `عدد زيارات المنيو: ${count}`;
  })
  .catch((e) => {
    console.error(e);
    visits.textContent = "عداد الزيارات غير متاح حاليًا.";
  });
