import { TEMPLATES, escapeHtml, safeJsonForHtml } from "./album-core.js";

export function buildPortableAlbumDocument(album) {
  const title = String(album?.title || "ShelfKeep Album");
  const template = TEMPLATES[album?.templateId] || TEMPLATES.garden;
  const portable = {
    title,
    tier: album?.tier || "replica",
    layout: album?.layout || "mounted",
    sourceType: album?.sourceType || "photos",
    templateId: template.id,
    createdAt: album?.createdAt || new Date().toISOString(),
    cover: album?.cover?.dataUrl
      ? {
          dataUrl: album.cover.dataUrl,
          title: album.cover.title || title,
        }
      : null,
    items: (album?.items || []).map((item) => ({
      id: item.id,
      title: item.title || "Untitled photo",
      caption: item.caption || "",
      sourceName: item.sourceName || "",
      pageLabel: item.pageLabel || "",
      width: item.width || 0,
      height: item.height || 0,
      dataUrl: item.dataUrl,
    })),
  };
  const serialized = safeJsonForHtml(portable);
  const palette = safeJsonForHtml(template);
  const pageTitle = escapeHtml(title);

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="robots" content="noindex,nofollow" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'none'; form-action 'none'; object-src 'none'; base-uri 'none'" />
  <meta name="theme-color" content="#2c2824" />
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='12' fill='%23d6b266'/%3E%3Ctext x='32' y='44' font-size='40' text-anchor='middle' fill='%23211d19'%3ES%3C/text%3E%3C/svg%3E" />
  <title>${pageTitle} - ShelfKeep Album</title>
  <style>
    :root{--desk:#2c2824;--desk2:#3b352f;--paper:${template.paper};--cover:${template.cover};--cover-dark:${template.coverDark};--accent:${template.accent};--ink:#24201b;--muted:#776d60;--cream:#fffdf8}
    *{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;flex-direction:column;color:#f6efe4;background:radial-gradient(circle at top,var(--desk2),var(--desk));font-family:system-ui,-apple-system,sans-serif}
    header{position:sticky;top:0;z-index:30;padding:12px 18px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;border-bottom:1px solid rgba(255,255,255,.1);background:rgba(24,21,18,.9);backdrop-filter:blur(10px)}
    h1{margin:0;font:600 19px Georgia,serif}.sub{color:#c9c0b2;font-size:12px}.controls,.nav{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
    button,select,input{min-height:35px;padding:7px 10px;border:1px solid rgba(255,255,255,.2);border-radius:7px;color:#f7efe3;background:rgba(255,255,255,.08);font:600 12px system-ui,-apple-system,sans-serif}
    button:hover,button.active{color:#211b15;background:#f0e5d2}button{cursor:pointer}button:disabled{opacity:.38;cursor:default}select{max-width:240px;color:#251f19;background:#f7f1e6}
    main{flex:1;display:flex;flex-direction:column;align-items:center;padding:22px 16px 42px}.nav{position:sticky;top:68px;z-index:25;justify-content:center;width:100%;padding:9px 14px;border-bottom:1px solid rgba(255,255,255,.08);background:rgba(30,26,22,.92)}
    .search{min-width:180px;color:#211d18;background:#f8f3e9}#stage{display:grid;min-height:560px;width:100%;place-items:center;padding:20px}#hint{margin-top:12px;color:#bfb5a6;font-size:12px;text-align:center}
    .cover{display:grid;min-height:560px;width:min(470px,90vw);grid-template-rows:1fr auto;padding:24px;border:8px solid var(--cover-dark);border-radius:8px 13px 13px 8px;color:var(--accent);background:var(--cover);box-shadow:0 28px 70px rgba(0,0,0,.58)}
    .cover img{width:100%;height:390px;object-fit:cover;border:9px solid #fffaf0;box-shadow:0 8px 18px rgba(0,0,0,.28)}.cover-blank{display:grid;place-items:center;border:1px solid currentColor;font:46px Georgia,serif}.cover-title{text-align:center;padding-top:18px}.cover-title strong{display:block;font:500 34px Georgia,serif}.cover-title span{font-size:10px;letter-spacing:.14em;text-transform:uppercase}
    .book{display:grid;width:min(1160px,100%);grid-template-columns:1fr 34px 1fr;padding:9px;border:7px solid var(--cover);background:var(--cover);box-shadow:0 28px 75px rgba(0,0,0,.58);border-radius:6px}.book.single{max-width:680px;grid-template-columns:1fr}
    .page{position:relative;display:grid;min-height:540px;align-content:center;gap:16px;padding:28px;background:var(--paper);box-shadow:inset 0 0 18px rgba(58,39,20,.1)}.page.left{padding-right:48px;box-shadow:inset -12px 0 18px rgba(58,39,20,.12)}.page.right{padding-left:48px;box-shadow:inset 12px 0 18px rgba(58,39,20,.12)}
    .gutter{display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;background:linear-gradient(90deg,#2c2722,#777168 35%,#29241f 55%,#7e766b)}.ring{width:48px;height:10px;border-radius:99px;background:linear-gradient(#eee9df,#aaa49a 50%,#5c554c 80%,#d7d1c6);box-shadow:0 3px 5px rgba(0,0,0,.5)}
    .grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}.print{padding:0;border:0;background:none;box-shadow:0 5px 12px rgba(35,24,14,.28);transform:rotate(var(--tilt,0))}.print:hover{transform:scale(1.03)}.print img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;border:6px solid #fffdfa}.print.portrait img{aspect-ratio:3/4}.caption{display:block;max-width:100%;padding:5px 6px;overflow:hidden;color:#ece5d9;background:rgba(35,29,24,.86);font-size:10px;line-height:1.2;text-overflow:ellipsis;white-space:nowrap}
    .scan,.photo{max-width:1080px;width:100%;text-align:center}.scan{padding:8px;border:7px solid var(--cover);background:var(--paper)}.scan button,.photo button{display:block;width:100%;padding:0;border:0;color:inherit;background:transparent}.scan img,.photo img{max-width:100%;max-height:70vh;object-fit:contain}.scan img{display:block;width:100%;background:#171412}.photo h2{margin:14px 0 4px;font:500 23px Georgia,serif}.photo p{margin:0;color:#d1c6b7}
    .results,.index{width:min(1120px,100%);margin:18px 0 0;padding:13px;border:1px solid rgba(255,255,255,.13);border-radius:10px;background:rgba(20,17,14,.55)}.results[hidden]{display:none}.results-grid,.index-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:9px;margin-top:10px}.result{overflow:hidden;padding:0;text-align:left}.result img{display:block;width:100%;height:96px;object-fit:cover}.result span{display:block;padding:6px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.index summary{cursor:pointer;font-family:Georgia,serif;font-size:16px;font-weight:600}.idx-item{padding:8px;border:1px solid rgba(255,255,255,.1);border-radius:7px;color:#e4dbce;background:rgba(255,255,255,.04);font-size:11px;text-align:left}.idx-item strong,.idx-item span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.idx-item span{color:#aaa091;margin-top:3px}
    dialog{width:min(960px,calc(100vw - 24px));padding:0;border:1px solid rgba(255,255,255,.16);border-radius:12px;color:#f1e8dc;background:#211d19;box-shadow:0 28px 90px rgba(0,0,0,.7)}dialog::backdrop{background:rgba(8,7,6,.9)}.lb{padding:18px;text-align:center}.lb img{max-width:100%;max-height:70vh;object-fit:contain}.lb h2{margin:12px 0 4px;font:500 21px Georgia,serif}.lb p{color:#c8bdaf}.lb button{margin:4px}
    footer{padding:18px;color:#938a7d;font-size:11px;text-align:center}footer a{color:#e6c67e;text-decoration:underline}
    body.is-fullscreen{overflow:hidden}.is-fullscreen{position:fixed;inset:0;z-index:90;background:var(--desk);overflow:auto}
    @media(max-width:780px){.nav{top:0}.book{grid-template-columns:1fr}.gutter{display:none}.page{min-height:440px}.page.left,.page.right{padding:22px;box-shadow:none}.page.right{border-top:8px solid var(--cover)}.controls{width:100%}.controls button{flex:1}header{position:relative}button,select,input{min-height:44px}}
  </style>
</head>
<body>
  <header>
    <div><h1 id="title"></h1><div id="subtitle" class="sub"></div></div>
    <div class="controls" aria-label="Album view">
      <button id="m-double" class="active" title="Show two album pages side by side, like an open book">Double page</button>
      <button id="m-single" title="Show one album page at a time">Single page</button>
      <button id="m-photo" title="Show one large photo at a time">Photo by photo</button>
      <button id="fullscreen" title="Fill the whole screen with this album (press again to exit)">Full screen</button>
    </div>
  </header>
  <div class="nav">
    <button id="previous" aria-label="Previous page" title="Go back to the previous page">&larr; Prev</button>
    <select id="jump" aria-label="Jump to page" title="Pick a page or spread to jump straight to it"></select>
    <button id="next" aria-label="Next page" title="Go forward to the next page">Next &rarr;</button>
    <input id="search" class="search" type="search" placeholder="Search this album" aria-label="Search this album" title="Type a word to find photos by title or note" />
  </div>
  <main>
    <div id="results" class="results" hidden></div>
    <div id="stage"></div>
    <div id="hint"></div>
    <details class="index" open>
      <summary>Album index and photo notes</summary>
      <div id="index" class="index-list"></div>
    </details>
  </main>
  <footer>Made privately with <a href="https://good-enough-productions.github.io/shelfkeep-alpha/" target="_blank" rel="noreferrer" title="Build your own private offline family album free">ShelfKeep</a> (Good Enough Productions) &mdash; build your own offline album free, zero uploads. Photos are embedded in this file; share it only with people you trust.</footer>
  <dialog id="lightbox" aria-labelledby="lb-title"><div class="lb"><div id="lb-media"></div><h2 id="lb-title"></h2><p id="lb-caption"></p><button id="lb-prev" aria-label="Previous photo" title="Show the previous photo">&larr;</button><button id="lb-close" title="Close this photo and return to the album">Close</button><button id="lb-next" aria-label="Next photo" title="Show the next photo">&rarr;</button></div></dialog>
  <script id="album-data" type="application/json">${serialized}</script>
  <script>
    (() => {
      const album = JSON.parse(document.getElementById("album-data").textContent);
      const palette = ${palette};
      const state = { mode: "double", position: 0, lightboxIndex: 0 };
      const esc = (value) => String(value ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
      const chunk = (items,size) => Array.from({length:Math.ceil(items.length/size)},(_,i)=>items.slice(i*size,i*size+size));
      const template = document.documentElement;
      template.style.setProperty("--cover", palette.cover);
      template.style.setProperty("--cover-dark", palette.coverDark);
      template.style.setProperty("--paper", palette.paper);
      template.style.setProperty("--accent", palette.accent);
      document.getElementById("title").textContent = album.title;
      document.getElementById("subtitle").textContent = album.tier === "twin"
        ? "Exact-page true-twin preview | " + album.items.length + " pages"
        : "Close-enough replica | " + album.items.length + " photos";

      function entries() {
        const output = [{kind:"cover",label:"Cover",items:[]}];
        if (state.mode === "photo") {
          return output.concat(album.items.map((item,index)=>({kind:"photo",label:"Photo "+(index+1),items:[item],start:index})));
        }
        if (album.layout === "page-scan") {
          return output.concat(album.items.map((item,index)=>{const baseLabel=item.pageLabel || "Page";return {kind:"scan",label:/\\d+$/.test(baseLabel) ? baseLabel : baseLabel + " " + (index + 1),items:[item],start:index};}));
        }
        const per = state.mode === "single" ? 4 : 8;
        return output.concat(chunk(album.items,per).map((items,index)=>({kind:state.mode,label:(state.mode==="single"?"Page ":"Spread ")+(index+1),items,start:index*per})));
      }

      function printButton(item,index) {
        const globalIndex = album.items.findIndex((candidate)=>candidate.id===item.id);
        const portrait = item.height > item.width;
        return '<button class="print '+(portrait?"portrait":"")+'" title="Open this photo full size" data-item="'+globalIndex+'" style="--tilt:'+([-0.7,0.5,-0.3,0.8][index%4])+'deg"><img src="'+esc(item.dataUrl)+'" alt="'+esc(item.title)+'">'+(item.caption?'<span class="caption">'+esc(item.caption)+'</span>':'')+'</button>';
      }

      function page(items,side,start) {
        const body = items.length ? items.map((item,index)=>printButton(item,index+start)).join("") : "";
        return '<section class="page '+side+'"><div class="grid">'+body+'</div></section>';
      }

      function render() {
        const list = entries();
        state.position = Math.min(state.position, list.length-1);
        const current = list[state.position];
        const stage = document.getElementById("stage");
        if (current.kind === "cover") {
          const picture = album.cover?.dataUrl ? '<img src="'+esc(album.cover.dataUrl)+'" alt="Album cover" />' : '<div class="cover-blank">S</div>';
          stage.innerHTML = '<button class="cover" id="open-cover" title="Open the album and start turning pages">'+picture+'<span class="cover-title"><strong>'+esc(album.title)+'</strong><span>ShelfKeep digital album</span></span></button>';
          document.getElementById("open-cover").onclick = () => { state.position = Math.min(1,list.length-1); render(); };
        } else if (current.kind === "scan") {
          stage.innerHTML = '<div class="scan"><button type="button" data-item="'+current.start+'" title="Open this page scan full size"><img src="'+esc(current.items[0].dataUrl)+'" alt="'+esc(current.items[0].title)+'"></button><div>'+esc(current.label)+'</div></div>';
        } else if (current.kind === "photo") {
          const item = current.items[0];
          stage.innerHTML = '<div class="photo"><button type="button" data-item="'+current.start+'" title="Open this photo full size"><img src="'+esc(item.dataUrl)+'" alt="'+esc(item.title)+'"></button><h2>'+esc(item.title)+'</h2><p>'+esc(item.caption || item.sourceName)+'</p></div>';
        } else if (current.kind === "single") {
          stage.innerHTML = '<div class="book single">'+page(current.items,"left",current.start)+'</div>';
        } else {
          stage.innerHTML = '<div class="book">'+page(current.items.slice(0,4),"left",current.start)+'<div class="gutter"><span class="ring"></span><span class="ring"></span><span class="ring"></span></div>'+page(current.items.slice(4),"right",current.start+4)+'</div>';
        }
        document.querySelectorAll("[data-item]").forEach((button)=>button.addEventListener("click",()=>openPhoto(Number(button.dataset.item))));
        document.getElementById("previous").disabled = state.position === 0;
        document.getElementById("next").disabled = state.position === list.length-1;
        const jump = document.getElementById("jump");
        jump.innerHTML = list.map((entry,index)=>'<option value="'+index+'">'+esc(entry.label)+'</option>').join("");
        jump.value = String(state.position);
        const endNote = state.position === list.length-1 && list.length > 1 ? " — End of album. Want to preserve your own photos or recipes privately? Try ShelfKeep free." : "";
        document.getElementById("hint").textContent = current.label+" of "+list.length+" views | Use the arrow keys to turn pages."+endNote;
        document.querySelectorAll(".controls button[id^=m-]").forEach((button)=>button.classList.toggle("active",button.id==="m-"+state.mode));
      }

      function step(amount) {
        const next = Math.min(Math.max(state.position+amount,0),entries().length-1);
        if(next!==state.position){state.position=next;render();}
      }
      function entriesFor(mode){const previous=state.mode;state.mode=mode;const list=entries();state.mode=previous;return list;}
      function mapPosition(fromMode,fromPosition,toMode){
        if(!album.items.length||fromPosition<=0)return 0;
        const fromList=entriesFor(fromMode);
        const current=fromList[Math.max(0,Math.min(fromPosition,fromList.length-1))];
        const photoIndex=Number(current&&current.start!==undefined?current.start:0);
        const toList=entriesFor(toMode);
        for(let i=1;i<toList.length;i++){const entry=toList[i];if(photoIndex>=entry.start&&photoIndex<entry.start+(entry.items.length||1))return i;}
        return Math.max(1,Math.min(toList.length-1,photoIndex+1));
      }
      function setMode(mode){state.position=mapPosition(state.mode,state.position,mode);state.mode=mode;render();}
      function openPhoto(index){state.lightboxIndex=index;renderLightbox();document.getElementById("lightbox").showModal();}
      function renderLightbox(){
        const item=album.items[state.lightboxIndex];
        const media=document.getElementById("lb-media");
        const img=document.createElement("img");
        img.src=item.dataUrl;
        img.alt=item.title || "Album photo";
        media.replaceChildren(img);
        document.getElementById("lb-title").textContent=item.title;
        document.getElementById("lb-caption").textContent=item.caption || item.sourceName || "";
      }
      function lightboxStep(amount){state.lightboxIndex=(state.lightboxIndex+amount+album.items.length)%album.items.length;renderLightbox();}
      function search(query){
        const terms=String(query||"").toLowerCase().trim().split(/\s+/).filter(Boolean);
        const results=document.getElementById("results");
        if(!terms.length){results.hidden=true;return;}
        const matches=album.items.filter((item)=>terms.every((term)=>[item.title,item.caption,item.sourceName].join(" ").toLowerCase().includes(term)));
        results.hidden=false;
        results.innerHTML='<strong>'+matches.length+' match'+(matches.length===1?'':'es')+'</strong><div class="results-grid">'+matches.map((item)=>{const index=album.items.indexOf(item);return '<button class="result" title="Open this search result full size" data-result="'+index+'"><img src="'+esc(item.dataUrl)+'" alt="'+esc(item.title)+'"><span>'+esc(item.title)+'</span></button>';}).join("")+"</div>";
        document.querySelectorAll("[data-result]").forEach((button)=>button.onclick=()=>openPhoto(Number(button.dataset.result)));
      }
      document.getElementById("m-double").onclick=()=>setMode("double");
      document.getElementById("m-single").onclick=()=>setMode("single");
      document.getElementById("m-photo").onclick=()=>setMode("photo");
      document.getElementById("previous").onclick=()=>step(-1);
      document.getElementById("next").onclick=()=>step(1);
      document.getElementById("jump").onchange=(event)=>{state.position=Number(event.target.value);render();};
      document.getElementById("search").oninput=(event)=>search(event.target.value);
      const fullscreenButton=document.getElementById("fullscreen");
      const syncFullscreen=()=>{fullscreenButton.textContent=(document.fullscreenElement||document.body.classList.contains("is-fullscreen"))?"Exit full screen":"Full screen";};
      const exitFullscreen=async()=>{document.body.classList.remove("is-fullscreen");if(document.fullscreenElement){try{await document.exitFullscreen();}catch(error){}}syncFullscreen();};
      fullscreenButton.onclick=async()=>{
        if(document.fullscreenElement||document.body.classList.contains("is-fullscreen")){await exitFullscreen();return;}
        try{
          if(!document.documentElement.requestFullscreen)throw new Error("unsupported");
          await document.documentElement.requestFullscreen();
        }catch(error){document.body.classList.add("is-fullscreen");}
        syncFullscreen();
      };
      document.addEventListener("fullscreenchange",syncFullscreen);
      document.addEventListener("keydown",(event)=>{if(event.key==="Escape"&&document.body.classList.contains("is-fullscreen"))exitFullscreen();});
      const lightbox=document.getElementById("lightbox");
      lightbox.addEventListener("close",()=>{document.getElementById("lb-media").innerHTML="";});
      lightbox.addEventListener("click",(event)=>{if(event.target===lightbox)lightbox.close();});
      document.getElementById("lb-close").onclick=()=>lightbox.close();
      document.getElementById("lb-prev").onclick=()=>lightboxStep(-1);
      document.getElementById("lb-next").onclick=()=>lightboxStep(1);
      let touchX=null;let touchY=null;
      const stageEl=document.getElementById("stage");
      stageEl.addEventListener("touchstart",(event)=>{if(lightbox.open||!event.changedTouches||!event.changedTouches.length)return;touchX=event.changedTouches[0].clientX;touchY=event.changedTouches[0].clientY;},{passive:true});
      stageEl.addEventListener("touchend",(event)=>{if(touchX===null||touchY===null||lightbox.open||!event.changedTouches||!event.changedTouches.length){touchX=null;touchY=null;return;}const dx=event.changedTouches[0].clientX-touchX;const dy=event.changedTouches[0].clientY-touchY;touchX=null;touchY=null;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.4)step(dx<0?1:-1);},{passive:true});
      document.addEventListener("keydown",(event)=>{if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))return;if(event.key==="ArrowLeft"){event.preventDefault();lightbox.open?lightboxStep(-1):step(-1);}if(event.key==="ArrowRight"){event.preventDefault();lightbox.open?lightboxStep(1):step(1);}});
      document.getElementById("index").innerHTML=album.items.map((item,index)=>'<button class="idx-item" title="Open this photo full size" data-index="'+index+'"><strong>#'+String(index+1).padStart(2,"0")+" - "+esc(item.title)+'</strong><span>'+esc(item.caption || item.sourceName || item.pageLabel)+'</span></button>').join("");
      document.querySelectorAll("[data-index]").forEach((button)=>button.onclick=()=>openPhoto(Number(button.dataset.index)));
      render();
    })();
  </script>
</body>
</html>`;
}
