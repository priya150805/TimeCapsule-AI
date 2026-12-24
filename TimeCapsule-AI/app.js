const key = "timecapsule-v1";
let data = {goals:[], entries:[], letters:[], theme:"light"};
try {
  const saved = JSON.parse(localStorage.getItem(key));
  if (saved && Array.isArray(saved.goals) && Array.isArray(saved.entries) && Array.isArray(saved.letters)) data = saved;
} catch (_) {}
const $ = id => document.getElementById(id);
const today = () => {
  const d = new Date();
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
};
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2);
function save() {
  try { localStorage.setItem(key, JSON.stringify(data)); }
  catch (_) { notify("Storage unavailable. Changes may be lost on reload."); }
}
let timer;
function notify(message) {
  $("notice").textContent = message;
  $("notice").style.display = "block";
  clearTimeout(timer);
  timer = setTimeout(() => $("notice").style.display = "none", 2600);
}
function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function go(view) {
  document.querySelectorAll(".view").forEach(s => s.hidden = s.id !== view);
  document.querySelectorAll(".nav").forEach(b => {
    b.classList.toggle("active", b.dataset.view === view);
    if (b.dataset.view === view) b.setAttribute("aria-current","page");
    else b.removeAttribute("aria-current");
  });
  window.scrollTo(0,0);
}
document.querySelectorAll("[data-view]").forEach(b => b.onclick = () => go(b.dataset.view));
document.querySelectorAll("[data-jump]").forEach(b => b.onclick = () => go(b.dataset.jump));
$("quickEntry").onclick = () => go("journal");
function theme() { document.body.classList.toggle("dark",data.theme === "dark"); }
$("theme").onclick = () => { data.theme = data.theme === "dark" ? "light" : "dark"; theme(); save(); };
function button(label, action) {
  const b = el("button",label,"quiet");
  b.type = "button"; b.onclick = action; return b;
}
function remove(kind,id) {
  if (!confirm("Delete this item?")) return;
  data[kind] = data[kind].filter(x => x.id !== id);
  save(); render(); notify("Deleted");
}
function empty(container, message) { container.append(el("p",message,"empty")); }
function bar(value) {
  const outer = el("div",undefined,"bar"), inner = el("i");
  inner.style.width = Math.max(0,Math.min(100,Number(value)||0)) + "%";
  outer.append(inner); return outer;
}
function render() {
  $("statGoals").textContent = data.goals.filter(g => g.progress < 100).length;
  $("statEntries").textContent = data.entries.length;
  $("statLetters").textContent = data.letters.filter(l => l.date > today()).length;
  const goals = $("goalList"), entries = $("entryList"), letters = $("letterList"), progress = $("progress");
  [goals,entries,letters,progress].forEach(n => n.replaceChildren());
  if (!data.goals.length) { empty(goals,"No goals yet."); empty(progress,"Add a goal to see your progress here."); }
  data.goals.forEach(g => {
    const card = el("article",undefined,"item");
    card.append(el("h3",g.title),el("small",g.progress + "% complete"),bar(g.progress));
    const actions = el("div",undefined,"item-actions");
    const update = el("input"); update.type = "number"; update.min = "0"; update.max = "100"; update.value = g.progress;
    update.setAttribute("aria-label","Progress for " + g.title); update.style.width = "85px"; update.style.margin = "0";
    actions.append(update,button("Update",() => {
      const n = Number(update.value);
      if (update.value === "" || !Number.isFinite(n) || n < 0 || n > 100) { notify("Enter a percentage from 0 to 100."); return; }
      g.progress = Math.round(n); save(); render(); notify("Progress updated");
    }),button("Delete",() => remove("goals",g.id)));
    card.append(actions); goals.append(card);
    progress.append(el("p",g.title + " · " + g.progress + "%"),bar(g.progress));
  });
  if (!data.entries.length) empty(entries,"No journal entries yet.");
  [...data.entries].reverse().forEach(e => {
    const card = el("article",undefined,"item");
    card.append(el("small",e.date),el("h3",e.title),el("p",e.body),button("Delete",() => remove("entries",e.id)));
    entries.append(card);
  });
  if (!data.letters.length) empty(letters,"No future letters yet.");
  [...data.letters].reverse().forEach(l => {
    const card = el("article",undefined,"item");
    card.append(el("small","Open on " + l.date),el("h3",l.title));
    card.append(el("p",l.date <= today() ? l.body : "Sealed until " + l.date));
    card.append(button("Delete",() => remove("letters",l.id))); letters.append(card);
  });
  reflect();
}
function reflect() {
  const cutoff = new Date(); cutoff.setDate(cutoff.getDate()-6);
  const start = [cutoff.getFullYear(),String(cutoff.getMonth()+1).padStart(2,"0"),String(cutoff.getDate()).padStart(2,"0")].join("-");
  const recent = data.entries.filter(e => e.date >= start && e.date <= today());
  const done = data.goals.filter(g => g.progress === 100).length;
  $("reflection").textContent = recent.length || data.goals.length
    ? "In the last 7 days, you wrote " + recent.length + " journal " + (recent.length === 1 ? "entry" : "entries") + ". You have completed " + done + " of " + data.goals.length + " goals." + (recent.length ? " Latest entry: " + recent[recent.length-1].title + "." : " Try adding a journal entry to reflect on your week.")
    : "Your reflection will appear here after you add goals or journal entries.";
}
$("refresh").onclick = () => { reflect(); notify("Reflection refreshed"); };
$("goalForm").onsubmit = event => {
  event.preventDefault(); const f = event.currentTarget, v = new FormData(f);
  if (!v.get("title").trim()) return;
  data.goals.push({id:uid(),title:v.get("title").trim(),progress:Number(v.get("progress"))});
  save(); f.reset(); render(); notify("Goal added");
};
$("entryForm").onsubmit = event => {
  event.preventDefault(); const f = event.currentTarget, v = new FormData(f);
  if (!v.get("title").trim() || !v.get("body").trim()) return;
  data.entries.push({id:uid(),title:v.get("title").trim(),body:v.get("body").trim(),date:today()});
  save(); f.reset(); render(); notify("Entry saved");
};
$("letterForm").onsubmit = event => {
  event.preventDefault(); const f = event.currentTarget, v = new FormData(f);
  if (!v.get("title").trim() || !v.get("body").trim() || v.get("date") < today()) return;
  data.letters.push({id:uid(),title:v.get("title").trim(),body:v.get("body").trim(),date:v.get("date")});
  save(); f.reset(); render(); notify("Letter sealed");
};
$("letterForm").elements.date.min = today();
theme(); render(); go("dashboard");
