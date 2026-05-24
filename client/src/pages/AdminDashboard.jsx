import React, { useContext, useEffect, useState } from 'react';
import { getAppointments, updateAppointmentStatus } from '../api/appointmentsApi.js';
import { getInvoicesByPatient, updateBillingStatus } from '../api/billingApi.js';
import Loader from '../components/ui/Loader.jsx';
import ErrorBox from '../components/ui/ErrorBox.jsx';
import { AuthContext } from '../auth/AuthProvider.jsx';

const APPOINTMENT_STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'];

export default function AdminDashboard() {
  const { user } = useContext(AuthContext);
  if (user?.role_name !== 'Admin') {
    return (
      <div className="appMain">
        <div className="card cardPad">
          <div className="sectionTitle">Not authorized</div>
          <div className="hint">This page is for Admin role.</div>
        </div>
      </div>
    );
  }
  const [appointments, setAppointments] = useState([]);
  const [loadingAppointments, setLoadingAppointments] = useState(true);
  const [appointmentsError, setAppointmentsError] = useState('');

  const [statusUpdate, setStatusUpdate] = useState({});
  const [statusLoadingFor, setStatusLoadingFor] = useState(null);
  const [statusError, setStatusError] = useState('');

  const [patientUserId, setPatientUserId] = useState('');
  const [invoices, setInvoices] = useState([]);
  const [invoicesLoading, setInvoicesLoading] = useState(false);
  const [invoicesError, setInvoicesError] = useState('');

  const [invoiceStatusEdits, setInvoiceStatusEdits] = useState({});
  const [invoiceStatusLoadingFor, setInvoiceStatusLoadingFor] = useState(null);
  const [invoiceStatusError, setInvoiceStatusError] = useState('');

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

  const handleLoadInvoices = async () => {
    setInvoicesError('');
    setInvoices([]);
    setInvoicesLoading(true);
    try {
      const res = await getInvoicesByPatient(Number(patientUserId));
      setInvoices(res.data || res || []);
    } catch (err) {
      setInvoicesError(err?.response?.data?.message || 'Failed to load invoices');
    } finally {
      setInvoicesLoading(false);
    }
  };

  const handleUpdateInvoiceStatus = async (invoice_id) => {
    setInvoiceStatusError('');
    setInvoiceStatusLoadingFor(invoice_id);
    try {
      const billing_status_name = invoiceStatusEdits[invoice_id] || 'paid';
      await updateBillingStatus(invoice_id, { billing_status_name });
      if (patientUserId) {
        const res = await getInvoicesByPatient(Number(patientUserId));
        setInvoices(res.data || res || []);
      }
    } catch (err) {
      setInvoiceStatusError(err?.response?.data?.message || 'Failed to update invoice status');
    } finally {
      setInvoiceStatusLoadingFor(null);
    }
  };

  return (
    <div className="grid2">
      <section className="card cardPad">
        <h2 className="sectionTitle">All Appointments</h2>
        {appointmentsError ? <ErrorBox message={appointmentsError} /> : null}
        {loadingAppointments ? <Loader text="Loading appointments..." /> : null}
        {statusError ? <ErrorBox message={statusError} /> : null}

        <table className="table" aria-label="all appointments">
          <thead>
            <tr>
              <th>ID</th>
              <th>Patient</th>
              <th>Doctor</th>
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
                <td>{a.doctor_id}</td>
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
                <td colSpan="6" style={{ color: 'var(--muted)' }}>
                  No appointments found
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </section>

      <section className="card cardPad">
        <h2 className="sectionTitle">System Billing Overview</h2>
        <div className="hint" style={{ marginBottom: 10 }}>
          Backend supports invoice lookup by patient. Enter a patient user id to view invoices.
        </div>
        <div className="row" style={{ marginBottom: 12 }}>
          <input className="input" style={{ flex: 1 }} value={patientUserId} onChange={(e) => setPatientUserId(e.target.value)} placeholder="patientUserId" />
          <button className="btn btnPrimary" type="button" onClick={handleLoadInvoices} disabled={!patientUserId || invoicesLoading}>
            {invoicesLoading ? 'Loading...' : 'Load'}
          </button>
        </div>
        {invoicesError ? <ErrorBox message={invoicesError} /> : null}

        {invoiceStatusError ? <ErrorBox message={invoiceStatusError} /> : null}

        {invoices.length ? (
          <div>
            {invoices.map((inv) => (
              <div key={inv.invoice_id} className="card cardPad" style={{ background: 'rgba(0,0,0,0.08)', marginBottom: 12 }}>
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
                <div className="row" style={{ marginBottom: 12, justifyContent: 'space-between' }}>
                  <div style={{ flex: 1 }}>
                    <div className="hint" style={{ marginBottom: 6 }}>
                      Update billing status (use exact backend `billing_status_name`)
                    </div>
                    <input
                      className="input"
                      style={{ width: '100%' }}
                      value={invoiceStatusEdits[inv.invoice_id] || inv.billing_status_name || ''}
                      onChange={(e) => setInvoiceStatusEdits((s) => ({ ...s, [inv.invoice_id]: e.target.value }))}
                    />
                  </div>
                  <button
                    className="btn btnSecondary"
                    type="button"
                    onClick={() => handleUpdateInvoiceStatus(inv.invoice_id)}
                    disabled={invoiceStatusLoadingFor === inv.invoice_id}
                    style={{ height: 44, alignSelf: 'flex-end' }}
                  >
                    {invoiceStatusLoadingFor === inv.invoice_id ? 'Saving...' : 'Save'}
                  </button>
                </div>
                <table className="table" aria-label="invoice line items">
                  <thead>
                    <tr>
                      <th>Description</th>
                      <th>Qty</th>
                      <th>Unit</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(inv.line_items || []).map((li) => (
                      <tr key={li.line_item_id}>
                        <td>{li.description}</td>
                        <td>{li.quantity}</td>
                        <td>{li.unit_price}</td>
                        <td>{li.line_total_amount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        ) : invoicesLoading ? (
          <Loader />
        ) : (
          <div className="hint">No invoices loaded</div>
        )}

        <div className="divider" />

        <h2 className="sectionTitle">Users</h2>
        <div className="hint">No admin users listing endpoint is exposed in the current backend.</div>
      </section>
    </div>
  );
}

