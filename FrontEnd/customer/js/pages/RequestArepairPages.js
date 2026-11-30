// CUSTOMER page: "Request a Repair" form, status descriptions, request cancellation
(function () {
  'use strict';

  var UI = window.UI, App = window.App;
  var STATUS_HELP = UI.STATUS_HELP,
      confirmBox = UI.confirmBox,
      esc = UI.esc,
      isNewRequest = UI.isNewRequest,
      me = UI.me,
      modal = UI.modal,
      motoLabel = UI.motoLabel,
      myMotos = UI.myMotos,
      refresh = UI.refresh,
      toast = UI.toast,
      todayStr = UI.todayStr,
      val = UI.val;
  function motoForm() { return UI.motoForm.apply(null, arguments); }

  // Status description shown to the customer. A new request has its own message.
  function statusHelp(r) { return isNewRequest(r) ? 'We received your request. The shop will confirm it.' : (STATUS_HELP[r.status] || ''); }

  function reqForm() {
    var mine = myMotos();
    if (!mine.length) { toast('Please add your motorcycle first.', true); motoForm(); return; }
    modal('Request a Repair',
      '<p class="help" style="margin-top:0">Tell the shop what is wrong. The shop will confirm your request and set the price.</p>' +
      '<div class="field"><label>Which motorcycle? *</label><select name="motorcycleId">' + mine.map(function (m) { return '<option value="' + m.id + '">' + esc(motoLabel(m)) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>What is the problem? *</label><textarea name="problem" required placeholder="e.g. Brake is soft and makes noise"></textarea></div>' +
      '<div class="field"><label>When do you want to bring it?</label><input name="preferredDate" type="date" min="' + todayStr() + '"></div>', {
      saveLabel: 'Send request',
      onSave: function (f) {
        Requests.request(me.customerId, { motorcycleId: f.elements.motorcycleId.value, problem: val(f, 'problem'), preferredDate: f.elements.preferredDate.value });
        toast('Request sent! The shop will confirm it.'); setTimeout(function () { App.go('myrepairs'); }, 0);
      }
    });
  }
  function cancelReq(id) {
    if (!confirmBox('Cancel this repair request?')) return;
    if (!Requests.cancelRequest(id, me.customerId)) { toast('This request can no longer be cancelled.', true); return; }
    toast('Request cancelled.'); refresh();
  }

  App.reqForm = reqForm; App.cancelReq = cancelReq;
  UI.statusHelp = statusHelp;
})();
