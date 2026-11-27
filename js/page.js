/* Shared by the Support, Privacy and Terms pages: the random habit color and the little bots. */
(function () {
  "use strict";

  // Same choices as the home page, so every page opens on a habit color.
  const HERO_CHOICES = ["#33ccb8", "#b894ff", "#ff6b57", "#ff9938", "#ffd433", "#80d157"];
  const hero = HERO_CHOICES[Math.floor(Math.random() * HERO_CHOICES.length)];
  document.documentElement.style.setProperty("--hero", hero);

  if (window.Bot) {
    window.Bot.renderAll(document);
  } else {
    console.error("bot.js did not load, so the logo bots are missing.");
  }
})();
