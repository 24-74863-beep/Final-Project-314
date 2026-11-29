// Service: customer repair requests (maximum of 3 pending, cancellable until confirmed)
(function (global) {
  'use strict';

  function today() { return DB.dayOf(new Date().toISOString()); }

  var Requests = {
    // A repair requested online that the shop has not yet processed.
    isNewRequest: function (r) {
      return !!r.requested && !r.mechanicId && !(r.services || []).length && !(r.parts || []).length && r.status === 'Waiting';
    },

    // Customer "Request a repair" form.
    request: function (customerId, f) {
      var m = DB.get('motorcycles', +f.motorcycleId), problem = String(f.problem || '').trim(), pd = f.preferredDate || '';
      if (!m || m.customerId !== customerId) throw new Error('Please choose one of your motorcycles.');
      if (!problem) throw new Error('Please tell us what the problem is.');
      if (pd && pd < today()) throw new Error('The date cannot be in the past.');
      var waiting = DB.all('repairs').filter(function (r) { return r.customerId === customerId && Requests.isNewRequest(r); }).length;
      if (waiting >= 3) throw new Error('You already have 3 requests waiting for the shop. Please wait for them to be confirmed.');
      return DB.insert('repairs', { motorcycleId: m.id, customerId: customerId, problem: problem, mechanicId: null, status: 'Waiting', isEmergency: false,
        services: [], parts: [], notes: '', requested: true, preferredDate: pd, updatedAt: new Date().toISOString() });
    },

    // Cancels the customer's own request while it is still new. Returns false once it can no longer be cancelled.
    cancelRequest: function (id, customerId) {
      var r = DB.get('repairs', id);
      if (!r || r.customerId !== customerId || !Requests.isNewRequest(r)) return false;
      DB.remove('repairs', id);
      return true;
    }
  };

  global.Requests = Requests;
})(window);
