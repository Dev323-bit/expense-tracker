// Data stays in memory only
let expenses = [], deleted = [], nextId = 1, unsaved = false;
const $ = (id) => document.getElementById(id);
const money = (p) => "₹" + (p / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const now = new Date();
const today = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const sum = (list) => list.reduce((s, e) => s + e.paise, 0);

function react(mood, text) {
  $("face").setAttribute("class", "idle");
  void $("face").getBoundingClientRect(); // restart animation
  $("face").setAttribute("class", mood);
  $("say").textContent = text;
}

function render() {
  const day = sum(expenses.filter((e) => e.date === today));
  $("today").textContent = money(day);
  $("today").className = day > $("budget").value * 100 ? "over" : "";
  $("month").textContent = money(sum(expenses.filter((e) => e.date.startsWith(today.slice(0, 7)))));

  const q = $("search").value.toLowerCase();
  const shown = expenses.filter((e) => `${e.title} ${e.category}`.toLowerCase().includes(q));
  const dates = [...new Set(shown.map((e) => e.date))].sort().reverse();

  $("list").replaceChildren(...dates.flatMap((date) => {
    const items = shown.filter((e) => e.date === date);
    const head = document.createElement("h2");
    head.append(new Text(date), new Text(money(sum(items))));
    return [head, ...items.map((e) => {
      const row = document.createElement("div");
      row.className = "item";
      for (const text of [`${e.category.split(" ")[0]} ${e.title}`, money(e.paise)]) {
        const span = document.createElement("span");
        span.textContent = text;
        row.append(span);
      }
      const del = document.createElement("button");
      del.textContent = "Delete";
      del.onclick = () => {
        deleted.push(e);
        expenses = expenses.filter((x) => x !== e);
        unsaved = true;
        render();
      };
      row.append(del);
      return row;
    })];
  }));
}

function add(title, amount, category, date) {
  const paise = Math.round(amount * 100);
  if (!title || !(paise > 0)) return react("worried", "Enter a name and an amount.");
  expenses.push({ id: nextId++, title, paise, category, date });
  unsaved = true;
  const day = sum(expenses.filter((e) => e.date === date));
  if (paise >= 100000) react("shocked", `WHAAAT?! ${money(paise)}?!`);
  else if (day > $("budget").value * 100) react("broke", "Budget crossed! My wallet is crying.");
  else if (paise >= 20000) react("worried", "Hmm, that's a bit pricey...");
  else react("happy", "Nice, small spend!");
  render();
}

$("form").onsubmit = (e) => {
  e.preventDefault();
  add($("title").value.trim(), Number($("amount").value), $("category").value, $("date").value);
  $("title").value = $("amount").value = "";
};
$("quick").onclick = ({ target: { dataset: d } }) => d.t && add(d.t, Number(d.a), d.c, today);
$("undo").onclick = () => {
  if (!deleted.length) return;
  expenses.push(deleted.pop());
  render();
};
$("search").oninput = $("budget").oninput = render;

const cell = (v) => `"${String(v).replace(/^[=+\-@']/, "'$&").replace(/"/g, '""')}"`;
$("export").onclick = () => {
  const rows = expenses.map((e) => [e.date, e.title, e.category, e.paise / 100].map(cell).join(","));
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\ufeffdate,title,category,amount\n" + rows.join("\n")]));
  link.download = `expenses-${today}.csv`;
  link.click();
  unsaved = false;
};
$("import").onchange = async ({ target }) => {
  if (!target.files[0]) return;
  const before = unsaved;
  for (const line of (await target.files[0].text()).split(/\r?\n/).slice(1)) {
    const c = [...line.matchAll(/"((?:[^"]|"")*)"/g)].map((m) => m[1].replace(/""/g, '"').replace(/^'/, ""));
    if (c.length === 4 && /^\d{4}-\d\d-\d\d$/.test(c[0]) && Number(c[3]) > 0)
      expenses.push({ id: nextId++, date: c[0], title: c[1], category: c[2], paise: Math.round(c[3] * 100) });
  }
  unsaved = before;
  target.value = "";
  react("happy", "Welcome back! Your list is loaded.");
  render();
};
onbeforeunload = (e) => { if (unsaved) e.preventDefault(); };

$("date").value = today;
render();
