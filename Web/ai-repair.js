(() => {
  "use strict";
  const base = String(window.AI_REPAIR_CONFIG?.endpoint || "").trim().replace(/\/+$/, "");
  let inFlight = null;
  window.aiRepairDiagnose = async function (diagnostic) {
    if (!base) return null;
    if (inFlight) return inFlight;
    inFlight = (async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 9000);
      try {
        const response = await fetch(base + "/api/repair", {
          method:"POST",
          headers:{"Content-Type":"application/json","Accept":"application/json"},
          body:JSON.stringify(diagnostic),
          signal:controller.signal
        });
        if (!response.ok) return null;
        const result = await response.json();
        if (result.action !== "retry_once" && result.action !== "stop_and_report") return null;
        return result;
      } catch {
        return null;
      } finally {
        clearTimeout(timeout);
      }
    })();
    try { return await inFlight; }
    finally { inFlight = null; }
  };
})();
