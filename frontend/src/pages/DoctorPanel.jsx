import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' }).format(date);
}

export default function DoctorPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [updatingId, setUpdatingId] = useState('');

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api('/appointments/doctor', { token });
      setAppointments(data.appointments);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.message || 'Unable to load appointments. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  const updateStatus = async (appointment) => {
    const status = NEXT_STATUS[appointment.status];
    if (!status) return;

    setUpdatingId(appointment._id);
    setActionError('');
    try {
      const data = await api(`/appointments/${appointment._id}/status`, {
        method: 'PATCH',
        body: { status },
        token,
      });
      setAppointments((current) =>
        current.map((item) => item._id === appointment._id ? data.appointment : item)
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setActionError(err.message || 'Unable to update appointment status.');
    } finally {
      setUpdatingId('');
    }
  };

  return (
    <main className="page">
      <div className="card-head">
        <h1>Doctor panel</h1>
        <button className="btn btn-ghost" onClick={loadAppointments} disabled={loading}>
          Refresh
        </button>
      </div>

      {loading && <p className="state">Loading appointments…</p>}
      {error && <p className="msg error">{error}</p>}
      {actionError && <p className="msg error">{actionError}</p>}
      {!loading && !error && appointments.length === 0 && (
        <p className="state">No appointments to show.</p>
      )}

      <div className="card-list">
        {appointments.map((appointment) => {
          const nextStatus = NEXT_STATUS[appointment.status];
          return (
            <article className="card" key={appointment._id}>
              <header className="card-head">
                <span className="card-no">{appointment.appointmentNo}</span>
                <span className="pill" style={{ background: appointment.status === 'completed' ? '#16a34a' : appointment.status === 'cancelled' ? '#6b7280' : '#2563eb' }}>
                  {appointment.status}
                </span>
              </header>
              <h2 className="card-doctor">{appointment.patientId?.name || 'Unknown patient'}</h2>
              <dl className="card-grid">
                <div><dt>Email</dt><dd>{appointment.patientId?.email || '—'}</dd></div>
                <div><dt>Doctor</dt><dd>{appointment.doctorId?.name || 'Unknown doctor'}</dd></div>
                <div><dt>Date</dt><dd>{formatDate(appointment.date)}</dd></div>
                <div><dt>Time</dt><dd>{appointment.timeSlot}</dd></div>
                <div><dt>Visit type</dt><dd>{appointment.visitType}</dd></div>
                <div><dt>Fee</dt><dd>₹{appointment.fee}</dd></div>
              </dl>
              {nextStatus && (
                <button
                  className="btn"
                  onClick={() => updateStatus(appointment)}
                  disabled={updatingId === appointment._id}
                >
                  {updatingId === appointment._id ? 'Updating…' : `Move to ${nextStatus}`}
                </button>
              )}
            </article>
          );
        })}
      </div>
    </main>
  );
}
