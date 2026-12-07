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
            setHiba('Username is required.')
            return
        }
        if (password.length < 4) {
            setHiba('Password must be at least 4 characters long.')
            return
        }
        if (password !== passwordConfirm) {
            setHiba('Passwords do not match.')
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
                    'Unknown error'
                throw new Error(`Registration failed`)
            }

            const kapottToken =
                data?.token ?? data?.accessToken ?? data?.jwt ?? null

            setSiker('Registration successful! Redirecting...')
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
            setHiba(err?.message || 'Failed to complete registration.')
        } finally {
            setMentesFolyamatban(false)
        }
    }

    return (
        <div className="dnd-reg-oldal">
            <div className="dnd-reg-kartya">
                <h1>Register</h1>
                <p className="dnd-reg-alcim">
                    Create your account to use <strong>DNDManager</strong>.
                </p>

                {hiba && <p className="dnd-reg-hiba">{hiba}</p>}
                {siker && <p className="dnd-reg-siker">{siker}</p>}

                <form className="dnd-reg-urlap" onSubmit={handleSubmit}>
                    <div className="dnd-reg-mezo">
                        <label htmlFor="regUsername">Username *</label>
                        <input
                            id="regUsername"
                            type="text"
                            autoComplete="username"
                            placeholder="e.g. adventurer_dm"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            disabled={mentesFolyamatban}
                            required
                        />
                    </div>

                    <div className="dnd-reg-mezo">
                        <label htmlFor="regEmail">Email (optional)</label>
                        <input
                            id="regEmail"
                            type="email"
                            autoComplete="email"
                            placeholder="name@domain.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            disabled={mentesFolyamatban}
                        />
                    </div>

                    <div className="dnd-reg-mezo">
                        <label htmlFor="regNem">Gender</label>
                        <select
                            id="regNem"
                            value={nem}
                            onChange={(e) => setNem(e.target.value)}
                            disabled={mentesFolyamatban}
                        >
                            <option value="other">Other</option>
                            <option value="male">Male</option>
                            <option value="female">Female</option>
                        </select>
                    </div>

                    <div className="dnd-reg-mezo">
                        <label htmlFor="regPassword">Password *</label>
                        <input
                            id="regPassword"
                            type="password"
                            autoComplete="new-password"
                            placeholder="At least 4 characters"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            disabled={mentesFolyamatban}
                            required
                        />
                    </div>

                    <div className="dnd-reg-mezo">
                        <label htmlFor="regPasswordConfirm">Confirm Password *</label>
                        <input
                            id="regPasswordConfirm"
                            type="password"
                            autoComplete="new-password"
                            placeholder="Re-enter your password"
                            value={passwordConfirm}
                            onChange={(e) => setPasswordConfirm(e.target.value)}
                            disabled={mentesFolyamatban}
                            required
                        />
                    </div>

                    <div className="dnd-reg-gombok">
                        <button type="submit" disabled={mentesFolyamatban}>
                            {mentesFolyamatban ? 'Registering...' : 'Register'}
                        </button>
                        <button
                            type="button"
                            onClick={ugrasBejelentkezesre}
                            disabled={mentesFolyamatban}
                        >
                            Already have an account (Sign In)
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}