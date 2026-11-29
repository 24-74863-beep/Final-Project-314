// Service: stock is deducted when parts are used and restored when they are removed
(function (global) {
  'use strict';

  // parts = [{ partId, qty }]. Custom "Other" parts (partId null) are not tracked.
  function count(parts) {
    var q = {};
    (parts || []).forEach(function (p) { if (p.partId) q[p.partId] = (q[p.partId] || 0) + p.qty; });
    return q;
  }

  var Stock = {
    // Throws if the new list exceeds the available quantity (current stock plus what this job already reserved).
    check: function (oldParts, newParts) {
      var oldQ = count(oldParts), newQ = count(newParts);
      Object.keys(newQ).forEach(function (pid) {
        var p = DB.get('parts', pid), avail = p.stock + (oldQ[pid] || 0);
        if (newQ[pid] > avail) throw new Error('Not enough stock for "' + p.name + '" (available: ' + avail + ').');
      });
    },
    // Adjusts stock by the difference between the old and new part lists.
    apply: function (oldParts, newParts) {
      var oldQ = count(oldParts), newQ = count(newParts);
      Object.keys(Object.assign({}, oldQ, newQ)).forEach(function (pid) {
        var d = (oldQ[pid] || 0) - (newQ[pid] || 0);
        if (d) DB.adjustStock(+pid, d);
      });
    },
    // The job was deleted: return all of its parts to stock.
    giveBack: function (parts) { Stock.apply(parts, []); }
  };

  global.Stock = Stock;
})(window);
