window.EcoAPI = (() => {
  const getBase = () => window.ECO_CONFIG.API_BASE_URL;

  async function request(path, options = {}) {
    const opts = {
      credentials: "include",
      ...options,
      headers: {
        ...(options.headers || {}),
      },
    };
    if (options.body && !(options.body instanceof FormData) && !(options.body instanceof URLSearchParams)) {
      opts.headers["Content-Type"] = opts.headers["Content-Type"] || "application/json";
    }

    let res;
    try {
      res = await fetch(`${getBase()}${path}`, opts);
    } catch (netErr) {
      const err = new Error("Нет связи с сервером. Проверьте интернет и повторите попытку.");
      err.isNetwork = true;
      throw err;
    }

    let data = null;
    const ct = res.headers.get("content-type") || "";
    if (ct.includes("application/json")) {
      data = await res.json();
    } else {
      data = await res.text();
    }

    if (!res.ok) {
      const detail = (data && data.detail) || (typeof data === "string" ? data : "Ошибка запроса");
      const err = new Error(detail);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  async function uploadMediaFile(file) {
    const fd = new FormData();
    fd.append("file", file);
    return request("/media/upload", { method: "POST", body: fd });
  }

  function resolveMediaUrl(path) {
    if (!path) return "";
    if (path.startsWith("http") || path.startsWith("data:")) return path;
    // path starts with /api/media/...
    const root = getBase().replace(/\/api\/?$/, "");
    return `${root}${path}`;
  }

  return { request, uploadMediaFile, resolveMediaUrl, getBase };
})();

