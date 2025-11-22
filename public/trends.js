import { qs, qsa, setActivePills } from "./common.js";

const niches = ["All","Beauty","Fitness","Business","Lifestyle","Comedy","Food","Gaming"];
const nicheBox = qs("#nichePills");
niches.forEach(n=>{
  const b = document.createElement("button");
  b.className = "pill" + (n==="All"?" active":"");
  b.dataset.value=n;
  b.textContent=n;
  nicheBox.appendChild(b);
});

let platform="TikTok", niche="All", windowH="24h", sort="score", q="";

function bindGroup(id, setter){
  qsa(`#${id} .pill`).forEach(p=>{
    p.addEventListener("click", ()=>{
      setter(p.dataset.value);
      setActivePills("#"+id, p.dataset.value);
    });
  });
}
bindGroup("platformPills", v=>platform=v);
bindGroup("nichePills", v=>niche=v);
bindGroup("windowPills", v=>windowH=v);
bindGroup("sortPills", v=>sort=v);

async function loadTrends(){
  q = qs("#search").value.trim();
  const url = `/api/trends?platform=${platform}&niche=${niche}&window=${windowH}&sort=${sort}&q=${encodeURIComponent(q)}`;
  const res = await fetch(url);
  const data = await res.json();
  if(!res.ok) return alert(data.error||"Failed");
  render(data.trends||[]);
}

function render(trends){
  const list = qs("#trendList");
  const empty = qs("#emptyTrends");
  const count = qs("#count");
  list.innerHTML="";

  count.textContent = `Showing ${trends.length} trend(s) on ${platform}${niche!=="All"?` in ${niche}`:""}.`;
  empty.style.display = trends.length ? "none" : "block";

  trends.forEach(t=>{
    const card = document.createElement("div");
    card.className="card trend-card";
    card.innerHTML=`
      <div class="cover">${t.type==="hashtag"?"#":"♫"}</div>
      <div>
        <div style="font-weight:800">${t.title}</div>
        <div class="small">${t.niche} • ${t.type==="hashtag"?"Hashtag":"Sound"}</div>
        <div class="row" style="margin-top:6px">
          <div class="badge">+${t.growth}% / ${windowH}</div>
          <div class="badge">${Number(t.uses).toLocaleString()} uses</div>
          <div class="badge" style="color:var(--ring)">Peak: ${t.peak||"soon"}</div>
        </div>
        <div class="scorebar-wrap">
          <div class="scorebar" style="width:${t.score}%"></div>
        </div>
        <div class="small">Viral score ${t.score}/100</div>
      </div>
      <div class="list" style="justify-items:end">
        <button class="button secondary" style="font-size:12px;padding:8px 10px">Save</button>
        <a class="button" href="./hooks.html" style="font-size:12px;padding:8px 10px">Generate Hook</a>
      </div>
    `;
    list.appendChild(card);
  });
}

qs("#applyBtn").onclick = loadTrends;
loadTrends();