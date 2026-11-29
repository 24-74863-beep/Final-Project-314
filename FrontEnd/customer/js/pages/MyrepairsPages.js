// CUSTOMER page: "My Repairs" list and repair details
(function () {
  'use strict';

  var UI = window.UI, App = window.App;
  var STATUSES = UI.STATUSES,
      TBL = UI.TBL,
      VIEWS = UI.VIEWS,
      badge = UI.badge,
      cust = UI.cust,
      esc = UI.esc,
      fil = UI.fil,
      fmtDate = UI.fmtDate,
      fmtDateCell = UI.fmtDateCell,
      fmtDay = UI.fmtDay,
      fmtTime = UI.fmtTime,
      isNewRequest = UI.isNewRequest,
      matches = UI.matches,
      mechName = UI.mechName,
      modal = UI.modal,
      moto = UI.moto,
      motoLabel = UI.motoLabel,
      newestFirst = UI.newestFirst,
      peso = UI.peso,
      table = UI.table;
  function statusHelp() { return UI.statusHelp.apply(null, arguments); }

  function repairsFiltered() {
    var f = fil(UI.view());
    return UI.myRepairs().filter(function (r) {
      var m = moto(r.motorcycleId);
      if (f.s && r.status !== f.s) return false;
      return matches(f.q, [r.id, m ? m.plate + m.brand + m.model : '', r.problem, mechName(r.mechanicId)]);
    }).sort(newestFirst);
  }
  TBL.myrepairs = function () {
    var rows = repairsFiltered().map(function (r) {
      var t = Payments.totals(r), m = moto(r.motorcycleId);
      var owe = t.total <= 0 ? 'Not priced yet' : (t.balance > 0 ? '<b>' + peso(t.balance) + '</b> to pay' : 'Paid');
      return '<tr><td>#' + r.id + '</td><td>' + fmtDateCell(r.createdAt) + '</td><td>' + esc(motoLabel(m)) + '</td><td>' +
        (r.isEmergency ? '<span class="sos">Emergency </span>' : '') + esc(r.problem) + '</td><td>' + badge(r.status) +
        '<br><small>' + esc(statusHelp(r)) + '</small></td><td>' + owe + '</td><td><button class="btn sm primary" onclick="App.viewRepair(' + r.id + ')">View</button>' +
        (isNewRequest(r) ? '<button class="btn sm danger" onclick="App.cancelReq(' + r.id + ')">Cancel</button>' : '') + '</td></tr>';
    });
    return table(['Job #', 'Date', 'Motorcycle', 'Problem', 'Status', 'Payment', ''], rows, 'No repairs yet. When you bring your motorcycle to the shop, it will show here.');
  };
  VIEWS.myrepairs = function () {
    var f = fil(UI.view());
    return '<p class="help">Here you can see how your motorcycle repair is going. Click <b>View</b> to see the full details and what to pay.</p>' +
      '<div class="toolbar"><div class="grow"></div>' +
      '<select onchange="App.filter(\'' + UI.view() + '\',\'s\',this.value)"><option value="">All statuses</option>' +
      STATUSES.map(function (s) { return '<option' + (f.s === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select>' +
      '<button class="btn primary" onclick="App.reqForm()">Request a repair</button>' +
      '</div><div id="tbl">' + TBL.myrepairs() + '</div>';
  };

  function viewRepair(id) {
    var r = DB.get('repairs', id); if (!r || r.customerId !== UI.me.customerId) return;   // customers can only open their own jobs
    var t = Payments.totals(r), m = moto(r.motorcycleId), c = cust(r.customerId);
    var pays = DB.all('payments').filter(function (p) { return p.repairId === id; }).sort(function (a, b) { return a.date.localeCompare(b.date); });
    var body = '<div class="kv"><span>Job #</span><b>' + r.id + (r.isEmergency ? ' <span class="sos">Emergency</span>' : '') + '</b>' +
      '<span>Date received</span><span>' + fmtDate(r.createdAt) + '</span>' +
      '<span>Customer</span><span>' + esc(c ? c.name + (c.phone ? ' · ' + c.phone : '') : '—') + '</span>' +
      '<span>Motorcycle</span><span>' + esc(motoLabel(m)) + (m ? ' · ' + esc(m.type) : '') + '</span>' +
      '<span>Problem</span><span>' + esc(r.problem) + '</span>' +
      (r.requested ? '<span>Request</span><span>Requested online' + (r.preferredDate ? ' · wants to bring it on ' + fmtDay(r.preferredDate) : '') + '</span>' : '') +
      '<span>Mechanic</span><span>' + esc(mechName(r.mechanicId)) + '</span>' +
      '<span>Status</span><span>' + badge(r.status) + '<br><small>' + esc(statusHelp(r)) + '</small></span>' +
      (r.notes ? '<span>Notes</span><span>' + esc(r.notes) + '</span>' : '') + '</div>';
    body += '<h3 style="margin:14px 0 6px">Services performed</h3>' + (r.services.length
      ? table(['Service', 'num:Price'], r.services.map(function (s) { return '<tr><td>' + esc(s.name) + '</td><td class="num">' + peso(s.price) + '</td></tr>'; }))
      : '<p class="hint">None recorded yet.</p>');
    body += '<h3 style="margin:14px 0 6px">Parts used</h3>' + (r.parts.length
      ? table(['Part', 'num:Qty', 'num:Unit price', 'num:Amount'], r.parts.map(function (p) { return '<tr><td>' + esc(p.name) + '</td><td class="num">' + p.qty + '</td><td class="num">' + peso(p.price) + '</td><td class="num">' + peso(p.qty * p.price) + '</td></tr>'; }))
      : '<p class="hint">None recorded yet.</p>');
    body += '<div class="totalbox">Total: ' + peso(t.total) + '<br><small style="font-weight:600">Paid: ' + peso(t.paid) + ' · Balance: ' + peso(t.balance) + ' ' + badge(t.status) + '</small></div>';
    body += '<h3 style="margin:14px 0 6px">Payments</h3>' + (pays.length
      ? table(['Date', 'Method', 'num:Amount', 'Note'], pays.map(function (p) { return '<tr><td>' + fmtDay(p.date) + ' ' + fmtTime(p.createdAt) + '</td><td>' + esc(p.method) + '</td><td class="num">' + peso(p.amount) + '</td><td>' + esc(p.note) + '</td></tr>'; }))
      : '<p class="hint">No payments recorded.</p>');
    if (t.balance > 0) body += '<p class="callout"><span>Please pay the balance of <b>' + peso(t.balance) + '</b> at the shop.</span></p>';
    modal('Repair Job #' + id, body, { wide: true, hideSave: true });
  }

  App.viewRepair = viewRepair;
})();
