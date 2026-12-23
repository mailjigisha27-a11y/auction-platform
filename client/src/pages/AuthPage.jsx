import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { errMsg } from '../api';

export default function AuthPage({ mode }) {
  const { login, register } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const isLogin = mode === 'login';

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      if (isLogin) await login(f.email, f.password);
      else await register(f.name, f.email, f.password);
      nav('/');
    } catch (e) { setErr(errMsg(e)); }
  };

  return (
    <form className="panel narrow" onSubmit={submit}>
      <h2>{isLogin ? 'Login' : 'Create account'}</h2>
      {err && <p className="error">{err}</p>}
      {!isLogin && <input placeholder="Full name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required />}
      <input type="email" placeholder="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required />
      <input type="password" placeholder="Password (6+ chars)" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required />
      <button className="btn">{isLogin ? 'Login' : 'Register'}</button>
      <p className="muted">
        {isLogin ? <>New here? <Link to="/register">Register</Link></> : <>Have an account? <Link to="/login">Login</Link></>}
      </p>
    </form>
  );
}
