(() => {
  const panel = document.querySelector("[data-filter]");
  if (!panel) return;
  const form = panel.querySelector("form");
  const groups = [...document.querySelectorAll("[data-group]")];
  const empty = document.querySelector("[data-empty]");
  const result = panel.querySelector("[data-format]");
  const fold = value => value.toLowerCase().normalize("NFD")
    .replace(/\p{M}/gu, "").replace(/đ/g, "d").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const indexed = groups.map(group => ({
    group,
    cards: [...group.querySelectorAll("[data-lesson]")].map(card => ({
      card, text: fold(card.dataset.search), topics: card.dataset.topics.split(" ")
    }))
  }));
  function refresh() {
    const values = new FormData(form);
    const tokens = fold(values.get("q") || "").split(" ").filter(Boolean);
    const product = values.get("software");
    const level = values.get("level");
    const topic = values.get("topic");
    let total = 0;
    for (const {group, cards} of indexed) {
      let shown = 0;
      for (const {card, text, topics} of cards) {
        const visible = (!product || card.dataset.product === product)
          && (!level || card.dataset.level === level)
          && (!topic || topics.includes(topic))
          && tokens.every(token => text.includes(token));
        card.hidden = !visible;
        if (visible) shown++;
      }
      group.hidden = shown === 0;
      group.querySelector("[data-count]").textContent = shown;
      total += shown;
    }
    result.textContent = result.dataset.format.replace("{count}", String(total));
    empty.hidden = total !== 0;
  }
  form.addEventListener("submit", event => event.preventDefault());
  form.addEventListener("input", refresh);
  form.addEventListener("change", refresh);
  form.addEventListener("reset", () => requestAnimationFrame(refresh));
  for (const jump of document.querySelectorAll(".library-jumps a")) {
    jump.addEventListener("click", () => {
      const group = document.getElementById(jump.hash.slice(1));
      if (group?.hidden) {
        form.reset();
        refresh();
      }
    });
  }
  panel.hidden = false;
  refresh();
})();
