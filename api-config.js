window.FACEIT_API_BASE = "https://faceit-block-strike-bot.onrender.com";
window.addEventListener("DOMContentLoaded", function () {
  var script = document.createElement("script");
  script.src = "./match-lobby.js?v=20261210-2";
  script.defer = true;
  document.body.appendChild(script);
});
