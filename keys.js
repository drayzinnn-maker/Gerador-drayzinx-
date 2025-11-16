// netlify/functions/keys.js
const fs = require("fs");
const path = require("path");

const filePath = path.join("/tmp", "keys.json"); // uso /tmp para testes rápidos

function ensureFile(){
  if(!fs.existsSync(filePath)){
    fs.writeFileSync(filePath, "[]", "utf8");
  }
}
function loadKeys(){
  ensureFile();
  try{
    const raw = fs.readFileSync(filePath, "utf8");
    return JSON.parse(raw || "[]");
  }catch(e){
    return [];
  }
}
function saveKeys(data){
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
}
function makeKey(){
  // formato DRX-XXXX-XXXX
  const a = Math.random().toString(36).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(2,6);
  const b = Math.random().toString(36).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(2,6);
  return `DRX-${a}-${b}`;
}

exports.handler = async (event, context) => {
  // Allow CORS from any origin (ajuste se quiser restringir)
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json"
  };

  // handle preflight
  if(event.httpMethod === "OPTIONS"){
    return { statusCode: 200, headers };
  }

  const body = event.body ? JSON.parse(event.body) : {};
  const action = (body.action || "").toString();

  const keys = loadKeys();

  // Criar key nova
  if(action === "create"){
    const newKey = makeKey();
    const doc = { key: newKey, active: true, device: null, createdAt: new Date().toISOString() };
    keys.push(doc);
    saveKeys(keys);
    return { statusCode: 200, headers, body: JSON.stringify({ ok:true, key: newKey }) };
  }

  // Listar keys
  if(action === "list"){
    return { statusCode: 200, headers, body: JSON.stringify({ ok:true, keys }) };
  }

  // Enable / disable
  if(action === "disable" || action === "enable"){
    const k = keys.find(x => x.key === body.key);
    if(!k) return { statusCode:404, headers, body: JSON.stringify({ ok:false, msg:"KEY_NOT_FOUND" }) };
    k.active = (action === "enable");
    saveKeys(keys);
    return { statusCode:200, headers, body: JSON.stringify({ ok:true }) };
  }

  // reset device binding (allow re-register)
  if(action === "resetDevice"){
    const k = keys.find(x => x.key === body.key);
    if(!k) return { statusCode:404, headers, body: JSON.stringify({ ok:false, msg:"KEY_NOT_FOUND" }) };
    k.device = null;
    saveKeys(keys);
    return { statusCode:200, headers, body: JSON.stringify({ ok:true }) };
  }

  // Registrar device / validar acesso (usado pelo painel legit)
  if(action === "registerDevice"){
    const k = keys.find(x => x.key === body.key);
    if(!k) return { statusCode:403, headers, body: JSON.stringify({ ok:false, msg:"INVALID_KEY" }) };
    if(!k.active) return { statusCode:403, headers, body: JSON.stringify({ ok:false, msg:"KEY_DISABLED" }) };

    const device = (body.device || "").toString();
    if(!k.device){ // primeira ativação: vincula
      k.device = device;
      k.activatedAt = new Date().toISOString();
      saveKeys(keys);
      return { statusCode:200, headers, body: JSON.stringify({ ok:true, msg:"DEVICE_REGISTERED" }) };
    } else {
      if(k.device === device){
        return { statusCode:200, headers, body: JSON.stringify({ ok:true, msg:"ACCESS_OK" }) };
      } else {
        return { statusCode:403, headers, body: JSON.stringify({ ok:false, msg:"DEVICE_NOT_ALLOWED" }) };
      }
    }
  }

  return { statusCode:400, headers, body: JSON.stringify({ ok:false, msg:"BAD_REQUEST" }) };
};