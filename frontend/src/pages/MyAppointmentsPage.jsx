import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import AppointmentCard from '../components/AppointmentCard.jsx';
import { STATUSES, VISIT_TYPES } from '../constants.js';

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [status, setStatus] = useState('All');
  const [type, setType] = useState('All');

  useEffect(() => {
    (async () => {
      try {
        const data = await api('/appointments/my', { token });
        setAppointments(data.appointments);
      } catch (err) {
        if (err.status === 401) {
          logout();
          navigate('/');
          return;
        }
        setError('Unable to load your appointments. Please try again.');
      } finally {
        setLoading(false);
      }
    })();
  }, [token, logout, navigate]);

  // PATCH cancel, then update just that item from the response (no re-fetch)
  const handleCancel = async (appointmentNo) => {
    const target = appointments.find((a) => a.appointmentNo === appointmentNo);
    if (!target) return;
    setActionError('');
    try {
      const data = await api(`/appointments/${target._id}/cancel`, { method: 'PATCH', token });
      setAppointments((prev) => prev.map((a) => (a._id === target._id ? data.appointment : a)));
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setActionError(err.message);
    }
  };

  // Client-side filters on the already-fetched array
  const visible = appointments.filter(
    (a) => (status === 'All' || a.status === status) && (type === 'All' || a.visitType === type)
  );

  return (
    <main className="page">
      <h1>My appointments</h1>

      <div className="filters">
        <label>Status
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option>All</option>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label>Visit type
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option>All</option>
            {VISIT_TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
      </div>

      {loading && <p className="state">Loading your appointments…</p>}
      {error && <p className="msg error">{error}</p>}
      {actionError && <p className="msg error">{actionError}</p>}
      {!loading && !error && visible.length === 0 && <p className="state">No appointments to show.</p>}

      <div className="card-list">
        {visible.map((a) => (
          <AppointmentCard
            key={a._id}
            appointmentNo={a.appointmentNo}
            doctorName={a.doctorId?.name || 'Unknown doctor'}
            date={a.date}
            timeSlot={a.timeSlot}
            visitType={a.visitType}
            status={a.status}
            fee={a.fee}
            onCancel={handleCancel}
          />
        ))}
      </div>
    </main>
  );
}
