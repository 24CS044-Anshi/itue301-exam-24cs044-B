import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function NavBar() {
  const { token, role, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="nav">
      <Link to="/" className="brand">MediSlot</Link>
      <div className="nav-links">
        {!token && <Link to="/">Login</Link>}
        {token && role === 'patient' && (
          <>
            <Link to="/book">Book appointment</Link>
            <Link to="/my-appointments">My appointments</Link>
          </>
        )}
        {token && role === 'doctor' && <Link to="/doctor">Doctor panel</Link>}
        {token && (
          <>
            <span className="nav-user">{user?.name}</span>
            <button className="btn btn-ghost" onClick={handleLogout}>Logout</button>
          </>
        )}
      </div>
    </nav>
  );
}
