(() => {
  "use strict";
  const SUPABASE_URL = "https://izxidsdffguwzemnrrxf.supabase.co";
  const SUPABASE_KEY = "sb_publishable_L9RS8f5-LrFg3og8wnKhRg_LtXHy8DR";
  const STORAGE_KEY = "spendwise.transactions.v1";
  const BUDGET_KEY = "spendwise.monthlyBudget.v1";
  const DELETED_KEY = "spendwise.deletedTransactions.v1";
  const client = window.supabase?.createClient(SUPABASE_URL, SUPABASE_KEY);
  const $ = (s) => document.querySelector(s);
  const panel = $("#cloudPanel"), status = $("#cloudStatus");
  let session = null, busy = false;

  function message(target, value) { const el = $(target); if (el) el.textContent = value; }
  function localTransactions() {
    try { const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); return Array.isArray(data) ? data : []; }
    catch { return []; }
  }
  function uuid() {
    if (crypto.randomUUID) return crypto.randomUUID();
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
      const r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 3 | 8)).toString(16);
    });
  }
  function validUUID(value) { return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value); }
  function normalizeLocal(items) {
    const normalized = items.map(item => ({...item, id: validUUID(item.id) ? item.id : uuid()}));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    return normalized;
  }
  function readDeletedIds() {
    try {
      const saved = JSON.parse(localStorage.getItem(DELETED_KEY) || "[]");
      return Array.isArray(saved) ? [...new Set(saved.filter(validUUID))] : [];
    } catch { return []; }
  }
  function currentMonthKey() {
    const now = new Date();
    return now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-01";
  }
  async function refreshAuth() {
    if (!client) { status.textContent = "Cloud unavailable"; message("#authMessage","Cloud sign-in could not initialize. Refresh and try again."); return; }
    const { data, error } = await client.auth.getSession();
    if (error) message("#authMessage", error.message);
    session = data?.session || null;
    $("#authArea").hidden = Boolean(session);
    $("#signedInArea").hidden = !session;
    $("#signedInEmail").textContent = session?.user?.email || "";
    status.textContent = session ? "Cloud account connected" : "Local mode";
  }
  async function signIn() {
    const email = $("#authEmail").value.trim(), password = $("#authPassword").value;
    message("#authMessage","Signing in…");
    const { data, error } = await client.auth.signInWithPassword({email,password});
    if (error) return message("#authMessage",error.message);
    session = data.session; await refreshAuth(); message("#syncMessage","Signed in. Sync is still manual; your local data has not been uploaded.");
  }
  async function signUp() {
    const email = $("#authEmail").value.trim(), password = $("#authPassword").value;
    message("#authMessage","Creating your account…");
    const { data, error } = await client.auth.signUp({email,password,options:{emailRedirectTo:location.origin}});
    if (error) return message("#authMessage",error.message);
    if (data.session) { session=data.session; await refreshAuth(); message("#syncMessage","Account created. Your local data has not been uploaded yet."); }
    else message("#authMessage","Account created. Check your email for the confirmation link, then return here and sign in.");
  }
  async function sync() {
    if (!session || busy) return;
    busy = true; const button=$("#syncButton"); button.disabled=true; button.textContent="Syncing…";
    message("#syncMessage","Preparing a safe merge…");
    try {
      const userId=session.user.id;
      const local=normalizeLocal(localTransactions());
      let queuedDeletes=readDeletedIds();

      // Read tombstones first so a stale browser cannot resurrect a deleted row.
      const {data:before,error:readError}=await client.from("transactions")
        .select("id,deleted_at").order("transaction_date",{ascending:false});
      if (readError) throw readError;
      const remoteDeleted=new Set((before||[]).filter(row=>row.deleted_at).map(row=>row.id));

      // Apply this device's pending deletions as durable tombstones, never hard deletes.
      if (queuedDeletes.length) {
        const {error}=await client.from("transactions").update({deleted_at:new Date().toISOString()}).in("id",queuedDeletes);
        if(error) throw error;
      }
      const deletedSet=new Set([...remoteDeleted,...queuedDeletes]);
      const safeLocal=local.filter(x=>!deletedSet.has(x.id));
      const toUpload=safeLocal.map(x=>({
        id:x.id,user_id:userId,type:x.type,description:x.description,amount:Number(x.amount),
        category:x.category,transaction_date:x.date
      }));
      if (toUpload.length) {
        const {error}=await client.from("transactions").upsert(toUpload,{onConflict:"id"});
        if(error) throw error;
      }
      if (queuedDeletes.length) localStorage.setItem(DELETED_KEY,JSON.stringify([]));

      const monthKey=currentMonthKey();
      const budget=Number(localStorage.getItem(BUDGET_KEY)||0);
      if (budget>0) {
        const {error}=await client.from("monthly_budgets").upsert(
          {user_id:userId,month:monthKey,amount:budget},{onConflict:"user_id,month"}
        );
        if(error) throw error;
      }
      const {data:remote,error:finalReadError}=await client.from("transactions")
        .select("id,type,description,amount,category,transaction_date,created_at,deleted_at")
        .order("transaction_date",{ascending:false});
      if(finalReadError) throw finalReadError;
      const {data:budgets,error:budgetReadError}=await client.from("monthly_budgets").select("month,amount");
      if(budgetReadError) throw budgetReadError;

      const finalDeleted=new Set((remote||[]).filter(row=>row.deleted_at).map(row=>row.id));
      const merged=new Map(safeLocal.map(x=>[x.id,x]));
      let mergedCount=0;
      for(const row of (remote||[])) {
        if(row.deleted_at || finalDeleted.has(row.id)) continue;
        if(!merged.has(row.id)) {
          merged.set(row.id,{
            id:row.id,type:row.type,description:row.description,amount:Number(row.amount),
            category:row.category,date:row.transaction_date,createdAt:Date.parse(row.created_at)||Date.now()
          });
          mergedCount++;
        }
      }
      localStorage.setItem(STORAGE_KEY,JSON.stringify([...merged.values()]));
      const currentBudget=(budgets||[]).find(x=>x.month===monthKey);
      if(currentBudget && !(budget>0)) localStorage.setItem(BUDGET_KEY,String(currentBudget.amount));
      message("#syncMessage","Sync complete. Uploaded "+toUpload.length+" local record(s), applied "+queuedDeletes.length+" deletion(s), and merged "+mergedCount+" cloud record(s). Your browser backup was preserved.");
      status.textContent="Synced · "+new Date().toLocaleTimeString();
      window.dispatchEvent(new Event("spendwise:cloud-updated"));
    } catch(error) {
      message("#syncMessage","Sync failed: "+(error.message||"Please try again. Existing local records were kept."));
    } finally { busy=false; button.disabled=false; button.textContent="Sync this device"; }
  }
  async function signOut() { await client.auth.signOut(); session=null; await refreshAuth(); message("#authMessage","Signed out. Your browser records remain available on this device."); }
  document.addEventListener("DOMContentLoaded", async () => {
    $("#accountToggle").addEventListener("click",()=>{panel.hidden=!panel.hidden;});
    $("#closeCloudPanel").addEventListener("click",()=>panel.hidden=true);
    $("#authForm").addEventListener("submit",e=>{e.preventDefault();signIn();});
    $("#signUpButton").addEventListener("click",signUp);
    $("#syncButton").addEventListener("click",sync);
    $("#signOutButton").addEventListener("click",signOut);
    if(client) client.auth.onAuthStateChange((_event,newSession)=>{session=newSession;refreshAuth();});
    await refreshAuth();
  });
})();