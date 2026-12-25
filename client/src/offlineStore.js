// Each patient has an origin-private database and a non-exportable AES key.
const stores = new Map();
const encoder = new TextEncoder();

export function patientScope() {
  const user = JSON.parse(localStorage.getItem("mindset_ner_user") || "null");
  if (user?.role !== "patient" || !user.patientId || !crypto.subtle || !window.indexedDB) return null;
  return [user.id || user._id, user.patientId].join(":");
}

function transaction(db, mode, run) {
  return new Promise((resolve,reject)=>{
    const tx = db.transaction("entries",mode);
    tx.onabort = () => reject(tx.error || Error("Storage transaction failed"));
    try {
      const request = run(tx.objectStore("entries"));
      tx.oncomplete = () => resolve(request?.result);
    } catch (error) { tx.abort(); reject(error); }
  });
}

async function openStore(scope) {
  const db = await new Promise((resolve,reject)=>{
    const req = indexedDB.open("mindcare-offline-v1:"+scope,1);
    req.onupgradeneeded = () => req.result.createObjectStore("entries");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  const read = name => transaction(db,"readonly",s=>s.get(name));
  let key = await read("key");
  if (!key) {
    const fresh = await crypto.subtle.generateKey({name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
    await transaction(db,"readwrite",s=>{
      const req = s.get("key");
      req.onsuccess = () => { if (!req.result) s.add(fresh,"key"); };
    });
    key = await read("key");
  }
  const params = (name,iv) => ({name:"AES-GCM",iv,additionalData:encoder.encode(scope+":"+name)});
  async function get(name) {
    const entry = await read(name);
    if (!entry) return;
    const bytes = await crypto.subtle.decrypt(params(name,entry.iv),key,entry.data);
    return entry.type !== undefined ? new Blob([bytes],{type:entry.type}) :
      JSON.parse(new TextDecoder().decode(bytes));
  }
  async function write(changes) {
    const entries = await Promise.all(Object.entries(changes).map(async ([name,value])=>{
      if (value === null) return [name,null];
      const blob = value instanceof Blob;
      const bytes = blob ? await value.arrayBuffer() : encoder.encode(JSON.stringify(value));
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const data = await crypto.subtle.encrypt(params(name,iv),key,bytes);
      return [name,{data,iv,type:blob ? value.type : undefined}];
    }));
    await transaction(db,"readwrite",s=>{
      for (const [name,value] of entries) {
        if (value === null) s.delete(name);
        else s.put(value,name);
      }
    });
  }
  const keys = prefix => transaction(db,"readonly",s=>s.getAllKeys(IDBKeyRange.bound(prefix,prefix+"\uffff")));
  return {get,write,keys,scope};
}

export function store(scope = patientScope()) {
  if (!scope) throw Error("Patient storage unavailable");
  if (!stores.has(scope)) stores.set(scope,openStore(scope).catch(error=>{
    stores.delete(scope);
    throw error;
  }));
  return stores.get(scope);
}
