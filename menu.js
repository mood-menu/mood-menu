const loadImage = (img) => {
  img.addEventListener(
    "error",
    () => {
      const fallback = document.createElement("span");
      fallback.className = "image-unavailable";
      fallback.textContent = "الصورة غير متاحة الآن";
      img.replaceWith(fallback);
    },
    { once: true },
  );
  img.src = img.dataset.src;
  img.removeAttribute("data-src");
};
const viewportObserver =
  "IntersectionObserver" in window
    ? new IntersectionObserver(
        (entries, observer) =>
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;

            const target = entry.target;
            if (target.matches("img[data-src]")) {
              loadImage(target);
            } else {
              target.classList.add("is-visible");
            }
            observer.unobserve(entry.target);
          }),
        { rootMargin: "100px 0px" },
      )
    : null;

const fig = (i) =>
  `<figure class="product ${i.off ? "off" : ""}"><div class="product-image">${i.img ? `<img data-src="${esc(i.img)}" alt="${esc(i.n)}" loading="lazy" decoding="async">` : "<span>الصورة قريبًا</span>"}</div><figcaption><span>${esc(i.n)}</span><b>${+i.p} ج</b></figcaption>${i.off ? "<small>مش متاح</small>" : ""}</figure>`;

loadMenu()
  .then((d) => {
    $("#top").innerHTML = d.top
      .map((t) => `<section class="s" style="--c:${esc(t.color)}"><b>${esc(t.mood)}</b>${t.img ? `<img data-src="${esc(t.img)}" alt="${esc(t.name)}" loading="lazy" decoding="async">` : ""}<h2>${esc(t.name)}</h2><p>${+t.price} جنيه</p>${t.off ? "<p>مش متاح دلوقتي</p>" : ""}</section>`)
      .join("");
    scroll();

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

    if (window.menuWarning) {
      const notice = document.createElement("p");
      notice.className = "menu-status";
      notice.setAttribute("role", "status");
      notice.textContent = window.menuWarning;
      $("#list").prepend(notice);
    }

    const deferredImages = document.querySelectorAll("img[data-src]");
    const productCards = document.querySelectorAll(".product");
    if (viewportObserver) {
      deferredImages.forEach((img) => viewportObserver.observe(img));
      productCards.forEach((card) => viewportObserver.observe(card));
    } else {
      deferredImages.forEach(loadImage);
      productCards.forEach((card) => card.classList.add("is-visible"));
    }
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
