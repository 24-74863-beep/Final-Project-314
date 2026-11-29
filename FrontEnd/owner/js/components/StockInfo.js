// Component: available stock shown in the parts list of the repair form
(function () {
  'use strict';

  var UI = window.UI, App = window.App;
  var esc = UI.esc;

  // <option> list of parts with remaining stock, used in the repair job form.
  function partStockOptions(selId) {
    return DB.all('parts').map(function (x) {
      return '<option value="' + x.id + '"' + (x.id === selId ? ' selected' : '') + '>' + esc(x.name) + ' (stock ' + x.stock + ')</option>';
    }).join('');
  }

  UI.partStockOptions = partStockOptions;
})();
