(function () {
  window.FinallyNormalTests = window.FinallyNormalTests || {};

  function renderCharacterPair(best, least, context) {
    if (!best || !least) {
      return '<h1>не получилось восстановить результат</h1>';
    }
    const bestName = context.escapeHtml(best.name || best.id);
    const leastName = context.escapeHtml(least.name || least.id);
    const bestImage = best.image
      ? '<img class="result-image result-image--portrait" src="' + context.escapeHtml(context.assetUrl(best.image)) + '" alt="' + bestName + '">'
      : '<div class="character-portrait-placeholder" role="img" aria-label="изображение персонажа отсутствует"><span>изображение персонажа</span></div>';
    const leastImage = least.image
      ? '<img class="result-image result-image--portrait" src="' + context.escapeHtml(context.assetUrl(least.image)) + '" alt="' + leastName + '">'
      : '';
    return '<section class="character-match">' +
      '<div class="character-match-main">' +
        '<div class="character-match-copy"><h1>ты ' + bestName + '</h1></div>' +
        bestImage +
      '</div>' +
      '<div class="character-match-least"><p>меньше всего ты похож на ' + leastName + '</p>' + leastImage + '</div>' +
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
