/* Static first. Optional 3D code and geometry load only after an explicit choice. */
(()=>{
 const container=document.querySelector('.interactive-marks');if(!container)return;
 const button=document.getElementById('ror-mark-pause'),help=document.getElementById('mark-motion-help'),status=container.querySelector('.mark-status');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');let requested=false;
 function preference(){if(requested)return;button.hidden=reduce.matches;help.textContent=reduce.matches?'Static artwork is shown for your reduced-motion preference.':'Optional 3D artwork downloads about 3.2 MB. Static artwork works without it.';}
 preference();reduce.addEventListener('change',preference);
 button.addEventListener('click',async()=>{
  if(requested||reduce.matches)return;requested=true;button.disabled=true;button.textContent='Loading motion…';container.setAttribute('aria-busy','true');
  status.textContent='Loading optional 3D artwork. Static artwork remains visible.';
  try{await import('./interactive-marks.js');}catch(e){container.setAttribute('aria-busy','false');button.hidden=true;status.textContent='Static artwork remains available. Optional motion could not be loaded.';}
 },{once:true});
})();
