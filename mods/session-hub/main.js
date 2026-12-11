import { View } from "gpui-kit";
import { InputState, TextareaState } from "gpui-base";
import * as nativeBase from "gpui-base";
import * as herdr from "herdr";
import { appHome, readTextFile, writeTextFile, exec, run, theme, focused, spaces, nextCommand, pickFolder, knownAgents, layout, closeOverlay, props as modProps } from "herdr";
import { safeText, requestFor, launchArgs, agentCatalog, sidebarLayout, TESTED_HERDR, liveAgents, liveMatch, trackClosed, samePath, agentLedger, AGENTS_KEY } from "./model.js";
import { renderPanel } from "./ui.js";
import { initTabs, renderTabs } from "./tabs.js";

export default class SessionHub extends View {
  init(_props, cx) {
    const hostProps={...modProps(),..._props};
    this.isTabHost=hostProps.role==="tabs";
    if(this.isTabHost){initTabs.call(this);return;}
    this.overlay=hostProps.overlay;this.panel=hostProps.panel;this.bare=hostProps.bare===true;
    this.query = ""; this.provider = "all"; this.profile = ""; this.project = "";
    // Palette entries open a Hub tab straight on Usage, or on the newest conversation.
    this.openPending = hostProps.open === "latest"; this.live = []; this.closed = [];
    this.archived = false; this.removed = false; this.fullText = false; this.oldest = false;
    this.offset = 0; this.scanning = false; this.data = { rows: [], total: 0, profiles: [], statuses: [] };
    this.collapsed = {}; this.busy = false; this.error = ""; this.notice = "";
    this.detail = null; this.preview = null; this.settings = false; this.runtime = null;
    this.portable = null;
    this.hubView = hostProps.view === "usage" ? "usage" : "history"; this.usagePeriod = "30d"; this.usageProvider = "all"; this.usageProfile = "";
    this.usageMetric = "tokens"; this.usageBreakdown = "models"; this.usageTrim = false; this.usageModel = "";
    this.usageData = null; this.usageLoading = false; this.usagePrices = false;
    this.usageScroll = nativeBase.ScrollHandle?.new() || null;
    this.usageFields = {};
    for (const [name, placeholder] of Object.entries({start:"YYYY-MM-DD",end:"YYYY-MM-DD",model:"Exact model identifier",
      input:"USD / million",output:"USD / million",cacheRead:"USD / million",cacheWrite:"USD / million"})) {
      this.usageFields[name] = InputState.new({placeholder});
    }
    this.agents = agentCatalog(); this.catalogError = "";
    this.loading = true; this.width = 380; this.settingsSection = "profiles"; this.detailSection = "conversation";
    this.generation = 0; this.handle = cx.focus_handle();
    this.previewGeneration = 0; this.reloadPending = false;
    this.search = InputState.new({ placeholder: "Search titles, projects, IDs…" });
    this.alias = InputState.new({ placeholder: "Display alias (Hub only)" });
    this.projectConfirm = InputState.new({ placeholder: "Type the exact project path to trust" });
    this.profileEditor = TextareaState.new({ placeholder: "Paste a profile JSON object", rows: 12 });
    this.bundlePath = InputState.new({ placeholder: "Absolute encrypted bundle file (.hsh)" });
    this.formProvider = "claude"; this.profileDraft = {}; this.detected = null;
    this.formFields = {};
    for (const [name, placeholder] of Object.entries({ id: "personal-claude", label: "Personal Claude",
      root: "Absolute session directory", configHome: "Provider config home (account directory)",
      executable: "Absolute native CLI executable", launchScript: "Provider Node launcher (optional)", projectPath: "Gemini original project path (optional)" })) {
      this.formFields[name] = InputState.new({ placeholder });
    }
    for (const input of [this.search, this.alias, this.projectConfirm, this.profileEditor, this.bundlePath, ...Object.values(this.formFields), ...Object.values(this.usageFields)]) {
      input.on("focus",(_event,cx)=>{this.activeInput=input;cx.notify();});
      input.on("blur",(_event,cx)=>{if(this.activeInput===input)this.activeInput=null;cx.notify();});
    }
    this.search.on("change", (_event, cx) => {
      this.query = this.search.value(); this.offset = 0;
      const generation = ++this.generation;
      cx.timer.after(250, (cx) => { if (generation === this.generation) this.load(cx); });
    });
    this.search.on("submit", (_event, cx) => this.load(cx));
    this.search.on("focus",(_event,cx)=>{this.searchFocused=true;cx.notify();});
    this.search.on("blur",(_event,cx)=>{this.searchFocused=false;cx.notify();});
    cx.spawn(async (cx) => {
      try {
        const text = await readTextFile(appHome() + "/mods/session-hub/runtime.json");
        if (!text) throw new Error("Run the setup script to configure the local helper. No histories have been scanned.");
        const runtime = JSON.parse(text);
        if (runtime.schema !== 1 || !runtime.python || !runtime.helper || !runtime.state) throw new Error("Unsupported helper configuration");
        this.runtime = runtime;
        const version = await exec(runtime.herdr || "herdr-app", ["--version"], { timeout: 8000 });
        this.launchCompatible = !!nativeBase.ScrollHandle && version.code === 0 && version.stdout.trim() === TESTED_HERDR;
        if (!this.launchCompatible) this.notice = "This Herdr version is outside the tested SDK (" + TESTED_HERDR.slice(10) + "). History browsing is available; continuing a session is disabled pending compatibility review.";
        const snapshot = requestFor(this);
        this.publishList(await this.rpc(snapshot), snapshot);
        if (!this.openPending) this.afterList(cx);
      } catch (error) { this.error = safeText(error.message); }
      this.loading = false; cx.notify();
      // "Open newest" must not open a conversation the index hasn't seen yet: scan first.
      if (this.runtime && this.openPending && !this.busy) this.refresh(cx);
      else if (this.runtime && this.hubView === "usage" && !this.busy) this.loadUsage(cx);
      else if (this.reloadPending && !this.busy) this.load(cx);
    });
    cx.spawn(async cx => {
      try { this.agents = agentCatalog(await knownAgents()); }
      catch (_) { this.catalogError = "Herdr's agent catalog is unavailable. History profiles still work; native icons will return when the catalog is available."; }
      cx.notify();
    });
    cx.spawn(async (cx) => {
      for (;;) {
        const command = await nextCommand();
        if (command.name === "focus" || command === "focus") this.search.focus();
        cx.notify();
      }
    });
  }

  async rpc(request) {
    if (!this.runtime) throw new Error("The local helper is not configured");
    const result = await exec(this.runtime.python, ["-I", this.runtime.helper, "--state", this.runtime.state,
      "rpc", JSON.stringify(request)], { timeout: 60000, cwd: this.runtime.base });
    let response;
    try { response = JSON.parse(result.stdout); }
    catch (_) { throw new Error("The helper returned invalid output; check its configured Python version"); }
    if (!response.ok) throw new Error(response.error || "Local operation failed");
    if (result.code !== 0) throw new Error("The helper exited with an error");
    return response.result;
  }

  dockSidebar(cx) {
    if(this.busy)return;
    this.busy=true;this.error="";cx.notify();
    cx.spawn(async cx=>{
      try {
        const target=sidebarLayout(layout());
        if(target.existing)for(const action of target.reveal)run(action.name,action.args);
        else {
          let name="";
          for(let n=1;n<=100;n++) {
            const candidate="session-hub-workspace"+(n===1?"":"-"+n);
            const path=appHome()+"/layouts/"+candidate+".json";
            if(await readTextFile(path)!==null)continue;
            // CAS-create only. A race never overwrites another person's layout.
            await writeTextFile(path,JSON.stringify(target.layout,null,2),null);
            name=candidate;break;
          }
          if(!name)throw new Error("Choose a new personal layout name; existing layouts were preserved");
          run("layout.switch",{name});
        }
        if(this.overlay)closeOverlay(this.overlay);
      } catch(error){this.error=safeText(error.message,400);}
      finally{this.busy=false;cx.notify();}
    });
  }

  collapsePanel(){if(this.panel)run("layout.hide",{id:this.panel});}

  perform(cx, request, then) {
    if (this.busy) return;
    this.busy = true; this.error = ""; cx.notify();
    cx.spawn(async (cx) => {
      try {
        const result = await this.rpc(request);
        if (then) await then(result, cx);
        const snapshot = request.action === "list" ? request : requestFor(this);
        const data = request.action === "list" ? result : await this.rpc(snapshot);
        this.publishList(data, snapshot);
        if (!this.scanning) this.afterList(cx);
      } catch (error) { this.error = safeText(error.message, 500); }
      finally {
        this.finishOperation(cx);
      }
    });
  }

  load(cx) {
    if (this.busy) { this.reloadPending = true; return; }
    this.perform(cx, requestFor(this));
  }
  publishList(data, snapshot) {
    if (JSON.stringify(snapshot) !== JSON.stringify(requestFor(this))) {
      this.reloadPending = true;
      return;
    }
    this.data = data;
    this.reloadPending = false;
    if (this.detail) this.detail = data.rows.find(row => row.key === this.detail.key) || null;
  }
  // A pending "open the newest" request (palette, or a recently closed agent) lands on the most
  // recent listed conversation, whatever the sort order.
  afterList(cx) {
    if (!this.openPending || this.reloadPending) return;
    this.openPending = false;
    const newest = this.data.rows.reduce((best, r) => !best || (r.lastConversationAt || "") > (best.lastConversationAt || "") ? r : best, null);
    if (newest) this.choose(newest, cx);
  }
  // Herdr re-renders mods when agents change. Agents gone since the last look are kept as
  // "recently closed" in shared state, so every Hub copy (docked, dialog, tab) shows the same shelf.
  // Every copy diffs against the shared live snapshot, not its own memory, so a copy that was hidden
  // for a while cannot replay closures another copy already recorded or cleared. Nothing is written
  // during `herdr-app check`, on a copy's first render, or while a machine's layout is still loading.
  observeAgents() {
    const live = liveAgents(herdr.agents?.() ?? [], herdr.panes?.() ?? [], herdr.spaces?.() ?? []);
    const key = live.map(a => a.address).sort().join("|");
    const stored = herdr.shared?.(AGENTS_KEY);
    const loading = (herdr.machines?.() ?? []).some(m => m.layout === "loading");
    if (this.liveKey !== undefined && key !== this.liveKey && !loading && !herdr.checking?.() && herdr.setShared) {
      const ledger = agentLedger(stored);
      const next = {live: live.map(a => ({address: a.address, provider: a.provider, cwd: a.cwd})),
        closed: trackClosed(ledger.live ?? this.live, live, ledger.closed)};
      if (JSON.stringify(next) !== JSON.stringify(stored)) herdr.setShared(AGENTS_KEY, next);
    }
    this.liveKey = key; this.live = live;
    // Validated and expired on every render; an agent that came back is no longer "closed".
    this.closed = agentLedger(herdr.shared?.(AGENTS_KEY)).closed.filter(c => !live.some(a => a.provider === c.provider && samePath(a.cwd, c.cwd)));
  }
  liveFor(row) { return liveMatch(row, this.data.rows, this.live); }
  goToAgent(agent, cx) {
    run("agent.focus", { terminal: agent.terminal });
    if (this.overlay) closeOverlay(this.overlay);
    cx.notify();
  }
  openClosed(entry, cx) {
    if (this.busy) return;
    this.hubView = "history"; this.settings = false; this.detail = null;
    this.provider = entry.provider; this.project = entry.cwd; this.profile = "";
    this.query = ""; this.search.set_value(""); this.archived = false; this.removed = false; this.oldest = false; this.offset = 0;
    this.openPending = true;
    // The agent may have written a conversation the index hasn't seen: scan when the last scan predates the close.
    if (!(Date.parse(this.data.lastScan || "") >= entry.closedAt)) this.refresh(cx);
    else this.load(cx);
  }
  clearClosed(cx) {
    const ledger = agentLedger(herdr.shared?.(AGENTS_KEY));
    herdr.setShared?.(AGENTS_KEY, {live: ledger.live ?? [], closed: []}); this.closed = []; cx.notify();
  }
  finishOperation(cx) {
    this.busy = false;
    this.scanning = false;
    if (this.reloadPending) { this.reloadPending = false; this.load(cx); }
    cx.notify();
  }
  refresh(cx, content = false) {
    if (this.hubView === "usage" && !this.settings && !content) { this.loadUsage(cx, true); return; }
    if (this.busy) return;
    this.busy = true; this.scanning = true; this.scanCancelled = false; this.error = "";
    this.notice = content ? "Indexing a bounded pass through opted-in profiles." : "Scanning approved roots; original histories stay read-only.";
    cx.notify();
    cx.spawn(async (cx) => {
      try {
        let remaining = 0, batches = 0;
        do {
          const result = await this.rpc({ action: "refresh", content });
          const snapshot = requestFor(this);
          this.publishList(await this.rpc(snapshot), snapshot);
          remaining = Math.max(0, ...result.statuses.map(s => s.remaining || 0));
          this.notice = "Batch " + (++batches) + " · " + remaining + " sources remaining" + (content ? ". Huge histories may need another index pass." : "");
          cx.notify();
        } while (remaining > 0 && !this.scanCancelled && batches < 2000);
        if (this.scanCancelled) this.notice = "Stopped after the current batch; indexed results are preserved.";
        else if (remaining > 0) this.notice = "This pass is finished. Refresh again to process remaining sources.";
        else this.notice = content ? "Search index updated. See Details for conversation coverage." : "History refreshed.";
      } catch (error) { this.error = safeText(error.message, 500); }
      finally { this.afterList(cx); this.finishOperation(cx); }
    });
  }
  choose(row, cx) {
    this.detail = row; this.detailSection = "conversation"; this.preview = null; this.target = row.targets.length === 1 ? row.targets[0] : "";
    this.alias.set_value(row.alias || ""); this.projectConfirm.set_value(""); cx.notify();
    this.loadPreview(row,cx);
  }

  usageRequest() {
    return {action:"usage",period:this.usagePeriod,provider:this.usageProvider,profile:this.usageProfile,
      start:this.usageFields.start.value(),end:this.usageFields.end.value(),trim:this.usageTrim,model:this.usageModel};
  }
  switchView(name, cx) {
    if(this.busy)return;
    this.hubView=name; this.settings=false; this.error=""; this.notice="";
    if(name==="usage")this.loadUsage(cx); else cx.notify();
  }
  loadUsage(cx, refresh=false, mutation=null) {
    if(this.busy)return;
    const snapshot=this.usageRequest();
    const mutationAction=mutation?.action,removingRate=mutation?.rate===null;
    // Trimming changes only the average. Retain the same rows while it loads
    // so a control near the bottom does not collapse the scroll body to zero.
    const key=JSON.stringify({...snapshot,trim:false});
    if(this.usageSelectionKey!==key)this.usageData=null;
    this.usageSelectionKey=key;
    this.busy=true;this.usageLoading=true;this.error="";this.scanning=refresh;this.scanCancelled=false;
    if(refresh)this.notice="Reading recorded usage from approved history folders. Conversation search stays unchanged.";
    cx.notify();
    cx.spawn(async cx=>{
      try {
        if(refresh) {
          let left=0,passes=0;
          do {
            const found=await this.rpc({action:"refresh",content:false,profile:snapshot.profile});
            left=Math.max(0,...found.statuses.map(s=>s.remaining||0));
            this.notice="Discovering local histories · "+left+" remaining";cx.notify();
          } while(left>0 && !this.scanCancelled && ++passes<200);
        }
        let passes=0;
        do {
          const action=mutation?.action || (refresh&&!this.scanCancelled?"usage-refresh":"usage");
          this.usageData=await this.rpc({...snapshot,action,...mutation});
          mutation=null;
          this.notice=refresh?"Usage batch "+(++passes)+" · "+this.usageData.pending+" sources remaining":"";
          cx.notify();
        } while(refresh && this.usageData.pending>0 && this.usageData.advanced>0 && !this.scanCancelled && passes<200);
        if(refresh)this.notice=this.scanCancelled?"Stopped after this batch. Recorded totals are saved; refresh to continue.":
          this.usageData.pending?"Some sources still need a refresh. See coverage below.":"Recorded usage refreshed. See coverage for unavailable or partial histories.";
        else if(mutationAction==="usage-price")this.notice=removingRate?"Local model rate removed. Unknown prices stay unavailable.":"Local model rates saved. Estimates have been recalculated.";
        else if(mutationAction==="usage-clear")this.notice="Numeric usage cache cleared. Local model rates are retained.";
        if(refresh) {const request=requestFor(this);this.publishList(await this.rpc(request),request);this.afterList(cx);}
      } catch(error){this.error=safeText(error.message,500);}
      finally{this.usageLoading=false;this.finishOperation(cx);}
    });
  }
  editUsageRate(key, cx) {
    const split=key.indexOf(":");this.usageRateProvider=key.slice(0,split);this.usagePrices=true;
    this.usageFields.model.set_value(key.slice(split+1));
    const rate=this.usageData?.rates?.[key];
    for(const name of ["input","output","cacheRead","cacheWrite"])this.usageFields[name].set_value(rate?String(rate[name]):"");
    this.usageScroll?.scroll_to_item(0);
    cx.notify();
  }
  saveUsageRate(cx, remove=false) {
    const model=this.usageFields.model.value().trim(),rate={};
    if(!model){this.error="Enter the exact model identifier before saving rates.";this.usageFields.model.focus();cx.notify();return;}
    for(const name of ["input","output","cacheRead","cacheWrite"]) {
      const raw=this.usageFields[name].value().trim(),value=Number(raw);
      if(!remove && (!raw || !Number.isFinite(value) || value<0 || value>1000000)) {
        this.error="Enter all four USD rates per million tokens. Use 0 only when you know that channel is free.";
        this.usageFields[name].focus();cx.notify();return;
      }
      rate[name]=value;
    }
    this.loadUsage(cx,false,{action:"usage-price",rateProvider:this.usageRateProvider||"claude",rateModel:model,rate:remove?null:rate});
  }
  copyUsage(cx) {
    if(!this.usageData)return;
    const {totals,start,end,coverage}=this.usageData;
    cx.write_to_clipboard(JSON.stringify({kind:"Herdr Session Hub recorded local usage",start,end,timezone:"UTC",totals,
      costNote:"Known API-equivalent USD cost, not subscription billing. See pricedEvents coverage.",coverage},null,2));
    this.notice="Aggregate report copied. It contains no transcript text, paths or profile names.";cx.notify();
  }
  loadPreview(row,cx) {
    const generation = ++this.previewGeneration;
    const current = () => this.detail?.key === row.key && generation === this.previewGeneration;
    this.previewLoading = true; this.previewError = ""; cx.notify();
    cx.spawn(async cx=>{
      try { const result=await this.rpc({action:"preview",key:row.key}); if(current())this.preview=result; }
      catch(error){if(current())this.previewError=safeText(error.message,400);}
      finally {if(current())this.previewLoading=false;cx.notify();}
    });
  }
  annotate(cx, patch) { this.perform(cx, { action: "annotate", key: this.detail.key, ...patch }); }
  newProfile(cx, provider = this.formProvider) {
    this.formProvider = provider; this.profileDraft = {}; this.editingProfile = null;
    this.formOpen = true; this.advanced = false; this.error = "";
    for (const field of Object.values(this.formFields)) field.set_value("");
    this.profileEditor.set_value(""); cx.notify();
  }
  cancelProfile(cx) {
    this.formOpen = false; this.profileDraft = {}; this.editingProfile = null;
    this.advanced = false; this.error = ""; cx.notify();
  }
  editProfile(profile, cx) {
    this.profileDraft = { ...profile }; this.formProvider = profile.provider; this.formOpen = true;
    this.editingProfile = profile.id; this.advanced = false; this.error = "";
    for (const [name, field] of Object.entries(this.formFields)) field.set_value(name === "root" ? profile.roots?.[0] || "" : profile[name] || "");
    this.profileEditor.set_value(JSON.stringify(profile, null, 2)); cx.notify();
  }
  saveProfile(cx) {
    const value = name => this.formFields[name].value().trim();
    const missing = !/^[a-zA-Z0-9_-]{1,60}$/.test(value("id")) ? ["id", "Use a profile ID with 1–60 letters, numbers, hyphens or underscores."]
      : !value("root") ? ["root", "Choose the folder containing this profile's session histories."]
      : !value("configHome") ? ["configHome", "Choose this profile's account / config folder."] : null;
    if (missing) { this.error = missing[1]; this.formFields[missing[0]].focus(); cx.notify(); return; }
    const p = { ...this.profileDraft, provider: this.formProvider, id: value("id"), label: value("label"),
      roots: [value("root"), ...(this.profileDraft.roots || []).slice(1)], configHome: value("configHome"), executable: value("executable"),
      launchScript: value("launchScript") || undefined, content: !!this.profileDraft.content, enabled: this.profileDraft.enabled !== false };
    p.projectPath = this.formProvider === "gemini" ? value("projectPath") : undefined;
    // Directory mappings are derived by the helper, never silently inherited from an edited provider.
    delete p.env;
    this.persistProfile(cx, p);
  }
  saveProfileJson(cx) {
    let profile;
    try { profile = JSON.parse(this.profileEditor.value()); }
    catch (_) { this.error = "Profile JSON is invalid"; cx.notify(); return; }
    if (!profile || Array.isArray(profile) || typeof profile !== "object") {
      this.error = "Profile JSON must be an object"; cx.notify(); return;
    }
    this.persistProfile(cx, profile);
  }
  persistProfile(cx, profile) {
    if ((this.editingProfile && profile.id !== this.editingProfile) ||
        (!this.editingProfile && this.data.profiles.some(p => p.id === profile.id))) {
      this.error = "That profile ID is already in use or differs from the profile being edited. Cancel and edit that profile instead.";
      cx.notify(); return;
    }
    this.perform(cx, { action: "profile-save", profile }, () => {
      this.cancelProfile(cx); this.notice = "Profile saved. Check its command version, then refresh history.";
    });
  }
  chooseFolder(cx, field) {
    cx.spawn(async cx => {
      try { const folder = await pickFolder({ prompt: field === "root" ? "Choose the session-history folder" : "Choose this profile's account / config folder" }); if (folder) this.formFields[field].set_value(folder); }
      catch (_) { this.error = "Folder selection failed"; }
      cx.notify();
    });
  }
  portableTerminal(cx, action, apply = false) {
    const space = spaces().find(s => s.id === focused()?.space && !s.machine);
    const path = this.bundlePath.value().trim();
    if (!space || !this.launchCompatible || !path) { this.error = "Choose a local Herdr space and an absolute bundle file path"; cx.notify(); return; }
    run("tab.new", { space: space.id, name: "Session Hub metadata " + action, folder: this.runtime.base,
      argv: [this.runtime.python, "-I", this.runtime.helper, "--state", this.runtime.state, action, path, ...(apply ? ["--apply"] : [])] });
    this.notice = "An offline metadata terminal was requested. Enter the passphrase there; no transcripts are exported."; cx.notify();
  }
  resume(cx) {
    if (!this.launchCompatible) { this.error = "Continuing requires the tested Herdr SDK (" + TESTED_HERDR.slice(10) + ")"; cx.notify(); return; }
    const row = this.detail;
    if (this.liveFor(row)?.exact) { this.error = "An agent is open in this conversation's project, probably on this conversation. Go to it instead of starting a second copy."; cx.notify(); return; }
    const space = spaces().find(s => s.id === focused()?.space && !s.machine);
    if (!space) { this.error = "Select a local Herdr space before resuming"; cx.notify(); return; }
    this.perform(cx, { action: "resume", key: row.key, profile: this.target }, (spec) => {
      run("tab.new", launchArgs(spec, row, space.id));
      this.notice = "Native resume requested — continuity is unverified. Check the session ID and previous context in the agent.";
    });
  }
  key(event, cx) {
    if (event.key === "escape") {
      if (this.settings && this.formOpen) this.cancelProfile(cx);
      else { this.detail = null; this.settings = false; cx.notify(); }
    }
    if (event.key === "f5") { this.refresh(cx); cx.stop_propagation(); }
    if (this.hubView === "history" && ((event.key === "f" && event.modifiers?.control) || (event.key === "/" && !this.activeInput))) {
      this.search.focus(); cx.stop_propagation();
    }
    if (this.hubView === "history" && !this.activeInput && !this.detail && ["up", "down"].includes(event.key)) {
      const delta = event.key === "up" ? -1 : 1;
      this.selected = Math.max(0, Math.min(this.data.rows.length - 1, (this.selected ?? -1) + delta));
      cx.notify(); cx.stop_propagation();
    }
    if (this.hubView === "history" && !this.activeInput && event.key === "enter" && !this.detail && this.data.rows[this.selected]) this.choose(this.data.rows[this.selected], cx);
  }

  render(cx) {
    if (this.isTabHost) return renderTabs.call(this, cx);
    this.observeAgents();
    return renderPanel(this, cx, theme());
  }
}
