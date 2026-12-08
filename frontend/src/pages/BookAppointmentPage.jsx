import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { TIME_SLOTS, VISIT_TYPES } from '../constants.js';

const todayStr = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD

export default function BookAppointmentPage() {
  const { token } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorsError, setDoctorsError] = useState('');
  const [form, setForm] = useState({ doctor: '', date: '', timeSlot: '', visitType: 'in-person' });
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null); // { ok, text }

  useEffect(() => {
    (async () => {
      try {
        const data = await api('/doctors');
        setDoctors(data.doctors);
      } catch {
        setDoctorsError('Unable to load doctors. Please try again.');
      } finally {
        setLoadingDoctors(false);
      }
    })();
  }, []);

  // Derived during render (NOT stored in state)
  const selectedDoctor = doctors.find((d) => d._id === form.doctor);
  const payableFee = selectedDoctor
    ? form.visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : null;

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setResult(null);
    setSubmitting(true);
    try {
      const data = await api('/appointments', {
        method: 'POST',
        token,
        body: { doctorId: form.doctor, date: form.date, timeSlot: form.timeSlot, visitType: form.visitType },
      });
      setResult({ ok: true, text: `Appointment booked! Your appointment number is ${data.appointment.appointmentNo}` });
    } catch (err) {
      setResult({ ok: false, text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingDoctors) return <main className="page"><p className="state">Loading doctors…</p></main>;
  if (doctorsError) return <main className="page"><p className="msg error">{doctorsError}</p></main>;

  return (
    <main className="page narrow">
      <h1>Book an appointment</h1>
      <form className="form" onSubmit={onSubmit}>
        <label>Doctor
          <select name="doctor" value={form.doctor} onChange={onChange} required>
            <option value="">Select a doctor</option>
            {doctors.map((d) => (
              <option key={d._id} value={d._id} disabled={!d.isAvailable}>
                {d.name} - {d.specialization} (₹{d.consultationFee}){!d.isAvailable ? ' - unavailable' : ''}
              </option>
            ))}
          </select>
        </label>
        <label>Date
          <input type="date" name="date" min={todayStr()} value={form.date} onChange={onChange} required />
        </label>
        <label>Time slot
          <select name="timeSlot" value={form.timeSlot} onChange={onChange} required>
            <option value="">Select a slot</option>
            {TIME_SLOTS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <label>Visit type
          <select name="visitType" value={form.visitType} onChange={onChange}>
            {VISIT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <p className="fee">Payable fee: ₹{payableFee ?? '___'}</p>
        {result && <p className={`msg ${result.ok ? 'ok' : 'error'}`}>{result.text}</p>}
        <button className="btn" disabled={submitting}>{submitting ? 'Booking…' : 'Book appointment'}</button>
      </form>
    </main>
  );
}
