// Shared core used by both the owner and the customer app:
// helpers, modal, tables, menu engine. Role-specific code lives in ../owner and ../customer.
(function () {
  'use strict';

  // The page says which role it is for (<body data-role="owner|customer">).
  // Not logged in, or the wrong role: go to the right place.
  var ROLE = document.body.getAttribute('data-role');
  var me = Auth.current();
  if (!me) { location.replace('/index.html'); return; }
  if (me.role !== ROLE) { location.replace(Auth.homePage(me)); return; }
  if (ROLE === 'customer') document.body.classList.add('cust');   // narrower layout on desktop


  // Display unhandled errors to the user.
  function reportError(msg) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = 'Error: ' + msg; t.className = 'show bad';
    setTimeout(function () { t.className = ''; }, 4000);
  }
  window.addEventListener('error', function (ev) { reportError(ev.message || 'Something went wrong.'); });
  window.addEventListener('unhandledrejection', function (ev) { reportError((ev.reason && ev.reason.message) || 'Something went wrong.'); });

  // Constants and helpers
  var STATUSES = ['Waiting', 'Under Repair', 'Ready for Pickup', 'Completed'];
  var EM_STATUSES = ['Pending', 'Dispatched', 'Resolved', 'Cancelled'];
  // Status descriptions shown to customers.
  var STATUS_HELP = {
    'Waiting': 'We received your motorcycle. It is waiting for a mechanic.',
    'Under Repair': 'A mechanic is fixing it now.',
    'Ready for Pickup': 'It is done! You can pick it up at the shop.',
    'Completed': 'Finished and picked up.'
  };
  var EM_HELP = {
    'Pending': 'Request sent. The shop will call you.',
    'Dispatched': 'A mechanic is on the way.',
    'Resolved': 'Done.',
    'Cancelled': 'Cancelled.'
  };
  var URGENCY_TEXT = { 'Low': 'I can wait', 'High': 'I need help soon', 'Critical': 'I am stuck / it is not safe' };
  var URGENCY = ['Low', 'High', 'Critical'];
  var MOTO_TYPES = ['Scooter', 'Underbone', 'Standard', 'Sport', 'Big Bike', 'Tricycle', 'Other'];
  var MOTO_BRANDS = ['Honda', 'Yamaha', 'Suzuki', 'Kawasaki', 'Kymco', 'SYM', 'Rusi', 'Motorstar', 'Skygo', 'Bajaj'];
  var METHODS = ['Cash', 'GCash', 'Bank Transfer', 'Other'];

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var peso = function (n) {
    return '₱' + (+n || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };
  // Date, e.g. Nov 20, 2026
  var fmtDay = function (s) {
    return s ? new Date(s.length > 10 ? s : s + 'T00:00:00').toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' }) : '';
  };
  // Time, e.g. 4:03 PM
  var fmtTime = function (d) {
    return d ? new Date(d).toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit', hour12: true }) : '';
  };
  // Date and time of a record, e.g. Nov 20, 2026, 4:03 PM
  var fmtDate = function (d) { return d ? fmtDay(d) + ', ' + fmtTime(d) : ''; };
  // Table cell format: date on the first line, time on the second.
  var fmtDateCell = function (d) { return d ? '<span class="dt">' + fmtDay(d) + '<br><small>' + fmtTime(d) + '</small></span>' : ''; };
  function localDate(iso) {
    var d = new Date(iso);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function todayStr() { return localDate(new Date().toISOString()); }
  function slug(s) { return String(s).replace(/\s/g, '').toLowerCase(); }
  function badge(s) { return '<span class="badge s-' + slug(s) + '">' + esc(s) + '</span>'; }
  function urgBadge(u) { return '<span class="badge u-' + slug(u) + '">' + esc(u) + '</span>'; }
  function opts(list, sel) {
    return list.map(function (x) { return '<option' + (x === sel ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('');
  }
  function toast(msg, bad) {
    var t = $('#toast');
    t.textContent = msg; t.className = 'show' + (bad ? ' bad' : '');
    clearTimeout(toast.t);
    toast.t = setTimeout(function () { t.className = ''; }, 2600);
  }
  function csvCell(v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }

  var cust = function (id) { return DB.get('customers', id); };
  var moto = function (id) { return DB.get('motorcycles', id); };
  var userOf = function (id) { return DB.get('users', id); };
  var custName = function (id) { var c = cust(id); return c ? c.name : '—'; };
  var mechOf = function (id) { return DB.get('mechanics', id); };
  var mechName = function (id) { var m = mechOf(id); return m ? m.name : '—'; };
  function motoLabel(m) { return m ? m.brand + ' ' + m.model + ' (' + m.plate + ')' : '—'; }
  function newestFirst(a, b) { return (b.createdAt || '').localeCompare(a.createdAt || ''); }

  // Modal
  function modal(title, body, o) {
    o = o || {};
    var m = $('#modal');
    m.innerHTML = '<div class="modal-box' + (o.wide ? ' wide' : '') + '"><div class="modal-head"><h3>' + title +
      '</h3><button class="x" type="button" onclick="App.closeModal()">×</button></div>' +
      '<form id="mform" autocomplete="off"><div class="modal-body">' + body + '</div><div class="modal-foot">' +
      (o.hideSave
        ? '<button type="button" class="btn" onclick="App.closeModal()">Close</button>'
        : '<button type="button" class="btn ghost" onclick="App.closeModal()">Cancel</button><button class="btn primary">' + (o.saveLabel || 'Save') + '</button>') +
      '</div></form></div>';
    labelCells(m);
    m.classList.add('open');
    $('#mform').onsubmit = function (e) {
      e.preventDefault();
      if (!o.onSave) return;
      var r;
      try { r = o.onSave(e.target); } catch (err) { toast(err.message || String(err), true); return; }
      if (r !== false) closeModal();
    };
  }
  function closeModal() { $('#modal').classList.remove('open'); $('#modal').innerHTML = ''; }
  function confirmBox(msg) { return window.confirm(msg); }
  var phoneVal = function (x) { var d = String(x == null ? '' : x).replace(/\D/g, ''); return d; };   // digits only, used to prefill forms
  var PHONE_ATTR = ' inputmode="numeric" placeholder="09XXXXXXXXX" oninput="this.value=this.value.replace(/\\D/g,\'\').slice(0,11)\"';
  function val(form, name) { var el = form.elements[name]; return el ? el.value.trim() : ''; }

  // Motorcycle form fields shared by the Add Motorcycle and Add Customer forms.
  // Brand is selected from a list; choosing "Other" shows a text input.
  function motoFields(m, required) {
    m = m || {};
    var known = MOTO_BRANDS.indexOf(m.brand) >= 0, other = !!m.brand && !known;
    var req = required ? ' required' : '';
    return '<div class="grid2"><div class="field"><label>Brand' + (required ? ' *' : '') + '</label>' +
      '<select name="brandSel"' + req + ' onchange="UI.brandPick(this)"><option value="">— select brand —</option>' +
      MOTO_BRANDS.map(function (b) { return '<option' + (b === m.brand ? ' selected' : '') + '>' + esc(b) + '</option>'; }).join('') +
      '<option value="__other"' + (other ? ' selected' : '') + '>Other…</option></select>' +
      '<input name="brandOther" placeholder="Type the brand" value="' + esc(other ? m.brand : '') + '" style="margin-top:6px;' + (other ? '' : 'display:none') + '"' + (other && required ? ' required' : '') + '></div>' +
      '<div class="field"><label>Model' + (required ? ' *' : '') + '</label><input name="model"' + req + ' value="' + esc(m.model || '') + '" placeholder="e.g. Click 125"></div></div>' +
      '<div class="grid2"><div class="field"><label>Plate number' + (required ? ' *' : '') + '</label><input name="plate"' + req + ' value="' + esc(m.plate || '') + '" placeholder="e.g. ABC 1234"></div>' +
      '<div class="field"><label>Type</label><select name="type">' + opts(MOTO_TYPES, m.type || 'Scooter') + '</select></div></div>';
  }
  function brandPick(sel) {
    var o = sel.form.elements.brandOther, show = sel.value === '__other';
    o.style.display = show ? '' : 'none';
    o.required = show && sel.required;
    if (show) o.focus(); else o.value = '';
  }
  function readMoto(f) {
    var b = f.elements.brandSel.value;
    return { brand: b === '__other' ? f.elements.brandOther.value.trim() : b, model: val(f, 'model'), plate: val(f, 'plate'), type: f.elements.type.value };
  }


  // Navigation. Each app (owner / customer) gives its own menu with UI.setNav().
  var NAV = [];
  var VIEWS = {};
  function setNav(list) {
    NAV.length = 0;
    list.forEach(function (n) { NAV.push(n); });
  }

  var view = 'dashboard';
  var F = {};                       // filter state per view
  function fil(v) { return F[v] || (F[v] = { q: '', s: '', u: '' }); }
  var TBL = {};                     // table renderers per view

  function go(v) {
    if (!NAV.some(function (n) { return n.id === v; })) v = 'dashboard';
    view = v;
    $('#sidebar').classList.remove('open');
    $('#nav').innerHTML = NAV.map(function (n) {
      return '<a class="' + (n.id === v ? 'on' : '') + '" onclick="App.go(\'' + n.id + '\')">' + n.label + '</a>';
    }).join('');
    var nav = NAV.filter(function (n) { return n.id === v; })[0];
    $('#pageTitle').textContent = nav.label;
    $('#content').innerHTML = VIEWS[v]();
    labelCells($('#content'));
    window.scrollTo(0, 0);
  }
  function refresh() { go(view); }
  function refreshTable() { var t = $('#tbl'); if (t && TBL[view]) { t.innerHTML = TBL[view](); labelCells(t); } }
  // On mobile, table rows are displayed as cards, so each cell carries its column label.
  function labelCells(root) {
    Array.prototype.forEach.call(root.querySelectorAll('table'), function (tb) {
      var heads = Array.prototype.map.call(tb.querySelectorAll('thead th'), function (th) { return th.textContent.trim(); });
      tb.classList.add('stack');
      Array.prototype.forEach.call(tb.querySelectorAll('tbody tr'), function (tr) {
        Array.prototype.forEach.call(tr.children, function (td, i) {
          if (heads[i] && heads[i] !== 'Actions') td.setAttribute('data-label', heads[i]);
        });
      });
    });
  }

  function table(cols, rows, emptyMsg) {
    if (!rows.length) return '<div class="tablewrap"><div class="empty">' + (emptyMsg || 'No records found.') + '</div></div>';
    return '<div class="tablewrap"><table><thead><tr>' + cols.map(function (c) {
      var num = /^#?\$?num:/.test(c);
      return '<th' + (num ? ' class="num"' : '') + '>' + esc(c.replace(/^num:/, '')) + '</th>';
    }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
  }
  function searchBox(v, placeholder) {
    return '<div class="grow"><input type="search" placeholder="' + placeholder + '" value="' + esc(fil(v).q) + '" oninput="App.filter(\'' + v + '\',\'q\',this.value)"></div>';
  }
  function matches(q, parts) {
    q = (q || '').toLowerCase().trim();
    return !q || parts.join(' ').toLowerCase().indexOf(q) >= 0;
  }


  function download(name, text, mime) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: mime || 'text/plain' }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  // Repair history table, used in the customer, motorcycle and "My Motorcycles" histories.
  function repairHistoryTable(reps, showMoto) {
    return table(['Job #', 'Date'].concat(showMoto ? ['Motorcycle'] : []).concat(['Problem', 'Status', 'num:Total', 'Payment', '']), reps.map(function (r) {
      var t = Payments.totals(r);
      return '<tr><td>#' + r.id + '</td><td>' + fmtDateCell(r.createdAt) + '</td>' + (showMoto ? '<td>' + esc(motoLabel(moto(r.motorcycleId))) + '</td>' : '') +
        '<td>' + esc(r.problem) + '</td><td>' + badge(r.status) + '</td><td class="num">' + peso(t.total) + '</td><td>' + badge(t.status) +
        '</td><td><button type="button" class="btn sm" onclick="App.viewRepair(' + r.id + ')">Details</button></td></tr>';
    }), 'No repair history yet.');
  }

  function isNewRequest(r) { return Requests.isNewRequest(r); }

  // Public interface used by the other modules.
  // The owner and customer apps add their own functions here (myRepairs, myMotos, ...).
  window.UI = {
    role: ROLE,
    view: function () { return view; },
    $: $,
    $$: $$,
    EM_HELP: EM_HELP,
    EM_STATUSES: EM_STATUSES,
    F: F,
    METHODS: METHODS,
    MOTO_TYPES: MOTO_TYPES,
    MOTO_BRANDS: MOTO_BRANDS,
    motoFields: motoFields,
    brandPick: brandPick,
    readMoto: readMoto,
    NAV: NAV,
    setNav: setNav,
    PHONE_ATTR: PHONE_ATTR,
    STATUSES: STATUSES,
    STATUS_HELP: STATUS_HELP,
    TBL: TBL,
    URGENCY: URGENCY,
    URGENCY_TEXT: URGENCY_TEXT,
    VIEWS: VIEWS,
    badge: badge,
    closeModal: closeModal,
    confirmBox: confirmBox,
    csvCell: csvCell,
    cust: cust,
    custName: custName,
    download: download,
    esc: esc,
    fil: fil,
    fmtDate: fmtDate,
    fmtDay: fmtDay,
    fmtTime: fmtTime,
    fmtDateCell: fmtDateCell,
    go: go,
    isNewRequest: isNewRequest,
    labelCells: labelCells,
    localDate: localDate,
    matches: matches,
    me: me,
    mechName: mechName,
    mechOf: mechOf,
    modal: modal,
    moto: moto,
    motoLabel: motoLabel,
    newestFirst: newestFirst,
    opts: opts,
    peso: peso,
    phoneVal: phoneVal,
    refresh: refresh,
    refreshTable: refreshTable,
    reportError: reportError,
    repairHistoryTable: repairHistoryTable,
    searchBox: searchBox,
    slug: slug,
    table: table,
    toast: toast,
    todayStr: todayStr,
    urgBadge: urgBadge,
    userOf: userOf,
    val: val
  };

  // Event handlers exposed as App.<name>(). Each module registers its own.
  window.App = {
    go: go, closeModal: closeModal,
    filter: function (v, k, value) { fil(v)[k] = value; refreshTable(); }
  };

  // Date and time display in the top bar.
  function tickClock() {
    var n = new Date();
    $('#clockDate').textContent = n.toLocaleDateString('en-PH', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
    $('#clockTime').textContent = n.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true });
  }
  tickClock();
  setInterval(tickClock, 1000);

  $('#menuBtn').onclick = function () { $('#sidebar').classList.toggle('open'); };
  $('#modal').addEventListener('mousedown', function (e) { if (e.target.id === 'modal') closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
})();
