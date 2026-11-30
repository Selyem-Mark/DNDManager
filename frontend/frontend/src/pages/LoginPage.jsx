import { useState } from 'react';
import { login } from '../api.js';

export default function LoginPage({ onSikeresBelepes }) {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [hiba, setHiba] = useState('');
    const [tolt, setTolt] = useState(false);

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
        <form className="kartya" onSubmit={kuldes}>
            <h1>Bejelentkezés</h1>

            <label>
                Felhasználónév
                <input
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                />
            </label>

            <label>
                Jelszó
                <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                />
            </label>

            <button type="submit" disabled={tolt}>
                {tolt ? 'Belépés...' : 'Belépés'}
            </button>

            {hiba && <p className="hiba">{hiba}</p>}
        </form>
    );
}