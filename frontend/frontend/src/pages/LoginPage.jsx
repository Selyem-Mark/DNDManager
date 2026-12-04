import { useState } from 'react';
import { login } from '../api.js';
import './LoginPage.css';

export default function LoginPage({
                                      onSikeresBelepes,
                                      onNavigalas,
                                      onGoToRegister,
                                      onRegisterClick,
                                  }) {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [hiba, setHiba] = useState('');
    const [tolt, setTolt] = useState(false);

    function ugrasRegisztraciora() {
        if (typeof onGoToRegister === 'function') {
            onGoToRegister();
            return;
        }
        if (typeof onRegisterClick === 'function') {
            onRegisterClick();
            return;
        }
        onNavigalas?.('register');
    }

    async function kuldes(esemeny) {
        esemeny.preventDefault();
        setHiba('');
        setTolt(true);
        try {
            const token = await login(username, password);
            onSikeresBelepes(token);
        } catch (e) {
            setHiba(e.message);
        } finally {
            setTolt(false);
        }
    }

    return (
        <div className="dnd-login-oldal">
            <form className="kartya dnd-login-kartya" onSubmit={kuldes}>
                <h1>Bejelentkezés</h1>
                <p className="dnd-login-alcim">
                    Lépj be a <strong>DNDManager</strong> fiókodba.
                </p>

                {hiba && <p className="hiba">{hiba}</p>}

                <div className="dnd-login-mezok">
                    <label className="dnd-login-mezo">
                        <span>Felhasználónév</span>
                        <input
                            type="text"
                            autoComplete="username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            disabled={tolt}
                            required
                        />
                    </label>

                    <label className="dnd-login-mezo">
                        <span>Jelszó</span>
                        <input
                            type="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            disabled={tolt}
                            required
                        />
                    </label>
                </div>

                <div className="dnd-login-gombok">
                    <button
                        type="submit"
                        className="dnd-login-belepes-gomb"
                        disabled={tolt}
                    >
                        {tolt ? 'Belépés...' : 'Belépés'}
                    </button>

                    <button
                        type="button"
                        className="dnd-login-reg-gomb"
                        onClick={ugrasRegisztraciora}
                        disabled={tolt}
                    >
                        Regisztráció
                    </button>
                </div>
            </form>
        </div>
    );
}