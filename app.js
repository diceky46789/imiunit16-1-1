async function load(){
  const res=await fetch("problems.json",{cache:"no-store"});
  baseProblems=await res.json();
  customProblems=loadJson("customProblems_v160",[]);
  csvSets=loadJson("csvSets_v160",[]);
  migrateOldDataIfNeeded();
  rebuildProblems();setupCategories();applyFilters();setupVoices();restoreUiSettings();restoreProgress();
  renderAll();setupEvents();setupPracticeSwipe();setupAudioSwipe();
}
function migrateOldDataIfNeeded(){
  if(!csvSets.length){
    const old=loadJson("csvSets_v154",[]);
    if(old&&old.length){
      csvSets=old.map(s=>({...s,createdAtMs:s.createdAtMs||Date.parse(s.createdAt)||Number(String(s.id||"").match(/\d{10,}/)?.[0]||Date.now())}));
      saveCsvSets();
    }
  }
  const oldFolders=loadJson("folderState_v154",null);
  if(oldFolders&&Array.isArray(oldFolders.folders)&&!state.folders.length){
    state.folders=oldFolders.folders;
    saveState();
  }
  const oldOrders=loadJson("folderSetOrder_v159_stable",null)||loadJson("folderSetOrder_v158",null);
  if(oldOrders&&Object.keys(oldOrders).length&&!Object.keys(state.folderOrders||{}).length){
    state.folderOrders=oldOrders;
    saveState();
  }
}
function renderAll(){
  try{renderPractice();}catch(e){console.error("renderPractice",e);}
  try{renderFolders();}catch(e){console.error("renderFolders",e);}
  try{updateAudioSelectors();}catch(e){console.error("updateAudioSelectors",e);}
  try{renderList();}catch(e){console.error("renderList",e);}
}
function restoreUiSettings(){
  if(state.settings.hint)$("hintLevel").value=state.settings.hint;
  if(state.settings.font)$("fontRange").value=state.settings.font;
  document.body.style.fontSize=($("fontRange").value||20)+"px";
  audioOrder=state.settings.audioOrder||"jp-en";
  $("audioOrderBtn").textContent=audioOrder==="en-jp"?"順番: 英語→日本語":"順番: 日本語→英語";
}
function persistSettings(){
  state.settings.hint=$("hintLevel").value;state.settings.font=$("fontRange").value;state.settings.jaVoice=$("jaVoice").value;state.settings.enVoice=$("enVoice").value;
  state.settings.audioOrder=audioOrder;state.settings.audioFolder=$("audioFolderSelect").value;state.settings.audioSet=$("audioSetSelect").value;
  document.body.style.fontSize=$("fontRange").value+"px";saveState();
}
function setupEvents(){
  const on=(id,ev,fn)=>{const el=$(id);if(el)el.addEventListener(ev,fn);};
  document.querySelectorAll(".tab").forEach(t=>t.addEventListener("click",()=>showTab(t.dataset.tab)));

  ["categorySelect","orderSelect"].forEach(id=>on(id,"change",()=>{applyFilters();idx=0;renderPractice();renderList();}));
  on("searchInput","input",()=>{applyFilters();idx=0;renderPractice();renderList();});
  on("hintLevel","change",()=>{persistSettings();renderPractice();});
  on("fontRange","change",persistSettings);

  on("showAnswerBtn","click",showAnswer);
  on("clearBtn","click",clearSlots);
  on("practiceExplainBtn","click",togglePracticeExplanation);
  on("nextBtn","click",next);
  on("prevBtn","click",prev);
  on("speakJpBtn","click",()=>speakCurrent("jp"));
  on("speakEnBtn","click",()=>speakCurrent("en"));
  on("problemSlider","input",()=>{idx=Math.min(Math.max(Number($("problemSlider").value)-1,0),filtered.length-1);renderPractice();});
  on("excludeBtn","click",()=>{const p=current();if(!p)return;state.excluded[p.id]=!state.excluded[p.id];saveState();applyFilters();renderPractice();renderList();});
  document.querySelectorAll(".ratingRow button[data-rate]").forEach(b=>b.addEventListener("click",()=>{const p=current();if(!p)return;state.ratings[p.id]=Number(b.dataset.rate);saveState();next();}));

  on("resetBtn","click",()=>{if(confirm("履歴をリセットしますか？")){state.ratings={};state.excluded={};saveState();applyFilters();renderPractice();renderList();}});
  on("exportBackupBtn","click",exportBackup);
  on("importBackupBtn","click",importBackup);

  on("importCsvBtn","click",importCsv);
  on("templateBtn","click",templateCsv);

  on("addFolderBtn","click",addFolder);
  on("showAllBtn","click",()=>selectFolder(ROOT_FOLDER_ID));
  on("showUnfiledBtn","click",()=>selectFolder(UNFILED_FOLDER_ID));
  on("resetFolderOrderBtn","click",resetCurrentFolderOrder);

  on("audioSpeakJpBtn","click",()=>speakCurrent("jp"));
  on("audioSpeakEnBtn","click",()=>speakCurrent("en"));
  on("audioPlayBtn","click",()=>audioMode?stopAudio():playAudio(false));
  on("audioContinuousBtn","click",()=>audioMode?stopAudio():playAudio(true));
  on("audioStopBtn","click",stopAudio);
  on("openSafariBtn","click",openInSafari);
  on("audioOrderBtn","click",()=>{audioOrder=audioOrder==="jp-en"?"en-jp":"jp-en";$("audioOrderBtn").textContent=audioOrder==="en-jp"?"順番: 英語→日本語":"順番: 日本語→英語";persistSettings();});
  on("audioFolderSelect","change",()=>{state.settings.audioFolder=$("audioFolderSelect").value;state.settings.audioSet="all";updateAudioSelectors();persistSettings();});
  on("audioSetSelect","change",persistSettings);

  ["jaVoice","enVoice","audioJaRate","audioEnRate","audioJaCount","audioEnCount","audioSentenceGapSec","audioNextGapSec","audioRepeatCheck","audioRandomCheck"].forEach(id=>on(id,"change",persistSettings));

  on("listModeSelect","change",renderList);
  on("listLabelSelect","change",renderList);
  on("listSearch","input",renderList);
}
window.addEventListener("DOMContentLoaded",()=>load().catch(e=>{console.error(e);$("jpText").textContent="読み込みエラー: "+e.message;}));
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("service-worker.js").catch(()=>{}));
