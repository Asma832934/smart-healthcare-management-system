import React, { useContext, useEffect, useMemo, useState } from 'react';
import { AuthContext } from '../auth/AuthProvider.jsx';
import { getAppointments, updateAppointmentStatus } from '../api/appointmentsApi.js';
import { createBasePrescription, addPrescriptionVersion } from '../api/prescriptionsApi.js';
import { getPatientMedicalRecords, createMedicalRecord } from '../api/medicalRecordsApi.js';
import { createInvoice } from '../api/billingApi.js';

import Loader from '../components/ui/Loader.jsx';
import ErrorBox from '../components/ui/ErrorBox.jsx';

const APPOINTMENT_STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'];

export default function DoctorDashboard() {
  const { user } = useContext(AuthContext);
  if (user?.role_name !== 'Doctor') {
    return (
      <div className="appMain">
        <div className="card cardPad">
          <div className="sectionTitle">Not authorized</div>
          <div className="hint">This page is for Doctor role.</div>
        </div>
      </div>
    );
  }
  const [appointments, setAppointments] = useState([]);
  const [loadingAppointments, setLoadingAppointments] = useState(true);
  const [appointmentsError, setAppointmentsError] = useState('');

  const [statusUpdate, setStatusUpdate] = useState({});
  const [statusError, setStatusError] = useState('');
  const [statusLoadingFor, setStatusLoadingFor] = useState(null);

  const [prescriptionForm, setPrescriptionForm] = useState({
    appointment_id: '',
    medication_name: '',
    prescription_status_name: 'active',
    dosage: '',
    frequency: '',
    duration_days: '',
    instructions: '',
  });
  const [prescriptionLoading, setPrescriptionLoading] = useState(false);
  const [prescriptionError, setPrescriptionError] = useState('');
  const [prescriptionSuccess, setPrescriptionSuccess] = useState('');

  const patientCandidates = useMemo(() => {
    const s = new Set();
    for (const a of appointments) s.add(a.patient_user_id);
    return Array.from(s).filter(Boolean);
  }, [appointments]);

  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [records, setRecords] = useState([]);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [recordsError, setRecordsError] = useState('');

  const [recordCreate, setRecordCreate] = useState({
    appointment_id: '',
    record_type_name: 'general',
    record_title: '',
    record_content: '',
  });
  const [recordCreateLoading, setRecordCreateLoading] = useState(false);
  const [recordCreateError, setRecordCreateError] = useState('');
  const [recordCreateSuccess, setRecordCreateSuccess] = useState('');

  const doctorAppointmentIds = useMemo(() => {
    return appointments.map((a) => a.appointment_id).filter(Boolean);
  }, [appointments]);

  const [invoiceForm, setInvoiceForm] = useState({
    appointment_id: '',
    billing_status_name: 'unpaid',
    currency_code: 'USD',
    due_at: '',
    notes: '',
    line_items: [
      {
        item_code: '',
        description: '',
        quantity: 1,
        unit_price: 0,
        tax_amount: 0,
      },
    ],
  });
  const [invoiceLoading, setInvoiceLoading] = useState(false);
  const [invoiceError, setInvoiceError] = useState('');
  const [invoiceSuccess, setInvoiceSuccess] = useState('');

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        setLoadingAppointments(true);
        setAppointmentsError('');
        const res = await getAppointments();
        if (!mounted) return;
        setAppointments(res.data || res || []);
      } catch (e) {
        if (!mounted) return;
        setAppointmentsError(e?.response?.data?.message || 'Failed to load appointments');
      } finally {
        if (mounted) setLoadingAppointments(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const handleUpdateStatus = async (appointmentId) => {
    setStatusError('');
    const status_name = statusUpdate[appointmentId] || 'confirmed';
    setStatusLoadingFor(appointmentId);
    try {
      await updateAppointmentStatus(appointmentId, { status_name });
      const res = await getAppointments();
      setAppointments(res.data || res || []);
    } catch (err) {
      setStatusError(err?.response?.data?.message || 'Failed to update appointment status');
    } finally {
      setStatusLoadingFor(null);
    }
  };

  const handleCreatePrescriptionVersion = async (e) => {
    e.preventDefault();
    setPrescriptionError('');
    setPrescriptionSuccess('');
    if (!prescriptionForm.appointment_id || !prescriptionForm.medication_name) {
      setPrescriptionError('appointment_id and medication_name are required');
      return;
    }
    if (!prescriptionForm.dosage || !prescriptionForm.frequency || !prescriptionForm.prescription_status_name) {
      setPrescriptionError('dosage, frequency, and prescription_status_name are required');
      return;
    }

    setPrescriptionLoading(true);
    try {
      const base = await createBasePrescription({
        appointment_id: Number(prescriptionForm.appointment_id),
        medication_name: prescriptionForm.medication_name,
      });
      const prescriptionId = base.prescription_id || base.data?.prescription_id || base.prescription_id;
      if (!prescriptionId) throw new Error('Failed to create base prescription');

      const version = await addPrescriptionVersion(prescriptionId, {
        prescription_status_name: prescriptionForm.prescription_status_name,
        dosage: prescriptionForm.dosage,
        frequency: prescriptionForm.frequency,
        duration_days: prescriptionForm.duration_days ? Number(prescriptionForm.duration_days) : null,
        instructions: prescriptionForm.instructions || null,
      });

      setPrescriptionSuccess(`Prescription saved${version?.prescription_version_id ? ` (version: ${version.prescription_version_id})` : ''}`);
      setPrescriptionForm((s) => ({
        ...s,
        dosage: '',
        frequency: '',
        duration_days: '',
        instructions: '',
      }));
    } catch (err) {
      setPrescriptionError(err?.response?.data?.message || 'Failed to create prescription version');
    } finally {
      setPrescriptionLoading(false);
    }
  };

  const handleLoadRecords = async () => {
    setRecordsError('');
    setRecordsLoading(true);
    setRecords([]);
    try {
      const res = await getPatientMedicalRecords(selectedPatientId);
      setRecords(res.data || res || []);
    } catch (err) {
      setRecordsError(err?.response?.data?.message || 'Failed to load medical records');
    } finally {
      setRecordsLoading(false);
    }
  };

  const handleCreateRecord = async (e) => {
    e.preventDefault();
    setRecordCreateError('');
    setRecordCreateSuccess('');
    if (!selectedPatientId) {
      setRecordCreateError('Select a patient first');
      return;
    }
    if (!recordCreate.record_type_name || !recordCreate.record_content) {
      setRecordCreateError('record_type_name and record_content are required');
      return;
    }
    setRecordCreateLoading(true);
    try {
      await createMedicalRecord({
        patient_user_id: Number(selectedPatientId),
        appointment_id: recordCreate.appointment_id ? Number(recordCreate.appointment_id) : null,
        record_type_name: recordCreate.record_type_name,
        record_title: recordCreate.record_title || null,
        record_content: recordCreate.record_content,
      });
      setRecordCreateSuccess('Medical record created');
      setRecordCreate({ appointment_id: '', record_type_name: recordCreate.record_type_name, record_title: '', record_content: '' });
      // reload if previously loaded
      if (selectedPatientId) await handleLoadRecords();
    } catch (err) {
      setRecordCreateError(err?.response?.data?.message || 'Failed to create medical record');
    } finally {
      setRecordCreateLoading(false);
    }
  };

  const handleCreateInvoice = async (e) => {
    e.preventDefault();
    setInvoiceError('');
    setInvoiceSuccess('');
    if (!invoiceForm.appointment_id) {
      setInvoiceError('appointment_id is required');
      return;
    }
    const lineItems = invoiceForm.line_items || [];
    const validItems = lineItems.filter((li) => li.description && li.quantity > 0);
    if (!validItems.length) {
      setInvoiceError('At least one valid line item is required');
      return;
    }

    setInvoiceLoading(true);
    try {
      const payload = {
        appointment_id: Number(invoiceForm.appointment_id),
        billing_status_name: invoiceForm.billing_status_name || 'unpaid',
        currency_code: invoiceForm.currency_code || 'USD',
        due_at: invoiceForm.due_at || null,
        notes: invoiceForm.notes || null,
        line_items: validItems.map((li) => ({
          item_code: li.item_code || null,
          description: li.description,
          quantity: Number(li.quantity),
          unit_price: Number(li.unit_price),
          tax_amount: Number(li.tax_amount || 0),
        })),
      };
      const res = await createInvoice(payload);
      setInvoiceSuccess(`Invoice created${res?.invoice_id ? ` (id: ${res.invoice_id})` : ''}`);
    } catch (err) {
      setInvoiceError(err?.response?.data?.message || 'Failed to create invoice');
    } finally {
      setInvoiceLoading(false);
    }
  };

  return (
    <div className="grid2">
      <section className="card cardPad">
        <h2 className="sectionTitle">Assigned Appointments</h2>
        {appointmentsError ? <ErrorBox message={appointmentsError} /> : null}
        {loadingAppointments ? <Loader text="Loading appointments..." /> : null}
        {statusError ? <ErrorBox message={statusError} /> : null}

        <table className="table" aria-label="assigned appointments">
          <thead>
            <tr>
              <th>ID</th>
              <th>Patient</th>
              <th>Start</th>
              <th>Status</th>
              <th>Update</th>
            </tr>
          </thead>
          <tbody>
            {appointments.map((a) => (
              <tr key={a.appointment_id}>
                <td>{a.appointment_id}</td>
                <td>{a.patient_user_id}</td>
                <td>{a.scheduled_start}</td>
                <td>{a.status_name}</td>
                <td>
                  <div className="row" style={{ gap: 8 }}>
                    <select
                      className="select"
                      value={statusUpdate[a.appointment_id] || a.status_name || 'pending'}
                      onChange={(e) => setStatusUpdate((s) => ({ ...s, [a.appointment_id]: e.target.value }))}
                    >
                      {APPOINTMENT_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <button
                      className="btn btnSecondary"
                      type="button"
                      onClick={() => handleUpdateStatus(a.appointment_id)}
                      disabled={statusLoadingFor === a.appointment_id}
                    >
                      {statusLoadingFor === a.appointment_id ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!loadingAppointments && appointments.length === 0 ? (
              <tr>
                <td colSpan="5" style={{ color: 'var(--muted)' }}>
                  No appointments found
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </section>

      <section className="card cardPad">
        <h2 className="sectionTitle">Prescriptions</h2>
        {prescriptionError ? <ErrorBox message={prescriptionError} /> : null}
        {prescriptionSuccess ? <div className="hint">{prescriptionSuccess}</div> : null}
        <form onSubmit={handleCreatePrescriptionVersion} className="form">
          <label className="label">
            Appointment ID
            <input
              className="input"
              value={prescriptionForm.appointment_id}
              onChange={(e) => setPrescriptionForm((s) => ({ ...s, appointment_id: e.target.value }))}
            />
          </label>
          <label className="label">
            Medication name
            <input
              className="input"
              value={prescriptionForm.medication_name}
              onChange={(e) => setPrescriptionForm((s) => ({ ...s, medication_name: e.target.value }))}
            />
          </label>

          <div className="grid2">
            <label className="label">
              Prescription status name
              <input
                className="input"
                value={prescriptionForm.prescription_status_name}
                onChange={(e) => setPrescriptionForm((s) => ({ ...s, prescription_status_name: e.target.value }))}
              />
            </label>
            <label className="label">
              Duration (days, optional)
              <input
                className="input"
                value={prescriptionForm.duration_days}
                onChange={(e) => setPrescriptionForm((s) => ({ ...s, duration_days: e.target.value }))}
                type="number"
              />
            </label>
          </div>

          <label className="label">
            Dosage
            <input className="input" value={prescriptionForm.dosage} onChange={(e) => setPrescriptionForm((s) => ({ ...s, dosage: e.target.value }))} />
          </label>
          <label className="label">
            Frequency
            <input
              className="input"
              value={prescriptionForm.frequency}
              onChange={(e) => setPrescriptionForm((s) => ({ ...s, frequency: e.target.value }))}
            />
          </label>
          <label className="label">
            Instructions (optional)
            <input
              className="input"
              value={prescriptionForm.instructions}
              onChange={(e) => setPrescriptionForm((s) => ({ ...s, instructions: e.target.value }))}
            />
          </label>

          <button className="btn btnPrimary" type="submit" disabled={prescriptionLoading}>
            {prescriptionLoading ? 'Saving...' : 'Add version'}
          </button>
        </form>

        <div className="divider" />

        <h2 className="sectionTitle">Patient Medical Records</h2>
        <div className="hint" style={{ marginBottom: 10 }}>
          Choose a patient from your appointments.
        </div>
        <div className="row" style={{ marginBottom: 10 }}>
          <select className="select" style={{ flex: 1 }} value={selectedPatientId} onChange={(e) => setSelectedPatientId(e.target.value)}>
            <option value="">Select patient...</option>
            {patientCandidates.map((id) => (
              <option key={id} value={id}>
                Patient {id}
              </option>
            ))}
          </select>
          <button className="btn btnSecondary" type="button" onClick={handleLoadRecords} disabled={!selectedPatientId || recordsLoading}>
            {recordsLoading ? 'Loading...' : 'Load'}
          </button>
        </div>
        {recordsError ? <ErrorBox message={recordsError} /> : null}
        {recordsLoading ? <Loader text="Loading records..." /> : null}

        {records.length ? (
          <table className="table" aria-label="medical records">
            <thead>
              <tr>
                <th>Record ID</th>
                <th>Type</th>
                <th>Title</th>
                <th>Recorded</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.medical_record_id}>
                  <td>{r.medical_record_id}</td>
                  <td>{r.record_type_name}</td>
                  <td>{r.record_title || '-'}</td>
                  <td>{r.recorded_at}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : !recordsLoading && !recordsError ? (
          <div className="hint" style={{ marginTop: 10 }}>
            No records loaded
          </div>
        ) : null}

        <div className="divider" />

        <h2 className="sectionTitle">Create Medical Record</h2>
        {recordCreateError ? <ErrorBox message={recordCreateError} /> : null}
        {recordCreateSuccess ? <div className="hint">{recordCreateSuccess}</div> : null}
        <form onSubmit={handleCreateRecord} className="form">
          <div className="grid2">
            <label className="label">
              Appointment ID (optional)
              <input
                className="input"
                value={recordCreate.appointment_id}
                onChange={(e) => setRecordCreate((s) => ({ ...s, appointment_id: e.target.value }))}
                type="number"
              />
            </label>
            <label className="label">
              Record type name
              <input
                className="input"
                value={recordCreate.record_type_name}
                onChange={(e) => setRecordCreate((s) => ({ ...s, record_type_name: e.target.value }))}
              />
            </label>
          </div>
          <label className="label">
            Record title (optional)
            <input className="input" value={recordCreate.record_title} onChange={(e) => setRecordCreate((s) => ({ ...s, record_title: e.target.value }))} />
          </label>
          <label className="label">
            Record content
            <textarea
              className="input"
              value={recordCreate.record_content}
              onChange={(e) => setRecordCreate((s) => ({ ...s, record_content: e.target.value }))}
              rows={4}
            />
          </label>
          <button className="btn btnPrimary" type="submit" disabled={recordCreateLoading || !selectedPatientId}>
            {recordCreateLoading ? 'Creating...' : 'Create record'}
          </button>
        </form>

        <div className="divider" />

        <h2 className="sectionTitle">Create Invoice</h2>
        {invoiceError ? <ErrorBox message={invoiceError} /> : null}
        {invoiceSuccess ? <div className="hint">{invoiceSuccess}</div> : null}
        <form onSubmit={handleCreateInvoice} className="form">
          <label className="label">
            Appointment ID
            <select className="select" value={invoiceForm.appointment_id} onChange={(e) => setInvoiceForm((s) => ({ ...s, appointment_id: e.target.value }))}>
              <option value="">Select appointment...</option>
              {doctorAppointmentIds.map((id) => (
                <option key={id} value={id}>
                  Appointment {id}
                </option>
              ))}
            </select>
          </label>
          <div className="grid2">
            <label className="label">
              Billing status name
              <input
                className="input"
                value={invoiceForm.billing_status_name}
                onChange={(e) => setInvoiceForm((s) => ({ ...s, billing_status_name: e.target.value }))}
              />
            </label>
            <label className="label">
              Currency
              <input
                className="input"
                value={invoiceForm.currency_code}
                onChange={(e) => setInvoiceForm((s) => ({ ...s, currency_code: e.target.value }))}
              />
            </label>
          </div>
          <label className="label">
            Due at (optional)
            <input className="input" value={invoiceForm.due_at} onChange={(e) => setInvoiceForm((s) => ({ ...s, due_at: e.target.value }))} placeholder="YYYY-MM-DD HH:MM:SS" />
          </label>
          <label className="label">
            Notes (optional)
            <input className="input" value={invoiceForm.notes} onChange={(e) => setInvoiceForm((s) => ({ ...s, notes: e.target.value }))} />
          </label>

          <div className="divider" />

          <div className="sectionTitle">Line items</div>
          {invoiceForm.line_items.map((li, idx) => (
            <div key={idx} className="card cardPad" style={{ background: 'rgba(0,0,0,0.06)', marginBottom: 10 }}>
              <div className="grid2">
                <label className="label">
                  Item code (optional)
                  <input
                    className="input"
                    value={li.item_code}
                    onChange={(e) =>
                      setInvoiceForm((s) => {
                        const next = [...s.line_items];
                        next[idx] = { ...next[idx], item_code: e.target.value };
                        return { ...s, line_items: next };
                      })
                    }
                  />
                </label>
                <label className="label">
                  Description
                  <input
                    className="input"
                    value={li.description}
                    onChange={(e) =>
                      setInvoiceForm((s) => {
                        const next = [...s.line_items];
                        next[idx] = { ...next[idx], description: e.target.value };
                        return { ...s, line_items: next };
                      })
                    }
                  />
                </label>
              </div>
              <div className="grid3" style={{ marginTop: 10 }}>
                <label className="label">
                  Qty
                  <input
                    className="input"
                    type="number"
                    value={li.quantity}
                    onChange={(e) =>
                      setInvoiceForm((s) => {
                        const next = [...s.line_items];
                        next[idx] = { ...next[idx], quantity: e.target.value };
                        return { ...s, line_items: next };
                      })
                    }
                  />
                </label>
                <label className="label">
                  Unit price
                  <input
                    className="input"
                    type="number"
                    value={li.unit_price}
                    onChange={(e) =>
                      setInvoiceForm((s) => {
                        const next = [...s.line_items];
                        next[idx] = { ...next[idx], unit_price: e.target.value };
                        return { ...s, line_items: next };
                      })
                    }
                  />
                </label>
                <label className="label">
                  Tax amount
                  <input
                    className="input"
                    type="number"
                    value={li.tax_amount}
                    onChange={(e) =>
                      setInvoiceForm((s) => {
                        const next = [...s.line_items];
                        next[idx] = { ...next[idx], tax_amount: e.target.value };
                        return { ...s, line_items: next };
                      })
                    }
                  />
                </label>
              </div>
              {invoiceForm.line_items.length > 1 ? (
                <div className="row" style={{ marginTop: 10, justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="btn btnDanger"
                    onClick={() =>
                      setInvoiceForm((s) => {
                        const next = s.line_items.filter((_, i) => i !== idx);
                        return { ...s, line_items: next };
                      })
                    }
                  >
                    Remove
                  </button>
                </div>
              ) : null}
            </div>
          ))}

          <div className="row" style={{ justifyContent: 'space-between' }}>
            <button
              type="button"
              className="btn btnSecondary"
              onClick={() =>
                setInvoiceForm((s) => ({
                  ...s,
                  line_items: [
                    ...(s.line_items || []),
                    { item_code: '', description: '', quantity: 1, unit_price: 0, tax_amount: 0 },
                  ],
                }))
              }
            >
              Add line item
            </button>
            <button className="btn btnPrimary" type="submit" disabled={invoiceLoading}>
              {invoiceLoading ? 'Creating...' : 'Create invoice'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

