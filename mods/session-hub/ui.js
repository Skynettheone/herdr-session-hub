import { div, svg, image } from "gpui-kit";
import { h_flex, v_flex, Button, Input, Textarea } from "gpui-base";
import { semanticTheme, safeText, groupRows, providers, providerName, projectName, shortTime, canPage, historyCapability, sessionProfiles } from "./model.js";
import { renderUsage } from "./usage.js";

// "5m ago" for the recently closed shelf; the ledger drops closures older than a day on every render.
function ago(at, now = Date.now()) {
  const minutes = Math.max(0, Math.round((now - at) / 60000));
  return minutes < 1 ? "just now" : minutes < 60 ? minutes + "m ago" : Math.round(minutes / 60) + "h ago";
}

export function renderPanel(v, cx, rawTheme) {
  const t = semanticTheme(rawTheme), wide = (v.width || 380) >= 760;
  // Bare: docked beside bare Files/Changes, the layout's sheet shows through (Herdr 0.1.19+).
  const base = v.bare ? t.background : t.chrome;
  const text = (value, color = t.foreground, size = 12) => div().min_w(0).text_size(size).text_color(color).child(safeText(value, 4000));
  const icon = (name, color = t.muted, size = 14) => svg("mods/session-hub/icons/" + name + ".svg").w(size).h(size).flex_none().text_color(color);
  const agentIcon = (key, size = 14) => {
    const agent = v.agents.find(p => p.key === key);
    if (!agent?.icon) return icon("history", t.muted, size);
    // Herdr's Program.tint is authoritative: masks follow the active theme;
    // full-color provider artwork keeps its original colors, like Herdr's menu.
    return (agent.tint ? svg(agent.icon).text_color(t.foreground) : image(agent.icon)).w(size).h(size).flex_none();
  };
  const badge = (label, color = t.muted) => text(label, color, 10).px(5).py(2).rounded(4).bg(t.raised);
  const button = (id, label, action, options = {}) => {
    const disabled = !!options.disabled || (v.busy && id !== "cancel-scan");
    const el = Button.new(id).accessibility_label(options.label || label).disabled(disabled).selected(!!options.selected)
      .h(options.height || 28).px(options.iconOnly ? 7 : 9).flex().items_center().justify_center().gap(6).rounded(6).text_size(11.5)
      .text_color(disabled ? t.dim : options.primary ? t.solid_foreground : options.selected ? t.accent : t.foreground)
      .when(!!options.primary, e => e.bg(disabled ? t.raised : t.solid))
      .when(!!options.selected && !options.primary, e => e.bg(t.selected))
      .when(!!options.outline, e => e.border_1().border_color(t.border))
      .when(disabled, e => e.cursor_not_allowed()).when(!disabled, e => e.cursor_pointer().hover(s => s.bg(options.primary ? t.solid : t.hover)))
      .on_click((_event, cx) => { if (!disabled) action(cx); });
    if (options.icon) el.child(icon(options.icon, options.primary ? t.solid_foreground : options.selected ? t.accent : t.muted));
    if (options.agent) el.child(agentIcon(options.agent));
    if (!options.iconOnly) el.child(label);
    return el;
  };
  const input = (state, id) => div().id(id || "field-" + (state === v.search ? "search" : "input")).h(34).min_w(0).flex_none().px(10)
    .flex().items_center().rounded(7).bg(t.surface).border_1().border_color(state === v.search && v.searchFocused ? t.accent : t.input)
    .on_click(() => state.focus())
    .child(Input.new(state).w_full().text_size(12).text_color(t.foreground));
  const label = value => text(value, t.muted, 11).font_medium();
  const section = (title, description) => v_flex().flex_none().gap(10).p(14).rounded(9).bg(t.surface).border_1().border_color(t.border)
    .child(text(title, t.foreground, 13).font_semibold()).when(!!description, e => e.child(text(description, t.muted, 11.5)));
  const empty = (title, description, action) => v_flex().items_center().justify_center().gap(10).p(24).flex_1().min_h(150)
    .child(div().p(12).rounded(12).bg(t.surface).child(icon("history", t.muted, 24)))
    .child(text(title, t.foreground, 14).font_semibold()).child(text(description, t.muted).text_center())
    .when(!!action, e => e.child(action));
  const profilesFor = row => sessionProfiles(row,v.data.profiles).map(p=>p.label).join(", ");
  const root = v_flex().id("session-hub-root").track_focus(v.handle).on_key_down((e, cx) => v.key(e, cx))
    .on_size_change((size, cx) => { if (Math.abs((v.width || 0) - size.width) > 1) { v.width = size.width; cx.notify(); } })
    .size_full().min_w(0).min_h(0).overflow_hidden().bg(base).when(!v.bare, e => e.rounded(10).border_1().border_color(t.border)).text_color(t.foreground).text_size(12);
  const back = v.settings || (v.hubView !== "usage" && v.detail && !wide);
  // A two-way switch; the selected side reads as the panel's title.
  const views = h_flex().id("hub-views").p(2).gap(2).rounded(8).border_1().border_color(t.border).flex_none()
    .child(button("view-history","History",cx=>v.switchView("history",cx),{selected:v.hubView!=="usage",height:24,label:"History, "+v.data.total+" conversations"})
      .child(text(String(v.data.total),v.hubView!=="usage"?t.accent:t.dim,10.5)))
    .child(button("view-usage","Usage",cx=>v.switchView("usage",cx),{selected:v.hubView==="usage",height:24}));
  root.child(h_flex().h(v.bare ? 38 : 46).flex_none().px(v.bare ? 8 : 12).gap(8).items_center().when(!v.bare, e => e.border_b_1().border_color(t.border))
    .child(back ? button("back", "Back to history", cx => { v.settings = false; v.detail = null; cx.notify(); }, {icon:"back",iconOnly:true}) : image("mods/session-hub/assets/herdr-logo.svg").w(v.bare ? 18 : 22).h(v.bare ? 18 : 22).rounded(5).flex_none())
    .child(v.settings ? text("History settings",t.foreground,v.bare ? 13 : 14).font_semibold() : views)
    .child(div().flex_1())
    .when(!!v.overlay,e=>e.child(button("dock-sidebar","Dock as side panel",cx=>v.dockSidebar(cx),{icon:"sidebar",iconOnly:true})))
    .child(button("refresh", v.busy ? "Working" : v.hubView === "usage" ? "Refresh recorded usage" : "Refresh history", cx => v.refresh(cx), {icon:"refresh",iconOnly:true}))
    .child(button("settings", "History settings", cx => { v.settings = !v.settings; v.detail = null; cx.notify(); }, {icon:"settings",iconOnly:true,selected:v.settings}))
    .when(!!v.panel,e=>e.child(button("collapse-history","Collapse History",()=>v.collapsePanel(),{icon:"sidebar",iconOnly:true}))));
  if (v.error) root.child(h_flex().px(13).py(9).gap(8).items_center().bg(t.surface).border_b_1().border_color(t.border)
    .child(icon("alert",t.blocked)).child(text(v.error,t.blocked,11.5).flex_1())
    .child(button("dismiss-error","Dismiss error",cx=>{v.error="";cx.notify();},{icon:"close",iconOnly:true})));
  if (v.scanning) root.child(h_flex().px(12).py(7).gap(7).items_center().bg(t.surface)
    .child(icon("refresh",t.accent).spin(900)).child(text(v.notice,t.muted,11).flex_1())
    .child(button("cancel-scan","Stop",cx=>{v.scanCancelled=true;cx.notify();})));
  else if (v.notice) root.child(h_flex().px(13).py(7).gap(8).items_center().border_b_1().border_color(t.border)
    .child(text(v.notice,t.muted,11).flex_1()).child(button("dismiss-notice","Dismiss",cx=>{v.notice="";cx.notify();},{icon:"close",iconOnly:true})));

  function listPane() {
    const pane = v_flex().min_h(0).min_w(0).flex_1();
    const tuned = !!v.profile || v.archived || v.removed || v.oldest || v.fullText;
    pane.child(v_flex().flex_none().px(10).pt(v.bare ? 4 : 10).pb(6).gap(6)
      .child(h_flex().gap(4).items_center()
        .child(h_flex().id("history-search-input").flex_1().min_w(0).h(32).px(10).gap(8).items_center().rounded(7).bg(t.surface).border_1().border_color(v.searchFocused?t.accent:t.input)
          .on_click(()=>v.search.focus())
          .child(icon("search")).child(Input.new(v.search).flex_1().min_w(0).text_size(12).text_color(t.foreground))
          .when(!!v.query, e=>e.child(button("clear-search","Clear search",cx=>{v.search.set_value("");v.query="";v.offset=0;v.load(cx);},{icon:"close",iconOnly:true,height:22}))))
        .child(button("more-filters",tuned?"View options (filters on)":"View options",cx=>{v.moreFilters=!v.moreFilters;cx.notify();},{icon:"more",iconOnly:true,height:32,selected:v.moreFilters||tuned})))
      // One line of providers: the selected one is named, the rest by their mark once Herdr has
      // supplied it. Until then every chip is named, so no two chips look alike.
      .child(h_flex().id("provider-filter").gap(2).items_center().overflow_x_scroll().children(providers.map(p=>{
        const name=p==="all"?"All providers":p==="claude"?"Claude":providerName(p), on=v.provider===p;
        const marked=p!=="all"&&!!v.agents.find(a=>a.key===p)?.icon;
        return button("provider-"+p,p==="all"?"All":name,cx=>{v.provider=p;v.offset=0;v.load(cx);},
          {selected:on,height:26,agent:p==="all"?null:p,iconOnly:marked&&!on,label:"Show "+name}).flex_none().tooltip(name);
      }))));
    if (v.moreFilters) pane.child(v_flex().mx(10).mb(8).p(10).gap(8).rounded(8).bg(t.surface).border_1().border_color(t.border)
      .child(text("Profile",t.muted,10.5).font_medium())
      .child(h_flex().gap(4).flex_wrap()
        .child(button("profile-all","All profiles",cx=>{v.profile="";v.offset=0;v.load(cx);},{selected:!v.profile,outline:true,height:26}))
        .children(v.data.profiles.map(p=>button("profile-"+p.id,p.label,cx=>{v.profile=p.id;v.offset=0;v.load(cx);},{selected:v.profile===p.id,outline:true,height:26}))))
      .child(text("Show",t.muted,10.5).font_medium())
      .child(h_flex().gap(4).flex_wrap()
        .child(button("archive-filter","Archived only",cx=>{v.archived=!v.archived;v.offset=0;v.load(cx);},{icon:"archive",selected:v.archived,outline:true,height:26}))
        .child(button("removed-filter","Include removed",cx=>{v.removed=!v.removed;v.load(cx);},{selected:v.removed,outline:true,height:26}))
        .child(button("fts-filter","Search conversation text",cx=>{v.fullText=!v.fullText;v.offset=0;v.load(cx);},{selected:v.fullText,outline:true,height:26}))
        .child(button("sort",v.oldest?"Oldest first":"Recent first",cx=>{v.oldest=!v.oldest;v.load(cx);},{icon:"sort",outline:true,height:26})))
      .when(v.fullText,e=>e.child(text("Content search uses only profiles you opted in to index.",t.muted,11))));
    // Active narrowing stays visible after the options close, each with its own way out.
    const chip=(id,glyph,value,label,clear)=>h_flex().h(24).pl(8).pr(2).gap(6).items_center().rounded(6).bg(t.selected).min_w(0)
      .child(icon(glyph,t.accent,12)).child(text(value,t.foreground,11).truncate()).child(button(id,label,clear,{icon:"close",iconOnly:true,height:20}));
    const profileLabel=v.data.profiles.find(p=>p.id===v.profile)?.label;
    if (v.project || profileLabel || v.archived) pane.child(h_flex().px(10).pb(6).gap(4).flex_wrap()
      .when(!!v.project,e=>e.child(chip("clear-project","folder",projectName(v.project),"Show every project",cx=>{v.project="";v.offset=0;v.load(cx);})))
      .when(!!profileLabel,e=>e.child(chip("clear-profile","profiles",profileLabel||"","Show every profile",cx=>{v.profile="";v.offset=0;v.load(cx);})))
      .when(v.archived,e=>e.child(chip("clear-archived","archive","Archived","Show current conversations",cx=>{v.archived=false;v.offset=0;v.load(cx);}))));
    const closed = !v.project && !v.query && !v.archived ? v.closed.slice(0, 3) : [];
    if (closed.length) pane.child(v_flex().mx(10).mb(6).p(6).gap(2).rounded(8).bg(t.surface).border_1().border_color(t.border)
      .child(h_flex().gap(6).items_center().px(2)
        .child(text("Recently closed",t.muted,10.5).font_medium().flex_1())
        .child(button("clear-closed","Clear recently closed",cx=>v.clearClosed(cx),{icon:"close",iconOnly:true,height:21})))
      .children(closed.map((entry,i)=>Button.new("closed-"+i).accessibility_label("Reopen the newest "+providerName(entry.provider)+" conversation in "+projectName(entry.cwd))
        .w_full().h(30).px(6).flex().gap(8).items_center().rounded(6).disabled(v.busy)
        .when(!v.busy,e=>e.cursor_pointer().hover(s=>s.bg(t.hover))).on_click((_e,cx)=>{if(!v.busy)v.openClosed(entry,cx);})
        .child(agentIcon(entry.provider,14))
        .child(text(projectName(entry.cwd),t.foreground,11.5).font_medium().truncate())
        .child(text(providerName(entry.provider),t.muted,10.5).flex_none())
        .child(div().flex_1())
        .child(text(ago(entry.closedAt),t.dim,10)).child(icon("chevron-right",t.dim,10)))));
    const body = v_flex().id("history-list").flex_1().min_h(0).overflow_y_scrollbar().px(6).pb(6).gap(3);
    if (v.loading) body.child(empty("Loading history","Reading your local index…"));
    else if (!v.data.rows.length) body.child(empty(v.data.profiles.length?"No conversations match":"Your history, in one place",
      v.data.profiles.length?"Try another provider or clear your filters. Refresh to find new conversations.":"Connect a provider profile to browse conversations from this computer.",
      button("empty-action",v.data.profiles.length?"Clear filters":"Add a profile",cx=>{
        if(!v.data.profiles.length){v.settings=true;v.formOpen=true;}
        else{v.provider="all";v.profile="";v.query="";v.search.set_value("");v.archived=false;v.removed=false;v.load(cx);}cx.notify();
      },{primary:true})));
    for(const group of groupRows(v.data.rows,v.collapsed)) {
      body.child(Button.new("group-"+group.path).accessibility_label("Project "+group.path).h(28).w_full().flex_none().px(7).mt(2).flex().gap(7).items_center()
        .text_color(t.muted).cursor_pointer().on_click((_e,cx)=>{v.collapsed[group.path]=!v.collapsed[group.path];cx.notify();})
        .child(icon(group.collapsed?"chevron-right":"chevron-down",t.muted,10)).child(icon("folder",t.muted,13))
        .child(text(projectName(group.path),t.muted,11).font_medium().flex_1().truncate()).child(text(String(group.rows.length),t.dim,10)));
      if(!group.collapsed) for(const row of group.rows) {
        const selected = v.detail?.key===row.key || v.data.rows[v.selected]?.key===row.key;
        const live = v.liveFor(row)?.exact;
        body.child(Button.new("session-"+row.key).accessibility_label(row.title+"; "+providerName(row.provider)+"; "+profilesFor(row))
          .relative().w_full().h(58).flex_none().px(9).flex().gap(10).items_center().rounded(8).bg(selected?t.selected:base).cursor_pointer()
          .hover(s=>s.bg(t.hover)).on_click((_e,cx)=>v.choose(row,cx))
          .when(live,e=>e.child(div().absolute().left(0).top(12).bottom(12).w(2).rounded(1).bg(t.working)))
          .child(div().w(28).h(28).flex_none().flex().items_center().justify_center().rounded(7).bg(t.surface)
            .child(agentIcon(row.provider,18)))
          .child(v_flex().flex_1().min_w(0).gap(4)
            .child(text(row.title,t.foreground,12.5).font_medium().truncate())
            .child(h_flex().gap(5).items_center().child(text(providerName(row.provider),t.muted,10.5))
              .when(!!profilesFor(row),e=>e.child(text("·",t.dim,10)).child(text(profilesFor(row),t.muted,10.5).truncate()))
              .child(div().flex_1())
              .when(live,e=>e.child(h_flex().id("live-"+row.key).gap(4).items_center().tooltip("A "+providerName(row.provider)+" agent is open in this project")
                .child(div().size(6).rounded(3).bg(t.working)).child(text("Live",t.foreground,10).font_medium())))
              .when(!live&&!!row.stale,e=>e.child(text("Stale",t.blocked,10))).when(!live&&!row.stale,e=>e.child(text(shortTime(row.lastConversationAt),t.muted,10))))));
      }
    }
    pane.child(body);
    const page=canPage(v.offset,v.data.total);
    pane.child(h_flex().h(35).flex_none().px(10).gap(5).items_center().border_t_1().border_color(t.border)
      .child(text(v.data.total?`${v.offset+1}–${Math.min(v.offset+60,v.data.total)} of ${v.data.total}`:"No conversations",t.muted,10.5).flex_1())
      .child(button("previous","Previous page",cx=>{v.offset=Math.max(0,v.offset-60);v.load(cx);},{icon:"back",iconOnly:true,disabled:!page.previous}))
      .child(button("next","Next page",cx=>{v.offset+=60;v.load(cx);},{icon:"forward",iconOnly:true,disabled:!page.next})));
    return pane;
  }

  function detailPane(row) {
    if(!row) return empty("Pick a conversation","Read its history, choose a profile, and continue in a new Herdr tab.").h_full();
    const profile=v.data.profiles.find(p=>p.id===v.target), trusted=profile?.trustedProjects?.includes(row.cwd);
    const pane=v_flex().flex_1().h_full().min_w(0).min_h(0).bg(t.surface);
    pane.child(v_flex().px(16).pt(15).pb(11).gap(9).flex_none()
      .child(text(row.title,t.foreground,15).font_semibold())
      .child(h_flex().gap(6).items_center().child(icon("folder",t.muted,13))
        .child(text(projectName(row.cwd),t.muted,11.5).truncate().flex_1())
        .child(button("copy-cwd","Copy project path",cx=>{cx.write_to_clipboard(row.cwd||"");v.notice="Project path copied";cx.notify();},{icon:"copy",iconOnly:true})))
      .child(h_flex().gap(6).items_center().flex_wrap().child(agentIcon(row.provider)).child(text(providerName(row.provider),t.muted,11.5))
        .children(sessionProfiles(row,v.data.profiles).map(p=>row.targets.length===1?badge("Profile: "+p.label)
          :button("target-"+p.id,p.label,cx=>{v.target=p.id;cx.notify();},{label:"Continue with profile: "+p.label,selected:v.target===p.id,height:24})))));
    pane.child(h_flex().px(12).gap(3).border_b_1().border_color(t.border)
      .child(button("conversation-tab","Conversation",cx=>{v.detailSection="conversation";cx.notify();},{selected:!v.detailSection||v.detailSection==="conversation"}))
      .child(button("details-tab","Details",cx=>{v.detailSection="details";cx.notify();},{selected:v.detailSection==="details"}))
      .child(button("organize-tab","Organize",cx=>{v.detailSection="organize";cx.notify();},{selected:v.detailSection==="organize"})));
    const scroll=v_flex().id("detail-body").flex_1().min_h(0).overflow_y_scrollbar().p(14).gap(12);
    if(v.detailSection==="details") {
      for(const [name,value] of [["Session ID",row.nativeId],["Project path",row.cwd||"Unknown"],["Source",row.sourcePath],["Last conversation",row.lastConversationAt||"Unknown"],
        ["Timestamp coverage",row.timestampCoverage],["File changed",row.fileModifiedAt||"Unknown"],["Content indexed",`${row.indexBytes||0} bytes · ${row.indexComplete?"complete":"partial / not indexed"}`],
        ["Resume outcome",row.receipt?.state||"Not requested"],["Content limits",row.contentWarning||"See timestamp and index coverage"]]) scroll.child(v_flex().gap(4).child(label(name)).child(text(value,t.foreground,11.5)));
      scroll.child(button("copy-id","Copy session ID",cx=>{cx.write_to_clipboard(row.nativeId);v.notice="Session ID copied";cx.notify();},{icon:"copy",outline:true}));
    } else if(v.detailSection==="organize") {
      scroll.child(section("Display name","Only changes the name shown in Session Hub.").child(input(v.alias,"alias-input"))
        .child(button("save-alias","Save name",cx=>v.annotate(cx,{alias:v.alias.value()}),{primary:true}))
        .child(button("reset-alias","Use original name",cx=>{v.alias.set_value("");v.annotate(cx,{alias:""});},{outline:true}))
        .child(text("Leave the name empty to show the provider's original title.",t.muted,11)));
      scroll.child(section("Organization","Your provider's conversation stays unchanged.")
        .child(h_flex().gap(6).flex_wrap().child(button("archive",row.archived?"Unarchive":"Archive",cx=>v.annotate(cx,{archived:!row.archived}),{icon:"archive",outline:true}))
          .child(button("remove",row.removed?"Restore to history":"Remove from Hub",cx=>v.annotate(cx,{removed:!row.removed}),{outline:true})))
        .child(text("Original deletion is unavailable in this version.",t.muted,11)));
      scroll.child(section("Portable organization","Apply labels and archive state from an encrypted metadata import.")
        .child(button("detail-portable","Review imported metadata",cx=>v.perform(cx,{action:"portable-list"},r=>{v.portable=r;}),{outline:true}))
        .children([...(v.portable?.foreign||[]),...(v.portable?.conflicts||[])].filter(i=>i.provider===row.provider&&i.nativeId===row.nativeId).map((item,i)=>v_flex().gap(7)
          .child(text("Incoming name: "+(item.alias||"(empty)"),t.muted))
          .child(h_flex().gap(5).flex_wrap()
            .child(button("portable-keep-"+i,"Keep local",cx=>v.perform(cx,{action:"portable-apply",key:row.key,portableKey:item.key,conflictChoice:"keep-local"}),{outline:true}))
            .child(button("portable-use-"+i,"Use imported",cx=>v.perform(cx,{action:"portable-apply",key:row.key,portableKey:item.key,conflictChoice:"use-imported"}),{primary:true}))))));
    } else {
      scroll.child(h_flex().gap(7).items_center().child(icon("lock",t.muted,12)).child(text("Read-only preview · "+(v.preview?.partial?"partial history":"text messages only"),t.muted,10.5).flex_1())
        .child(button("preview","Reload preview",cx=>v.loadPreview(row,cx),{icon:"refresh",iconOnly:true})));
      if(v.previewLoading) scroll.child(text("Loading conversation…",t.muted));
      else if(v.previewError) scroll.child(text(v.previewError,t.blocked,11.5));
      else if(!v.preview?.messages?.length) scroll.child(empty("No preview available","Metadata is still available in Details."));
      for(const [i,m] of (v.preview?.messages||[]).entries()) scroll.child(v_flex().id("turn-"+i).flex_none().p(12).gap(8).rounded(8).bg(m.role==="user"?t.raised:t.surface)
        .when(m.role!=="user",e=>e.border_1().border_color(t.border))
        .child(text(m.role==="user"?"You":"Assistant",m.role==="user"?t.accent:t.muted,10.5).font_medium())
        .child(text(m.text,t.foreground,12).line_height("18px")));
      if(v.preview?.partial) scroll.child(text("This bounded excerpt is not the complete provider context.",t.muted,11));
    }
    pane.child(scroll);
    const resumeArea=v_flex().flex_none().p(12).gap(8).border_t_1().border_color(t.border).bg(base);
    const running=v.liveFor(row);
    if(running) {
      resumeArea.child(h_flex().gap(8).items_center().p(9).rounded(7).bg(t.surface).border_1().border_color(t.border)
        .child(div().size(7).rounded(4).flex_none().bg(running.exact?t.working:t.idle))
        .child(v_flex().flex_1().min_w(0).gap(2)
          .child(text(running.exact?"Likely running in Herdr now":"Another "+providerName(row.provider)+" agent is working in this project",t.foreground,11.5).font_medium())
          .child(text(running.exact?"A "+providerName(row.provider)+" agent is open in this project, probably on this conversation. Go to it instead of starting a second copy.":"Continuing here would run two agents in one folder.",t.muted,10.5)))
        .child(button("go-to-agent","Go to agent",cx=>v.goToAgent(running.agent,cx),{primary:running.exact,outline:!running.exact,icon:"forward"})));
      if(running.exact) { pane.child(resumeArea); return pane; }
    }
    if(row.stale) resumeArea.child(text("This source is stale. Refresh before continuing.",t.blocked,11));
    else if(!v.target) resumeArea.child(text("Choose the profile to continue with.",t.muted,11));
    else if(!profile?.versionVerified) resumeArea.child(h_flex().gap(6).items_center()
      .child(text("Check this profile's installed command first.",t.muted,11).flex_1())
      .child(button("verify-"+profile.id,"Check version",cx=>v.perform(cx,{action:"verify-version",profile:profile.id},r=>{v.notice=r.verified?"Provider command verified":"Command version is unsupported";}),{outline:true})));
    else if(!trusted) resumeArea.child(v_flex().gap(6).child(text("Trust this project before its provider loads hooks and configuration.",t.muted,11))
      .child(input(v.projectConfirm,"project-trust-input"))
      .child(button("trust-project","Trust exact project path",cx=>v.perform(cx,{action:"trust-project",key:row.key,profile:v.target,confirmation:v.projectConfirm.value()}),{outline:true})));
    if(profile?.resumeDisabled) resumeArea.child(text(profile.resumeDisabled,t.blocked,11));
    resumeArea.child(button("resume","Continue in Herdr",cx=>v.resume(cx),{primary:true,icon:"forward",height:34,disabled:!v.target||row.stale||!!profile?.resumeDisabled||!row.formatSupported||!row.cwd||!profile?.versionVerified||!trusted||!v.launchCompatible}))
      .child(text("Opens a native agent tab. Context remains unverified until checked.",t.muted,10));
    pane.child(resumeArea);
    return pane;
  }

  function settingsPane() {
    const tabs=h_flex().px(12).py(9).gap(4).flex_wrap().border_b_1().border_color(t.border);
    for(const [id,name] of [["profiles","Profiles"],["agents","Agents"],["search","Search"],["portability","Portability"]]) tabs.child(button("settings-"+id,name,cx=>{v.settingsSection=id;cx.notify();},{selected:(v.settingsSection||"profiles")===id}));
    const body=v_flex().id("settings-body").flex_1().min_h(0).overflow_y_scrollbar().p(14).gap(12);
    const page=v.settingsSection||"profiles";
    if(page==="profiles" && !v.formOpen) {
      body.child(h_flex().gap(8).items_center().child(text("Connected profiles",t.foreground,13).font_semibold().flex_1())
        .child(button("new-profile","Add profile",cx=>v.newProfile(cx),{icon:"plus",outline:true})));
      for(const p of v.data.profiles) body.child(v_flex().p(12).gap(8).rounded(8).bg(t.surface).border_1().border_color(t.border)
        .child(h_flex().gap(7).items_center().child(text(p.label,t.foreground,12.5).font_medium().flex_1()).child(badge(providerName(p.provider))))
        .child(text(p.cliVersion||(p.versionVerified?"Command verified":"Command not checked"),t.muted,11))
        .child(h_flex().gap(5).child(button("edit-"+p.id,"Edit profile",cx=>v.editProfile(p,cx),{outline:true}))
          .child(button("verify-"+p.id,"Check version",cx=>v.perform(cx,{action:"verify-version",profile:p.id},r=>{v.notice=r.verified?"Provider command verified":"Command version is unsupported";}),{outline:true}))));
      if(!v.data.profiles.length) body.child(empty("Connect your first profile","Choose an agent and its history folder. Nothing is scanned until you save a profile and refresh."));
    } else if(page==="profiles") {
        const form=section(v.profileDraft.id?"Edit profile":"Connect a profile","Use a separate profile for each account. Credentials stay with the provider.");
        form.child(button("advanced-profile",v.advanced?"Use guided setup":"Advanced JSON",cx=>{v.advanced=!v.advanced;v.error="";cx.notify();},{icon:v.advanced?"back":"chevron-right",outline:true}));
        if(v.advanced) form.child(text("Edit the complete profile JSON, including extra roots and exclusions. Keep the existing ID when editing. These values are saved instead of the guided fields.",t.muted,11))
          .child(div().id("profile-json-input").h(260).min_w(0).flex_none().p(10).rounded(7).bg(t.surface).border_1().border_color(t.input)
            .on_click(()=>v.profileEditor.focus()).child(Textarea.new(v.profileEditor).size_full().text_size(12).text_color(t.foreground)));
        else {
        if(v.editingProfile) form.child(label("Agent: "+providerName(v.formProvider))).child(label("Profile ID: "+v.editingProfile));
        else form.child(h_flex().gap(3).flex_wrap().children(providers.filter(p=>p!=="all").map(p=>button("form-provider-"+p,providerName(p),cx=>v.newProfile(cx,p),{selected:v.formProvider===p,agent:p}))))
          .child(label("Profile ID")).child(input(v.formFields.id,"profile-id-input"))
          .child(text("A unique local name, for example personal-claude. No account email needed.",t.muted,11));
        form.child(label("Display label")).child(input(v.formFields.label,"profile-label-input"));
        for(const [field,heading,buttonId] of [["root","Session directory","pick-root"],["configHome","Account / config directory","pick-config"]]) form.child(label(heading))
          .child(h_flex().gap(6).child(input(v.formFields[field],field+"-input").flex_1())
            .child(button(buttonId,"Choose folder",cx=>v.chooseFolder(cx,field),{icon:"folder",iconOnly:true,outline:true})));
        form.child(label("Provider command")).child(input(v.formFields.executable,"executable-input"))
          .child(text("Use Detect to find the installed command. Leave empty to browse history without continuation.",t.muted,11))
          .child(button("detect-command","Detect installed command",cx=>v.perform(cx,{action:"probe"},r=>{
            const found=r.providers[v.formProvider];v.formFields.executable.set_value(found.executable||"");v.formFields.launchScript.set_value(found.launchScript||"");
            v.notice=found.installed?"Command found. Select the account folders explicitly.":found.state;
          }),{icon:"search",outline:true}));
        if(["pi","gemini"].includes(v.formProvider)) form.child(label("Provider Node launcher script")).child(input(v.formFields.launchScript,"pi-script-input"));
        if(v.formProvider==="gemini") form.child(label("Original project path (optional)")).child(input(v.formFields.projectPath,"gemini-project-input"))
          .child(text("Gemini records a project hash. Resume stays unavailable unless this exact path matches it. Extra workspace directories are not used as the original project.",t.muted,11));
        form.child(button("content-opt-in",v.profileDraft.content?"Conversation search enabled":"Metadata search only",cx=>{v.profileDraft.content=!v.profileDraft.content;cx.notify();},{selected:!!v.profileDraft.content,outline:true}))
          .child(text("Conversation search is optional. Indexed text stays encrypted on this computer.",t.muted,11));
        }
        body.child(form);
    } else if(page==="agents") {
      body.child(text("Agents from Herdr",t.foreground,14).font_semibold())
        .child(text("This catalog follows your installed Herdr, including custom agents. History support depends on a verified local format, separately from whether Herdr can start an agent.",t.muted,11.5));
      if(v.catalogError) body.child(text(v.catalogError,t.blocked,11));
      for(const agent of v.agents) body.child(section(agent.name)
        .child(h_flex().gap(8).items_center().child(agentIcon(agent.key,20)).child(badge(agent.installed?"Command detected":"Command not detected")))
        .child(text(historyCapability(agent),agent.history?t.muted:t.blocked,11.5))
        .when(agent.history,e=>e.child(button("connect-"+agent.key,"Connect profile",cx=>{v.settingsSection="profiles";v.newProfile(cx,agent.key);},{outline:true}))));
    } else if(page==="search") {
      body.child(section("Conversation search","Choose the profiles whose conversation text you want searchable. Metadata search works without opting in.")
        .children(v.data.profiles.map(p=>h_flex().gap(8).items_center().child(text(p.label,t.foreground).flex_1())
          .child(button("profile-content-"+p.id,p.content?"Enabled":"Off",cx=>v.perform(cx,{action:"profile-save",profile:{...p,content:!p.content}}),{selected:!!p.content,outline:true})))));
      body.child(section("Search index","Large histories are processed in bounded passes. Partial coverage stays visible in conversation details.")
        .child(h_flex().gap(6).flex_wrap().child(button("index-batch","Index conversations",cx=>v.refresh(cx,true),{primary:true,icon:"refresh"}))
          .child(button("clear-content","Clear search index",cx=>v.perform(cx,{action:"clear-content"},()=>{v.notice="Conversation search index cleared. Metadata and originals remain.";}),{outline:true})))
        .child(text("Clearing removes indexed conversation text and its accessible backup. It does not erase metadata titles or original histories.",t.muted,11)));
    } else {
      body.child(section("Encrypted metadata","Move aliases, archive state and organization between computers. Provider conversations and credentials are never included.")
        .child(label("Bundle file (.hsh)")).child(input(v.bundlePath,"bundle-input"))
        .child(button("export-bundle","Export metadata",cx=>v.portableTerminal(cx,"export"),{primary:true,icon:"export"}))
        .child(h_flex().gap(6).flex_wrap().child(button("preview-bundle","Preview import",cx=>v.portableTerminal(cx,"import"),{outline:true}))
          .child(button("apply-bundle","Apply reviewed import",cx=>v.portableTerminal(cx,"import",true),{outline:true})))
        .child(text("A local terminal asks for your passphrase. Preview before applying; conflicting values stay separate.",t.muted,11)));
      body.child(section("Imported organization","Link matching imported metadata from a conversation's Organize tab. Imported metadata never makes a native session resumable.")
        .child(button("portable-list","Review imported metadata",cx=>v.perform(cx,{action:"portable-list"},r=>{v.portable=r;}),{outline:true}))
        .children([...(v.portable?.foreign||[]),...(v.portable?.conflicts||[])].map(item=>v_flex().gap(4).child(text(item.alias||"Unnamed metadata",t.foreground)).child(text(providerName(item.provider)+" · "+item.nativeId,t.muted,10.5)))));
      body.child(text("Native transcript migration, original deletion and remote sync are unavailable.",t.muted,11));
    }
    const settings=v_flex().flex_1().min_h(0).child(tabs).child(body);
    if(page==="profiles" && v.formOpen) settings.child(h_flex().flex_none().gap(8).p(12).border_t_1().border_color(t.border)
      .child(button("cancel-profile","Cancel",cx=>v.cancelProfile(cx),{outline:true}).flex_1())
      .child(v.advanced?button("save-profile","Save profile JSON",cx=>v.saveProfileJson(cx),{primary:true}).flex_1()
        :button("save-profile-form","Save profile",cx=>v.saveProfile(cx),{primary:true}).flex_1()));
    return settings;
  }

  if(v.settings) root.child(settingsPane());
  else if(v.hubView === "usage") root.child(renderUsage(v,cx,{t,text,button,input,section,agentIcon}));
  else if(wide) root.child(h_flex().flex_1().min_h(0)
    .child(v_flex().w(340).flex_none().h_full().border_r_1().border_color(t.border).child(listPane()))
    .child(detailPane(v.detail)));
  else root.child(v.detail?detailPane(v.detail):listPane());
  if(!v.settings && v.hubView !== "usage") {
    const partial=v.data.statuses.some(s=>s.state!=="ready");
    root.child(Button.new("source-status").accessibility_label("Source diagnostics").h(30).flex_none().px(12).flex().gap(7).items_center()
      .border_t_1().border_color(t.border).bg(base).cursor_pointer().on_click((_e,cx)=>{v.showDiagnostics=!v.showDiagnostics;cx.notify();})
      .child(icon(partial?"alert":"lock",partial?t.blocked:t.muted,11))
      .child(text(partial?"Some sources need attention":"On this computer · read-only sources",partial?t.blocked:t.muted,10.5).flex_1())
      .child(icon(v.showDiagnostics?"chevron-down":"chevron-right",t.muted,10)));
    if(v.showDiagnostics) root.child(v_flex().p(10).gap(5).bg(t.surface).children(v.data.statuses.map(s=>text(s.profile+": "+s.state+(s.remaining?" · "+s.remaining+" remaining":"")+(s.reason?" · "+s.reason:""),s.state==="ready"?t.muted:t.blocked,10.5))));
  }
  return root;
}
