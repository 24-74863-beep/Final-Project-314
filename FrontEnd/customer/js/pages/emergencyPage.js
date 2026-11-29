// CUSTOMER page: "Emergency Help" list and the emergency request form
(function () {
  'use strict';

  var UI = window.UI, App = window.App;
  var EM_HELP = UI.EM_HELP,
      PHONE_ATTR = UI.PHONE_ATTR,
      TBL = UI.TBL,
      URGENCY = UI.URGENCY,
      URGENCY_TEXT = UI.URGENCY_TEXT,
      VIEWS = UI.VIEWS,
      badge = UI.badge,
      confirmBox = UI.confirmBox,
      cust = UI.cust,
      esc = UI.esc,
      fil = UI.fil,
      fmtDateCell = UI.fmtDateCell,
      matches = UI.matches,
      me = UI.me,
      modal = UI.modal,
      moto = UI.moto,
      motoLabel = UI.motoLabel,
      newestFirst = UI.newestFirst,
      phoneVal = UI.phoneVal,
      refresh = UI.refresh,
      table = UI.table,
      toast = UI.toast,
      val = UI.val;

  TBL.emergency = function () {
    var f = fil('emergency');
    var rows = UI.myEmergencies().sort(function (a, b) {
      var open = function (e) { return e.status === 'Pending' || e.status === 'Dispatched' ? 0 : 1; };
      return open(a) - open(b) || newestFirst(a, b);
    }).map(function (e) {
      var m = e.motorcycleId ? moto(e.motorcycleId) : null;
      var acts = e.status === 'Pending' ? '<button class="btn sm danger" onclick="App.cancelEm(' + e.id + ')">Cancel request</button>' : '';
      return '<tr><td>' + fmtDateCell(e.createdAt) + '</td><td>' + esc(m ? motoLabel(m) : (e.motoInfo || '—')) + '</td><td>' + esc(e.location) + '</td><td>' + esc(e.problem) +
        '</td><td>' + badge(e.status) + '<br><small>' + esc(EM_HELP[e.status] || '') + '</small></td><td>' + acts + '</td></tr>';
    });
    return table(['Date', 'Motorcycle', 'Where', 'What happened', 'Status', ''], rows, 'No emergency requests. If your motorcycle breaks down, use the Emergency help button on the Home page.');
  };
  VIEWS.emergency = function () {
    return '<p class="help">Motorcycle broke down? Use the Emergency help button on the Home page. The shop will call you.</p>' +
      '<div class="toolbar"><div class="grow"></div></div>' +
      '<div id="tbl">' + TBL.emergency() + '</div>';
  };

  // New emergency request (customers cannot edit a request after sending it; they can cancel it while it is Pending).
  function emForm() {
    var myC = cust(me.customerId);
    var d = { contactName: myC ? myC.name : '', phone: myC ? phoneVal(myC.phone) : '' };
    var mine = UI.myMotos();
    var body = '<p class="help" style="margin-top:0">Tell us where you are and what happened. The shop will call you.</p>' +
      '<div class="field"><label>Where are you? *</label><input name="location" required placeholder="Street, barangay or landmark"></div>' +
      '<div class="field"><label>What happened? *</label><textarea name="problem" required placeholder="e.g. My motorcycle will not start"></textarea></div>' +
      (mine.length
        ? '<div class="field"><label>Which motorcycle?</label><select name="motorcycleId">' + mine.map(function (m) { return '<option value="' + m.id + '">' + esc(motoLabel(m)) + '</option>'; }).join('') + '<option value="">Other / not in the list</option></select></div>'
        : '<div class="field"><label>Your motorcycle (brand, model, plate)</label><input name="motoInfo" placeholder="e.g. Honda Click, ABC 1234"></div>') +
      '<div class="field"><label>How urgent is it?</label><select name="urgency">' + URGENCY.map(function (u) { return '<option value="' + u + '"' + (u === 'High' ? ' selected' : '') + '>' + URGENCY_TEXT[u] + '</option>'; }).join('') + '</select></div>' +
      '<div class="grid2"><div class="field"><label>Your name *</label><input name="contactName" required value="' + esc(d.contactName) + '"></div>' +
      '<div class="field"><label>Mobile number to call * <span class="opt">(11 digits)</span></label><input name="phone" required' + PHONE_ATTR + ' value="' + esc(phoneVal(d.phone)) + '"></div></div>';
    modal('Emergency Help', body, {
      saveLabel: 'Send request',
      onSave: function (f) {
        var data = Emergencies.save(null, {
          customerId: me.customerId,
          contactName: val(f, 'contactName'), phone: val(f, 'phone'),
          motorcycleId: f.elements.motorcycleId && f.elements.motorcycleId.value ? +f.elements.motorcycleId.value : null,
          motoInfo: val(f, 'motoInfo'), location: val(f, 'location'), problem: val(f, 'problem'), urgency: f.elements.urgency.value
        });
        toast('Request sent! The shop will call you at ' + data.phone + '.'); setTimeout(refresh, 0);
      }
    });
  }
  function cancelEm(id) {
    var e = DB.get('emergencies', id);
    if (!e || e.customerId !== me.customerId) return;       // customers can only cancel their own requests
    if (!confirmBox('Cancel this emergency request?')) return;
    Emergencies.cancel(id); toast('Request cancelled.'); refresh();
  }

  App.emForm = emForm; App.cancelEm = cancelEm;
})();
