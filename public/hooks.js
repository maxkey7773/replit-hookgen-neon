import { qs, qsa, setActivePills, copyText } from "./common.js";

let stylesSel = new Set(["curiosity"]);
let tone = "default";
let qty = 10;
let saved = [];

function bindPills(containerId, onChange){
  qsa(`#${containerId} .pill`).forEach(p=>{
    p.addEventListener("click", ()=>{
      onChange(p);
    });
  });
}

bindPills("stylePills", (pill)=>{
  const v = pill.dataset.value;
  if(stylesSel.has(v)){
    stylesSel.delete(v);
    pill.classList.remove("active");
  } else {
    stylesSel.add(v);
    pill.classList.add("active");
  }
});

bindPills("tonePills", (pill)=>{
  tone = pill.dataset.value;
  setActivePills("#tonePills", tone);
});

bindPills("qtyPills", (pill)=>{
  qty = Number(pill.dataset.value);
  setActivePills("#qtyPills", String(qty));
});

async function generate(){
  const topic = qs("#topic").value.trim();
  const audience = qs("#audience").value.trim();

  const btn = qs("#generateBtn");
  btn.textContent = "Generating...";
  btn.disabled = true;

  try{
    const res = await fetch("/api/hooks", {
      method:"POST",
      headers:{ "Content-Type":"application/json" },
      body: JSON.stringify({
        topic,
        audience,
        styles: [...stylesSel],
        qty,
        tone
      })
    });
    const data = await res.json();
    if(!res.ok) throw new Error(data.error || "Failed");

    renderResults(data.hooks || []);
  }catch(e){
    alert(e.message);
  }finally{
    btn.textContent = "Generate Hooks";
    btn.disabled = false;
  }
}

function renderResults(hooks){
  const results = qs("#results");
  const empty = qs("#emptyResults");
  results.innerHTML = "";
  empty.style.display = hooks.length ? "none" : "block";

  hooks.forEach((h,i)=>{
    const row = document.createElement("div");
    row.className = "hook-item";
    row.innerHTML = `
      <div style="font-weight:700;font-size:14px">${i+1}. ${h}</div>
      <div class="row">
        <button class="pill" data-act="copy">Copy</button>
        <button class="pill" data-act="save">Save</button>
      </div>
    `;
    row.querySelector(`[data-act="copy"]`).onclick = ()=>copyText(h);
    row.querySelector(`[data-act="save"]`).onclick = ()=>{
      if(!saved.includes(h)) saved.unshift(h);
      renderSaved();
    };

    results.appendChild(row);
  });
}

function renderSaved(){
  const box = qs("#saved");
  const empty = qs("#emptySaved");
  box.innerHTML = "";
  empty.style.display = saved.length ? "none" : "block";

  saved.forEach((s)=>{
    const row = document.createElement("div");
    row.className = "hook-item";
    row.innerHTML = `
      <div style="font-size:14px">${s}</div>
      <div class="row">
        <button class="pill" data-act="copy">Copy</button>
        <button class="pill" data-act="remove" style="color:#ffb3b3">Remove</button>
      </div>
    `;
    row.querySelector(`[data-act="copy"]`).onclick = ()=>copyText(s);
    row.querySelector(`[data-act="remove"]`).onclick = ()=>{
      saved = saved.filter(x=>x!==s);
      renderSaved();
    };
    box.appendChild(row);
  });
}

qs("#generateBtn").onclick = generate;
qs("#regenBtn").onclick = generate;
generate; // no auto-run