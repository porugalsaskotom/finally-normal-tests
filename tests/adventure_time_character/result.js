(function () {
  window.FinallyNormalTests = window.FinallyNormalTests || {};

  function renderCharacterPair(best, least, context) {
    if (!best || !least) {
      return '<h1>не получилось восстановить результат</h1>';
    }
    const bestName = context.escapeHtml(best.name || best.id);
    const leastName = context.escapeHtml(least.name || least.id);
    const bestImage = best.image
      ? '<img class="character-result-image character-result-image--main" src="' + context.escapeHtml(context.assetUrl(best.image)) + '" alt="' + bestName + '" loading="eager">'
      : '';
    const leastImage = least.image
      ? '<img class="character-result-image character-result-image--least" src="' + context.escapeHtml(context.assetUrl(least.image)) + '" alt="' + leastName + '" loading="lazy">'
      : '';
    return '<section class="character-match">' +
      '<div class="character-match-main">' +
        '<h1>ты ' + bestName + '</h1>' +
        bestImage +
      '</div>' +
      '<div class="character-match-least">' +
        '<h2>ты точно не ' + leastName + '</h2>' +
        leastImage +
      '</div>' +
      '</section>';
  }

  window.FinallyNormalTests.registerResultRenderer(
    "adventure_time_character",
    function (outcome, context) {
      const matches = outcome.characterMatches || [];
      return renderCharacterPair(matches[0], matches[matches.length - 1], context);
    },
    {
      createShareData(outcome) {
        const matches = outcome.characterMatches || [];
        if (matches.length < 2 || !matches[0].id || !matches[matches.length - 1].id) {
          throw new Error("not enough character match data to create a share link");
        }
        return {
          closest: matches[0].id,
          farthest: matches[matches.length - 1].id
        };
      },
      renderSharedResult(data, context) {
        if (!data || typeof data.closest !== "string" || typeof data.farthest !== "string") {
          return '<h1>ссылка содержит некорректные данные</h1>';
        }
        const profiles = context.test._characterProfiles || [];
        const best = profiles.find(profile => profile.id === data.closest);
        const least = profiles.find(profile => profile.id === data.farthest);
        return renderCharacterPair(best, least, context);
      }
    }
  );
})();
