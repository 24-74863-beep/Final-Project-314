// OWNER page: Emergency Services list, update form, create repair job from a request
(function () {
  'use strict';

  var UI = window.UI, App = window.App;
  var EM_STATUSES = UI.EM_STATUSES,
      PHONE_ATTR = UI.PHONE_ATTR,
      TBL = UI.TBL,
      URGENCY = UI.URGENCY,
      VIEWS = UI.VIEWS,
      badge = UI.badge,
      confirmBox = UI.confirmBox,
      cust = UI.cust,
      esc = UI.esc,
      fil = UI.fil,
      fmtDateCell = UI.fmtDateCell,
      matches = UI.matches,
      mechName = UI.mechName,
      modal = UI.modal,
      moto = UI.moto,
      motoLabel = UI.motoLabel,
      newestFirst = UI.newestFirst,
      opts = UI.opts,
      phoneVal = UI.phoneVal,
      refresh = UI.refresh,
      searchBox = UI.searchBox,
      table = UI.table,
      toast = UI.toast,
      todayStr = UI.todayStr,
      urgBadge = UI.urgBadge,
      val = UI.val;
  function mechOptions() { return UI.mechOptions.apply(null, arguments); }
  function repairForm() { return UI.repairForm.apply(null, arguments); }

  TBL.emergency = function () {
    var f = fil('emergency');
    var rows = UI.myEmergencies().filter(function (e) {
      if (f.s && e.status !== f.s) return false;
      if (f.u && e.urgency !== f.u) return false;
      return matches(f.q, [e.contactName, e.phone, e.location, e.problem]);
    }).sort(function (a, b) {
      var open = function (e) { return e.status === 'Pending' || e.status === 'Dispatched' ? 0 : 1; };
      return open(a) - open(b) || newestFirst(a, b);
    }).map(function (e) {
      var m = e.motorcycleId ? moto(e.motorcycleId) : null;
      var acts = '<button class="btn sm" onclick="App.emForm(' + e.id + ')">Update</button>';
      if (!e.repairId && e.status !== 'Cancelled' && e.status !== 'Resolved') acts += '<button class="btn sm primary" onclick="App.emToRepair(' + e.id + ')">Create repair job</button>';
      if (e.repairId) acts += '<button class="btn sm" onclick="App.viewRepair(' + e.repairId + ')">Job #' + e.repairId + '</button>';
      acts += '<button class="btn sm danger" onclick="App.delEm(' + e.id + ')">Delete</button>';
      return '<tr><td>' + e.id + '</td><td>' + fmtDateCell(e.createdAt) + '</td><td>' + esc(e.contactName) + '<br><small>' + esc(e.phone) + '</small></td>' +
        '<td>' + esc(m ? motoLabel(m) : e.motoInfo) + '</td><td>' + esc(e.location) + '</td><td>' + esc(e.problem) + '</td><td>' + urgBadge(e.urgency) +
        '</td><td>' + badge(e.status) + '</td><td>' + esc(mechName(e.mechanicId)) + '</td><td>' + acts + '</td></tr>';
    });
    return table(['#', 'Date', 'Contact', 'Motorcycle', 'Location', 'Problem', 'Urgency', 'Status', 'Mechanic', 'Actions'], rows, 'No emergency requests.');
  };
  VIEWS.emergency = function () {
    var f = fil('emergency');
    return '<div class="toolbar">' + searchBox('emergency', 'Search contact, location, problem…') +
      '<select onchange="App.filter(\'emergency\',\'s\',this.value)"><option value="">All statuses</option>' + EM_STATUSES.map(function (s) { return '<option' + (f.s === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select>' +
      '<select onchange="App.filter(\'emergency\',\'u\',this.value)"><option value="">All urgency</option>' + URGENCY.map(function (s) { return '<option' + (f.u === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select>' +
      '</div>' +
      '<div id="tbl">' + TBL.emergency() + '</div>';
  };
  function motoOptionsFor(customerId, sel) {
    var list = DB.all('motorcycles').filter(function (m) { return !customerId || m.customerId === +customerId; });
    return '<option value="">— not registered / other —</option>' + list.map(function (m) {
      return '<option value="' + m.id + '"' + (m.id === sel ? ' selected' : '') + '>' + esc(motoLabel(m)) + '</option>';
    }).join('');
  }
  function emForm(id) {
    var e = id ? DB.get('emergencies', id) : null;
    var d = e || { customerId: null, contactName: '', phone: '', motorcycleId: null, motoInfo: '', location: '', problem: '', urgency: 'High', status: 'Pending', mechanicId: null };
    var body = '<div class="field"><label>Registered customer</label><select name="customerId" onchange="App.emCustPick(this)"><option value="">— walk-in / not registered —</option>' +
      DB.all('customers').map(function (c) { return '<option value="' + c.id + '"' + (c.id === d.customerId ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select></div>';
    body += '<div class="grid2"><div class="field"><label>Contact name *</label><input name="contactName" required value="' + esc(d.contactName) + '"></div>' +
      '<div class="field"><label>Mobile number * <span class="opt">(11 digits)</span></label><input name="phone" required' + PHONE_ATTR + ' value="' + esc(phoneVal(d.phone)) + '"></div></div>' +
      '<div class="field"><label>Motorcycle</label><select name="motorcycleId">' + motoOptionsFor(d.customerId, d.motorcycleId) + '</select></div>' +
      '<div class="field"><label>Motorcycle details (if not registered)</label><input name="motoInfo" value="' + esc(d.motoInfo) + '" placeholder="Brand, model, plate"></div>' +
      '<div class="field"><label>Location of the motorcycle *</label><input name="location" required value="' + esc(d.location) + '" placeholder="Where should the mechanic go?"></div>' +
      '<div class="field"><label>Problem *</label><textarea name="problem" required>' + esc(d.problem) + '</textarea></div>' +
      '<div class="field"><label>Urgency</label><select name="urgency">' + opts(URGENCY, d.urgency) + '</select></div>';
    if (e) {
      body += '<div class="grid2"><div class="field"><label>Status</label><select name="status">' + opts(EM_STATUSES, d.status) + '</select></div>' +
        '<div class="field"><label>Assigned mechanic</label><select name="mechanicId">' + mechOptions(d.mechanicId, todayStr(), null) + '</select></div></div>';
    }
    modal(e ? 'Update Emergency Request #' + e.id : 'Emergency Service Request', body, {
      saveLabel: e ? 'Save' : 'Submit request',
      onSave: function (f) {
        Emergencies.save(e ? e.id : null, {
          customerId: f.elements.customerId.value ? +f.elements.customerId.value : null,
          contactName: val(f, 'contactName'), phone: val(f, 'phone'),
          motorcycleId: f.elements.motorcycleId && f.elements.motorcycleId.value ? +f.elements.motorcycleId.value : null,
          motoInfo: val(f, 'motoInfo'), location: val(f, 'location'), problem: val(f, 'problem'), urgency: f.elements.urgency.value,
          status: e ? f.elements.status.value : undefined, mechanicId: e ? f.elements.mechanicId.value : undefined
        });
        toast(e ? 'Emergency request updated.' : 'Emergency request submitted. The shop will contact you.'); setTimeout(refresh, 0);
      }
    });
  }
  function emCustPick(sel) {
    var c = cust(+sel.value), f = sel.form;
    if (c) { f.elements.contactName.value = c.name; f.elements.phone.value = phoneVal(c.phone); }
    f.elements.motorcycleId.innerHTML = motoOptionsFor(sel.value, null);
  }
  function emToRepair(id) {
    var e = DB.get('emergencies', id);
    var m = e.motorcycleId ? moto(e.motorcycleId) : null;
    repairForm(null, { motorcycleId: m ? m.id : null, problem: e.problem + (e.location ? ' (Location: ' + e.location + ')' : ''), isEmergency: true, emergencyId: id, mechanicId: e.mechanicId || null });
  }
  function delEm(id) { if (!confirmBox('Delete this emergency request?')) return; Emergencies.remove(id); toast('Deleted.'); refresh(); }

  App.emForm = emForm; App.emCustPick = emCustPick; App.emToRepair = emToRepair; App.delEm = delEm;
})();
