// CUSTOMER app: menu, what data a customer can see, and the customer Home page.
// Loads after shared/ui/core.js. Owner code is in ../owner.
(function () {
  'use strict';

  var UI = window.UI;
  var STATUSES = UI.STATUSES,
      STATUS_HELP = UI.STATUS_HELP,
      VIEWS = UI.VIEWS,
      badge = UI.badge,
      esc = UI.esc,
      fmtDateCell = UI.fmtDateCell,
      me = UI.me,
      moto = UI.moto,
      motoLabel = UI.motoLabel,
      newestFirst = UI.newestFirst,
      peso = UI.peso,
      table = UI.table;

  // Customer menu
  UI.setNav([
    { id: 'dashboard', label: 'Home' },
    { id: 'myrepairs', label: 'My Repairs' },
    { id: 'mypayments', label: 'My Payments' },
    { id: 'emergency', label: 'Emergency Help' },
    { id: 'mymotos', label: 'My Motorcycles' },
    { id: 'shopinfo', label: 'Shop Info' },
    { id: 'profile', label: 'My Profile' }
  ]);

  // Data scoping: a customer only sees their own records.
  UI.myRepairs = function () {
    return DB.all('repairs').filter(function (r) { return r.customerId === me.customerId; });
  };
  UI.myMotos = function () {
    return DB.all('motorcycles').filter(function (m) { return m.customerId === me.customerId; });
  };
  UI.myEmergencies = function () {
    return DB.all('emergencies').filter(function (e) { return e.customerId === me.customerId; });
  };

  // Customer Home
  VIEWS.dashboard = function () {
    var reps = UI.myRepairs(), h = '';
    var active = reps.filter(function (r) { return r.status !== 'Completed'; });
    var hello = '<h2 style="margin:0 0 14px;font-size:20px">Hello, ' + esc(me.name.split(' ')[0]) + '!</h2>';

    var bal = reps.reduce(function (a, r) { return a + Payments.totals(r).balance; }, 0);
    var ready = reps.filter(function (r) { return r.status === 'Ready for Pickup'; });
    var banner = '';
    if (!UI.myMotos().length) {
      banner = '<div class="callout"><div><b>Start here:</b> add your motorcycle so the shop can find it.</div><button class="btn primary" onclick="App.motoForm()">Add my motorcycle</button></div>';
    } else if (ready.length) {
      banner = '<div class="callout ok"><div><b>Good news!</b> ' + ready.map(function (r) { var m = moto(r.motorcycleId); return esc(m ? m.brand + ' ' + m.model : 'Your motorcycle'); }).join(', ') +
        (ready.length > 1 ? ' are' : ' is') + ' ready for pickup.' + (bal > 0 ? ' Amount to pay: <b>' + peso(bal) + '</b>.' : '') + '</div><button class="btn primary" onclick="App.go(\'myrepairs\')">See details</button></div>';
    } else if (active.length) {
      banner = '<div class="callout"><div>You have <b>' + active.length + '</b> repair' + (active.length > 1 ? 's' : '') + ' in progress. We will show updates here.</div><button class="btn" onclick="App.go(\'myrepairs\')">See progress</button></div>';
    }
    h = hello + banner + '<div class="bigbtns">' +
      '<button class="bigbtn" onclick="App.go(\'myrepairs\')"><b>Check my repair</b><span>See if my motorcycle is ready</span></button>' +
      '<button class="bigbtn urgent" onclick="App.emForm()"><b>Emergency help</b><span>My motorcycle broke down</span></button>' +
      '<button class="bigbtn" onclick="App.go(\'mymotos\')"><b>My motorcycles</b><span>Add or see my motorcycles</span></button></div>';

    var recent = reps.slice().sort(newestFirst).slice(0, 6);
    h += '<div class="panel"><h3>My recent repairs</h3>' +
      table(['Job #', 'Date', 'Motorcycle', 'Problem', 'Status'], recent.map(function (r) {
        return '<tr><td>#' + r.id + '</td><td>' + fmtDateCell(r.createdAt) + '</td><td>' + esc(motoLabel(moto(r.motorcycleId))) + '</td><td>' +
          esc(r.problem) + '</td><td>' + badge(r.status) + '</td></tr>';
      }), 'No repair jobs yet.') + '</div>';

    h += '<div class="panel"><h3>What do the statuses mean?</h3><div class="guide">' + STATUSES.map(function (s) { return '<div>' + badge(s) + '<span>' + STATUS_HELP[s] + '</span></div>'; }).join('') + '</div></div>';
    return h;
  };
})();
