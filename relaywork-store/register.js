if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js", {scope: "./", updateViaCache: "none"})
    .catch(error => console.error("RelayWork offline setup failed", error));
}
