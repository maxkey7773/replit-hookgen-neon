export function qs(sel, el=document){ return el.querySelector(sel); }
export function qsa(sel, el=document){ return [...el.querySelectorAll(sel)]; }

export function setActivePills(groupSelector, value){
  qsa(groupSelector + " .pill").forEach(p=>{
    p.classList.toggle("active", p.dataset.value === value);
  });
}

export function copyText(text){
  navigator.clipboard?.writeText(text);
}