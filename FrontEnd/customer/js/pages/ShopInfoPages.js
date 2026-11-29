// CUSTOMER page: "Shop Info" (the shop details themselves are in shared/config/shop.js)
(function () {
  'use strict';


  var UI = window.UI, esc = UI.esc;

  UI.VIEWS.shopinfo = function () {
    var rows = [['Shop', SHOP.name], ['Address', SHOP.address], ['Contact number', SHOP.phone], ['Open hours', SHOP.hours]]
      .filter(function (x) { return x[1]; });
    return '<p class="help">Where to find us and a few things that are good to know.</p>' +
      '<div class="panel"><h3>Find us</h3><div class="kv">' +
      rows.map(function (x) { return '<span>' + esc(x[0]) + '</span><span>' + esc(x[1]) + '</span>'; }).join('') + '</div>' +
      (SHOP.note ? '<p class="hint" style="margin-top:10px">' + esc(SHOP.note) + '</p>' : '') + '</div>' +
      '<div class="panel" style="margin-top:18px"><h3>Good to know</h3><ul style="margin:0;padding-left:20px;line-height:1.7">' +
      '<li>Motorcycle broke down? Tap <b>Emergency help</b> on the Home page and the shop will call you.</li>' +
      '<li>You can send a repair request under <b>My Repairs</b>. The shop will confirm it, and you can have up to 3 requests waiting at a time.</li>' +
      '<li>Payment is made in full at the shop (' + esc(UI.METHODS.join(', ')) + '). Your receipts are under <b>My Payments</b>.</li>' +
      '</ul></div>';
  };
})();
