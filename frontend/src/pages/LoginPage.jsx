import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  if (token) return <Navigate to={role === 'doctor' ? '/doctor' : '/book'} replace />;

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      if (mode === 'register') {
        await api('/auth/register', { method: 'POST', body: form });
        setInfo('Registration successful. Please log in.');
        setMode('login');
      } else {
        const data = await api('/auth/login', { method: 'POST', body: { email: form.email, password: form.password } });
        login(data);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="page narrow">
      <h1>{mode === 'login' ? 'Log in to MediSlot' : 'Create a patient account'}</h1>
      <form className="form" onSubmit={onSubmit}>
        {mode === 'register' && (
          <>
            <label>Name<input name="name" value={form.name} onChange={onChange} required /></label>
            <label>Phone (10 digits)<input name="phone" value={form.phone} onChange={onChange} required /></label>
          </>
        )}
        <label>Email<input type="email" name="email" value={form.email} onChange={onChange} required /></label>
        <label>Password<input type="password" name="password" value={form.password} onChange={onChange} required minLength={6} /></label>
        {error && <p className="msg error">{error}</p>}
        {info && <p className="msg ok">{info}</p>}
        <button className="btn" disabled={loading}>
          {loading ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Register'}
        </button>
      </form>
      <p className="switch">
        {mode === 'login' ? 'New patient? ' : 'Already registered? '}
        <button className="link-btn" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
          {mode === 'login' ? 'Create an account' : 'Log in'}
        </button>
      </p>
    </main>
  );
}
