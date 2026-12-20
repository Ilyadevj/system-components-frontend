import { fetch as http } from "@tauri-apps/plugin-http";
import { configureStore, createSlice } from "@reduxjs/toolkit";
const base = import.meta.env.VITE_GUEST_API || "http://192.168.1.27:8080";
const request = window.__TAURI_INTERNALS__ ? http : window.fetch.bind(window);
const cache = createSlice({
  name: "clip",
  initialState: {},
  reducers: {
    add(state, { payload }) {
      state[payload.text] = payload.vector;
    },
  },
});
const store = configureStore({ reducer: cache.reducer });
const $ = (s) => document.querySelector(s);
const status = $("#status"),
  main = $("main");
let page = 1,
  revision = 0,
  models;
const topK = 5,
  threshold = 0.26;
async function init() {
  const t = await import("@huggingface/transformers");
  t.env.allowLocalModels = false;
  t.env.backends.onnx.wasm.numThreads = 1;
  const id = "Xenova/clip-vit-base-patch32";
  const [processor, tokenizer, vision, text] = await Promise.all(
    [
      t.AutoProcessor,
      t.AutoTokenizer,
      t.CLIPVisionModelWithProjection,
      t.CLIPTextModelWithProjection,
    ].map((cls) => cls.from_pretrained(id, { dtype: "q8" })),
  );
  return { processor, tokenizer, vision, text, RawImage: t.RawImage };
}
async function rank(file, cards) {
  const { processor, tokenizer, vision, text, RawImage } = await (models ??=
    init());
  const image = await vision(await processor(await RawImage.fromBlob(file)));
  const v = image.image_embeds.normalize(2, -1).data;
  for (const c of cards) {
    if (!Object.hasOwn(store.getState(), c.english)) {
      const result = await text(tokenizer(c.english, { truncation: true }));
      store.dispatch(
        cache.actions.add({
          text: c.english,
          vector: Array.from(result.text_embeds.normalize(2, -1).data),
        }),
      );
    }
    c.score = store.getState()[c.english].reduce((s, x, i) => s + x * v[i], 0);
  }
  return cards
    .sort((a, b) => b.score - a.score)
    .filter((c) => c.score >= threshold)
    .slice(0, topK);
}
function show(cards, detail = false) {
  $("#forward").hidden = !detail;
  if (detail) position = cardsSaved.indexOf(cards[0]);
  main.replaceChildren();
  main.id = detail ? "detail" : "list";
  $("#pager").style.display =
    detail || $("#photo").files.length ? "none" : "flex";
  for (const c of cards) {
    const box = document.createElement("article");
    box.innerHTML = "<img><h3></h3><p></p><p></p><button></button>";
    const img = box.querySelector("img");
    img.src = new URL(
      c.image_url.replace(
        /^http:\/\/(localhost|127\.0\.0\.1):9000/,
        base.replace(":8080", ":9000"),
      ),
      base,
    );
    img.onerror = () => {
      img.onerror = null;
      img.src = base + "/static/img/defaulticon.png";
    };
    box.querySelector("h3").textContent = c.name;
    box.querySelector("p").textContent =
      c.grouping +
      " · Приоритет " +
      c.priority +
      (c.score ? " · " + c.score.toFixed(3) : "");
    if (detail)
      box.querySelectorAll("p")[1].textContent =
        c.description + " " + c.english;
    const b = box.querySelector("button");
    b.textContent = detail ? "К списку" : "Подробнее";
    b.onclick = () => (detail ? show(cardsSaved) : show([c], true));
    main.append(box);
  }
}
let cardsSaved = [],
  position = 0;
$("#grid").onclick = () => show(cardsSaved);
$("#feed").onclick = () => {
  if (cardsSaved.length) show([cardsSaved[0]], true);
};
$("#forward").onclick = () => {
  if (cardsSaved.length)
    show([cardsSaved[(position + 1) % cardsSaved.length]], true);
};
async function load(file) {
  const rev = ++revision;
  status.textContent = file
    ? "Поиск CLIP. При первом запуске загружается модель…"
    : "Загрузка…";
  main.replaceChildren();
  try {
    let data = [],
      n = file ? 1 : page;
    while (true) {
      const params = new URLSearchParams({
        page: String(n++),
        grouping: $("#group").value,
        captions: String(!!file),
      });
      const r = await request(base + "/api/system-components?" + params);
      if (!r.ok) throw Error("HTTP " + r.status);
      const part = await r.json();
      data.push(...part);
      if (!file || part.length < 100) break;
    }
    if (file) data = await rank(file, data);
    if (rev !== revision) return;
    cardsSaved = data;
    status.textContent =
      (file ? "Совпадений: " + data.length : "Страница " + page) + " · " + base;
    $("#prev").disabled = page === 1;
    $("#next").disabled = data.length < 12;
    show(data);
  } catch (e) {
    if (rev === revision) {
      models = undefined;
      status.textContent = String(e);
    }
  }
}
$("#prev").onclick = () => {
  page--;
  load();
};
$("#next").onclick = () => {
  page++;
  load();
};
$("#group").onchange = $("#reload").onclick = () => {
  page = 1;
  $("#photo").value = "";
  load();
};
$("#photo").onchange = (e) => load(e.target.files[0]);
load();
