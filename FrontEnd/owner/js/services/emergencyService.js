// Service: emergency (breakdown) requests
(function (global) {
  'use strict';

  var Emergencies = {
    // f = { customerId, contactName, phone, motorcycleId, motoInfo, location, problem, urgency, status?, mechanicId? }
    // status and mechanicId apply only when the owner updates an existing request.
    save: function (id, f) {
      var data = {
        customerId: f.customerId || null, contactName: String(f.contactName || '').trim(), phone: Validate.cleanPhone(f.phone, true),
        motorcycleId: f.motorcycleId || null, motoInfo: String(f.motoInfo || '').trim(), location: String(f.location || '').trim(),
        problem: String(f.problem || '').trim(), urgency: f.urgency
      };
      if (!data.contactName || !data.phone || !data.location || !data.problem) throw new Error('Please complete all required fields.');
      if (id) {
        if (f.status !== undefined) { data.status = f.status; data.mechanicId = f.mechanicId || null; }
        DB.update('emergencies', id, data);
      } else DB.insert('emergencies', Object.assign(data, { status: 'Pending', mechanicId: null, repairId: null }));
      return data;
    },
    cancel: function (id) { DB.update('emergencies', id, { status: 'Cancelled' }); },
    remove: function (id) { DB.remove('emergencies', id); }
  };

  global.Emergencies = Emergencies;
})(window);
