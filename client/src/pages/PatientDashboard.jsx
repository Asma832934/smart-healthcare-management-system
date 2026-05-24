import React, { useContext, useEffect, useMemo, useState } from 'react';
import { AuthContext } from '../auth/AuthProvider.jsx';
import { createAppointment, getAppointments } from '../api/appointmentsApi.js';
import { getInvoicesByPatient } from '../api/billingApi.js';
import { getLatestPrescription, getPrescriptionHistory } from '../api/prescriptionsApi.js';

import Loader from '../components/ui/Loader.jsx';
import ErrorBox from '../components/ui/ErrorBox.jsx';

export default function PatientDashboard() {
  const { user } = useContext(AuthContext);
  if (user?.role_name !== 'Patient') {
    return (
      <div className="appMain">
        <div className="card cardPad">
          <div className="sectionTitle">Not authorized</div>
          <div className="hint">This page is for Patient role.</div>
        </div>
      </div>
    );
  }
  const [appointments, setAppointments] = useState([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(true);
  const [appointmentsError, setAppointmentsError] = useState('');

  const [invoiceData, setInvoiceData] = useState([]);
  const [invoicesLoading, setInvoicesLoading] = useState(true);
  const [invoicesError, setInvoicesError] = useState('');

  const [book, setBook] = useState({
    doctor_id: '',
    scheduled_start: '',
    scheduled_end: '',
    reason: '',
    notes: '',
  });
  const [bookingError, setBookingError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);

  const [prescriptionId, setPrescriptionId] = useState('');
  const [latestPrescription, setLatestPrescription] = useState(null);
  const [history, setHistory] = useState([]);
  const [prescriptionsLoading, setPrescriptionsLoading] = useState(false);
  const [prescriptionsError, setPrescriptionsError] = useState('');

  const patientUserId = useMemo(() => user?.user_id, [user]);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        setAppointmentsLoading(true);
        setAppointmentsError('');
        const data = await getAppointments();
        if (mounted) setAppointments(data.data || data || []);
      } catch (e) {
        if (mounted) setAppointmentsError(e?.response?.data?.message || 'Failed to load appointments');
      } finally {
        if (mounted) setAppointmentsLoading(false);
      }

      try {
        setInvoicesLoading(true);
        setInvoicesError('');
        const data = await getInvoicesByPatient(patientUserId);
        if (mounted) setInvoiceData(data.data || data || []);
      } catch (e) {
        if (mounted) setInvoicesError(e?.response?.data?.message || 'Failed to load invoices');
      } finally {
        if (mounted) setInvoicesLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [patientUserId]);

  const handleBookAppointment = async (e) => {
    e.preventDefault();
    setBookingError('');
    setBookingSuccess('');
    if (!book.doctor_id || !book.scheduled_start || !book.scheduled_end) {
      setBookingError('doctor_id, scheduled_start and scheduled_end are required');
      return;
    }

    const toMySqlDateTime = (v) => {
      // datetime-local returns: YYYY-MM-DDTHH:mm
      if (!v) return null;
      const t = String(v).replace('T', ' ');
      if (/:\d\d$/.test(t)) return `${t}:00`;
      return t;
    };

    setBookingLoading(true);
    try {
      const res = await createAppointment({
        doctor_id: Number(book.doctor_id),
        scheduled_start: toMySqlDateTime(book.scheduled_start),
        scheduled_end: toMySqlDateTime(book.scheduled_end),
        reason: book.reason || null,
        notes: book.notes || null,
      });
      setBookingSuccess(`Appointment created${res?.appointment_id ? ` (id: ${res.appointment_id})` : ''}`);
      const data = await getAppointments();
      setAppointments(data.data || data || []);
    } catch (err) {
      setBookingError(err?.response?.data?.message || 'Failed to create appointment');
    } finally {
      setBookingLoading(false);
    }
  };

  const handleFetchPrescriptions = async () => {
    const id = Number(prescriptionId);
    if (!id) {
      setPrescriptionsError('Enter a valid prescriptionId');
      return;
    }

    setPrescriptionsError('');
    setPrescriptionsLoading(true);
    setLatestPrescription(null);
    setHistory([]);
    try {
      const latest = await getLatestPrescription(id);
      setLatestPrescription(latest.data || latest || null);
      const h = await getPrescriptionHistory(id);
      setHistory(h.data || h || []);
    } catch (err) {
      setPrescriptionsError(err?.response?.data?.message || 'Failed to load prescriptions');
    } finally {
      setPrescriptionsLoading(false);
    }
  };

  return (
    <div className="grid2">
      <section className="card cardPad">
        <h2 className="sectionTitle">Appointments</h2>
        {appointmentsError ? <ErrorBox message={appointmentsError} /> : null}
        {appointmentsLoading ? <Loader /> : null}
        <table className="table" aria-label="appointments">
          <thead>
            <tr>
              <th>ID</th>
              <th>Doctor</th>
              <th>Start</th>
              <th>End</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {appointments.map((a) => (
              <tr key={a.appointment_id}>
                <td>{a.appointment_id}</td>
                <td>
                  {a.doctor_id}
                  {a.doctor_last_name ? ` (${a.doctor_first_name} ${a.doctor_last_name})` : ''}
                </td>
                <td>{a.scheduled_start}</td>
                <td>{a.scheduled_end}</td>
                <td>{a.status_name}</td>
              </tr>
            ))}
            {!appointmentsLoading && appointments.length === 0 ? (
              <tr>
                <td colSpan="5" style={{ color: 'var(--muted)' }}>
                  No appointments found
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>

        <div className="divider" />

        <h3 className="sectionTitle" style={{ marginTop: 14 }}>
          Book appointment
        </h3>
        {bookingError ? <ErrorBox message={bookingError} /> : null}
        {bookingSuccess ? <div className="hint">{bookingSuccess}</div> : null}
        <form onSubmit={handleBookAppointment} className="form">
          <label className="label">
            Doctor ID
            <input className="input" value={book.doctor_id} onChange={(e) => setBook((s) => ({ ...s, doctor_id: e.target.value }))} />
          </label>
          <div className="grid2">
            <label className="label">
              Start
              <input
                className="input"
                type="datetime-local"
                value={book.scheduled_start}
                onChange={(e) => setBook((s) => ({ ...s, scheduled_start: e.target.value }))}
              />
            </label>
            <label className="label">
              End
              <input
                className="input"
                type="datetime-local"
                value={book.scheduled_end}
                onChange={(e) => setBook((s) => ({ ...s, scheduled_end: e.target.value }))}
              />
            </label>
          </div>
          <label className="label">
            Reason (optional)
            <input className="input" value={book.reason} onChange={(e) => setBook((s) => ({ ...s, reason: e.target.value }))} />
          </label>
          <label className="label">
            Notes (optional)
            <input className="input" value={book.notes} onChange={(e) => setBook((s) => ({ ...s, notes: e.target.value }))} />
          </label>
          <button className="btn btnPrimary" type="submit" disabled={bookingLoading}>
            {bookingLoading ? 'Booking...' : 'Book'}
          </button>
        </form>
      </section>

      <section className="card cardPad">
        <h2 className="sectionTitle">Prescriptions</h2>
        <div className="hint" style={{ marginBottom: 10 }}>
          Enter a prescription ID to view its latest and full history.
        </div>
        <div className="row">
          <input
            className="input"
            style={{ flex: 1 }}
            placeholder="prescriptionId"
            value={prescriptionId}
            onChange={(e) => setPrescriptionId(e.target.value)}
          />
          <button className="btn btnSecondary" type="button" onClick={handleFetchPrescriptions} disabled={prescriptionsLoading}>
            {prescriptionsLoading ? 'Loading...' : 'Fetch'}
          </button>
        </div>
        {prescriptionsError ? <ErrorBox message={prescriptionsError} /> : null}

        {latestPrescription ? (
          <div style={{ marginTop: 12 }}>
            <div className="divider" />
            <div className="sectionTitle" style={{ marginTop: 14 }}>
              Latest
            </div>
            <div className="hint">Version {latestPrescription.version_number}</div>
            <div className="row" style={{ marginTop: 8 }}>
              <div style={{ flex: 1 }}>
                <div style={{ color: 'var(--muted)', fontSize: 12 }}>Medication</div>
                <div style={{ fontWeight: 800 }}>{latestPrescription.medication_name}</div>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ color: 'var(--muted)', fontSize: 12 }}>Status</div>
                <div style={{ fontWeight: 800 }}>{latestPrescription.prescription_status_name}</div>
              </div>
            </div>
            <div className="hint" style={{ marginTop: 10 }}>
              Dosage: {latestPrescription.dosage} | Frequency: {latestPrescription.frequency} | Duration: {latestPrescription.duration_days}
            </div>
            <div className="hint" style={{ marginTop: 6, whiteSpace: 'pre-wrap' }}>
              Instructions: {latestPrescription.instructions || '-'}
            </div>
          </div>
        ) : null}

        {history.length ? (
          <div style={{ marginTop: 18 }}>
            <div className="divider" />
            <div className="sectionTitle" style={{ marginTop: 14 }}>
              History
            </div>
            <table className="table" aria-label="prescription history">
              <thead>
                <tr>
                  <th>Version</th>
                  <th>Status</th>
                  <th>Dosage</th>
                  <th>Frequency</th>
                  <th>Recorded</th>
                </tr>
              </thead>
              <tbody>
                {history.map((pv) => (
                  <tr key={pv.prescription_version_id}>
                    <td>{pv.version_number}</td>
                    <td>{pv.prescription_status_name}</td>
                    <td>{pv.dosage}</td>
                    <td>{pv.frequency}</td>
                    <td>{pv.created_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        <div className="divider" />

        <h2 className="sectionTitle">Billing</h2>
        {invoicesError ? <ErrorBox message={invoicesError} /> : null}
        {invoicesLoading ? <Loader /> : null}

        {invoiceData.length ? (
          <div style={{ marginTop: 12 }}>
            {invoiceData.map((inv) => (
              <div key={inv.invoice_id} className="card cardPad" style={{ marginBottom: 12, background: 'rgba(0,0,0,0.08)' }}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontWeight: 900 }}>Invoice #{inv.invoice_id}</div>
                    <div className="hint">{inv.billing_status_name}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="hint">Issued: {inv.issued_at}</div>
                    <div className="hint">Due: {inv.due_at || '-'}</div>
                  </div>
                </div>
                <div className="divider" />
                <table className="table" aria-label="invoice line items">
                  <thead>
                    <tr>
                      <th>Description</th>
                      <th>Qty</th>
                      <th>Unit</th>
                      <th>Tax</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(inv.line_items || []).map((li) => (
                      <tr key={li.line_item_id}>
                        <td>{li.description}</td>
                        <td>{li.quantity}</td>
                        <td>{li.unit_price}</td>
                        <td>{li.tax_amount}</td>
                        <td>{li.line_total_amount}</td>
                      </tr>
                    ))}
                    {(inv.line_items || []).length === 0 ? (
                      <tr>
                        <td colSpan="5" style={{ color: 'var(--muted)' }}>
                          No line items
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        ) : !invoicesLoading ? (
          <div className="hint" style={{ marginTop: 10 }}>
            No invoices found
          </div>
        ) : null}
      </section>
    </div>
  );
}

