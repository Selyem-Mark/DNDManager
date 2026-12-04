import { useState } from 'react'
import './RegisterPage.css'

export default function RegisterPage({
                                         onNavigalas,
                                         onGoToLogin,
                                         onRegisterSuccess,
                                         onLogin,
                                     }) {
    const [username, setUsername] = useState('')
    const [email, setEmail] = useState('')
    const [nem, setNem] = useState('other')
    const [password, setPassword] = useState('')
    const [passwordConfirm, setPasswordConfirm] = useState('')

    const [mentesFolyamatban, setMentesFolyamatban] = useState(false)
    const [hiba, setHiba] = useState('')
    const [siker, setSiker] = useState('')

    function ugrasBejelentkezesre() {
        if (typeof onGoToLogin === 'function') {
            onGoToLogin()
            return
        }
        onNavigalas?.('login')
    }

    async function handleSubmit(e) {
        e.preventDefault()
        setHiba('')
        setSiker('')

        const trimmedUser = username.trim()
        const trimmedEmail = email.trim()

        if (!trimmedUser) {
            setHiba('A felhasználónév megadása kötelező.')
            return
        }
        if (password.length < 4) {
            setHiba('A jelszónak legalább 4 karakter hosszúnak kell lennie.')
            return
        }
        if (password !== passwordConfirm) {
            setHiba('A két jelszó nem egyezik.')
            return
        }

        const payload = {
            username: trimmedUser,
            password,
            email: trimmedEmail,
            nem,
        }

        setMentesFolyamatban(true)
        try {
            const res = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            })

            const rawText = await res.text().catch(() => '')
            let data = null
            try {
                data = rawText ? JSON.parse(rawText) : null
            } catch {
                data = null
            }

            if (!res.ok) {
                const uzenet =
                    data?.message ||
                    data?.error ||
                    rawText ||
                    res.statusText ||
                    'Ismeretlen hiba'
                throw new Error(`Sikertelen regisztráció`)
            }

            const kapottToken =
                data?.token ?? data?.accessToken ?? data?.jwt ?? null

            setSiker('Sikeres regisztráció! Átirányítás...')
            setPassword('')
            setPasswordConfirm('')

            if (kapottToken) {
                if (typeof onRegisterSuccess === 'function') {
                    onRegisterSuccess(kapottToken, data)
                    return
                }
                if (typeof onLogin === 'function') {
                    onLogin(kapottToken, data)
                    return
                }
            }

            setTimeout(() => {
                ugrasBejelentkezesre()
            }, 700)
        } catch (err) {
            setHiba(err?.message || 'Nem sikerült végrehajtani a regisztrációt.')
        } finally {
            setMentesFolyamatban(false)
        }
    }

    return (
        <div className="dnd-reg-oldal">
            <div className="dnd-reg-kartya">
                <h1>Regisztráció</h1>
                <p className="dnd-reg-alcim">
                    Hozd létre a fiókodat a <strong>DNDManager</strong> használatához.
                </p>

                {hiba && <p className="dnd-reg-hiba">{hiba}</p>}
                {siker && <p className="dnd-reg-siker">{siker}</p>}

                <form className="dnd-reg-urlap" onSubmit={handleSubmit}>
                    <div className="dnd-reg-mezo">
                        <label htmlFor="regUsername">Felhasználónév *</label>
                        <input
                            id="regUsername"
                            type="text"
                            autoComplete="username"
                            placeholder="pl. kalandozo_dm"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            disabled={mentesFolyamatban}
                            required
                        />
                    </div>

                    <div className="dnd-reg-mezo">
                        <label htmlFor="regEmail">E-mail (opcionális)</label>
                        <input
                            id="regEmail"
                            type="email"
                            autoComplete="email"
                            placeholder="pelda@domain.hu"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            disabled={mentesFolyamatban}
                        />
                    </div>

                    <div className="dnd-reg-mezo">
                        <label htmlFor="regNem">Nem</label>
                        <select
                            id="regNem"
                            value={nem}
                            onChange={(e) => setNem(e.target.value)}
                            disabled={mentesFolyamatban}
                        >
                            <option value="other">Egyéb (other)</option>
                            <option value="male">Férfi (male)</option>
                            <option value="female">Nő (female)</option>
                        </select>
                    </div>

                    <div className="dnd-reg-mezo">
                        <label htmlFor="regPassword">Jelszó *</label>
                        <input
                            id="regPassword"
                            type="password"
                            autoComplete="new-password"
                            placeholder="Legalább 4 karakter"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            disabled={mentesFolyamatban}
                            required
                        />
                    </div>

                    <div className="dnd-reg-mezo">
                        <label htmlFor="regPasswordConfirm">Jelszó megerősítése *</label>
                        <input
                            id="regPasswordConfirm"
                            type="password"
                            autoComplete="new-password"
                            placeholder="Írd be újra a jelszót"
                            value={passwordConfirm}
                            onChange={(e) => setPasswordConfirm(e.target.value)}
                            disabled={mentesFolyamatban}
                            required
                        />
                    </div>

                    <div className="dnd-reg-gombok">
                        <button type="submit" disabled={mentesFolyamatban}>
                            {mentesFolyamatban ? 'Regisztráció...' : 'Regisztráció'}
                        </button>
                        <button
                            type="button"
                            onClick={ugrasBejelentkezesre}
                            disabled={mentesFolyamatban}
                        >
                            Van már fiókom (Belépés)
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}