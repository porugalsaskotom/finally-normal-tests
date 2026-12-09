(function () {
  window.FinallyNormalTests = window.FinallyNormalTests || {};
  window.FinallyNormalTests.registerResultRenderer("adventure_time_character", function (outcome, context) {
    const matches = outcome.characterMatches || [];
    if (!matches.length) {
      return '<h1>не получилось определить персонажа</h1>';
    }

    const best = matches[0];
    const least = matches[matches.length - 1];
    return '<section class="character-match">' +
      '<div class="character-match-main">' +
        '<div class="character-match-copy"><h1>ты ' + context.escapeHtml(best.name || best.id) + '</h1></div>' +
        '<div class="character-portrait-placeholder" role="img" aria-label="место для изображения персонажа"><span>изображение персонажа</span></div>' +
      '</div>' +
      '<p class="character-match-least">меньше всего ты похож на ' + context.escapeHtml(least.name || least.id) + '</p>' +
      '</section>';
  });
})();
