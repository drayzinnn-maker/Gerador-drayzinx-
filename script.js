function api(action, data = {}) {
    return fetch("/.netlify/functions/keys", {
        method: "POST",
        body: JSON.stringify({ action, ...data })
    }).then(r => r.json());
}

document.getElementById("gen").onclick = async () => {
    const randomKey = "KEY-" + Math.random().toString(36).substring(2, 10).toUpperCase();

    const res = await api("create", { key: randomKey });

    document.getElementById("result").innerText = "KEY CRIADA: " + res.key;
};

document.getElementById("on").onclick = async () => {
    const k = document.getElementById("key-control").value.trim();

    await api("enable", { key: k });

    document.getElementById("status").innerText = "Key ativada!";
};

document.getElementById("off").onclick = async () => {
    const k = document.getElementById("key-control").value.trim();

    await api("disable", { key: k });

    document.getElementById("status").innerText = "Key desativada!";
};