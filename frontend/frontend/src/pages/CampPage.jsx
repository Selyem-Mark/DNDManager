import { useEffect, useState } from 'react'
import { getCurrentUser } from '../api.js'

export default function CampPage({ token, onVissza, onKilepes,onMegnyit }) {
    const [currentUser, setCurrentUser] = useState(null)
    const [items, setItems] = useState([])
    const [name, setName] = useState('')

    const [tolt, setTolt] = useState(false)
    const [mentesFolyamatban, setMentesFolyamatban] = useState(false)
    const [hiba, setHiba] = useState('')

    function kezeliHibat(err, alapUzenet) {
        if (err?.status === 401) {
            onKilepes()
            return
        }
        if (err?.status === 403) {
            setHiba('Nincs jogosultságod ehhez a művelethez (403 Forbidden).')
            return
        }
        setHiba(err?.message || alapUzenet)
    }

    async function betoltes() {
        setTolt(true)
        setHiba('')

        try {
            const me = await getCurrentUser(token)
            setCurrentUser(me)
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült azonosítani a felhasználót.')
            setTolt(false)
            return
        }

        try {
            const res = await fetch('/api/camps', {
                method: 'GET',
                headers: { Authorization: 'Bearer ' + token },
            })
            if (!res.ok) {
                const bodyText = await res.text().catch(() => '')
                const err = new Error(
                    `Hiba a betöltéskor (${res.status}): ${bodyText || res.statusText}`
                )
                err.status = res.status
                throw err
            }
            const data = await res.json()
            const lista = Array.isArray(data)
                ? data
                : Array.isArray(data?.content)
                    ? data.content
                    : []
            setItems(lista)
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült betölteni a camp adatokat.')
        } finally {
            setTolt(false)
        }
    }

    useEffect(() => {
        betoltes()
    }, [token])

    async function letrehozas(e) {
        e.preventDefault()
        setHiba('')

        if (!currentUser?.id) {
            setHiba('Nem sikerült azonosítani a bejelentkezett felhasználót.')
            return
        }

        const payload = {
            name: name.trim(),
            dm: currentUser.id,
        }

        setMentesFolyamatban(true)
        try {
            const res = await fetch('/api/camps', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: 'Bearer ' + token,
                },
                body: JSON.stringify(payload),
            })
            if (!res.ok) {
                const bodyText = await res.text().catch(() => '')
                const err = new Error(
                    'Hiba létrehozáskor Küldött adat:'  + JSON.stringify(payload)
                )
                err.status = res.status
                throw err
            }
            setName('')
            await betoltes()
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült létrehozni a camp elemet.')
        } finally {
            setMentesFolyamatban(false)
        }
    }

    async function torles(id) {
        setHiba('')
        try {
            // Cseréld le a végpontot a saját Camp DELETE URL-edre (pl. /api/camps/${id})
            const res = await fetch(`/api/camps/${id}`, {
                method: 'DELETE',
                headers: { Authorization: 'Bearer ' + token },
            })
            if (!res.ok) {
                const bodyText = await res.text().catch(() => '')
                const err = new Error(
                    `Hiba törléskor (${res.status}): ${bodyText || res.statusText}`
                )
                err.status = res.status
                throw err
            }
            setItems((prev) => prev.filter((item) => item.id !== id))
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült törölni a camp elemet.')
        }
    }

    return (
        <div className="oldal">
            <div className="kartya">
                <h1>Camp</h1>
                {currentUser && (
                    <p>
                        Bejelentkezve: <strong>{currentUser.username}</strong> (ID: {currentUser.id}
                        {currentUser.type ? `, típus: ${currentUser.type}` : ''})
                    </p>
                )}
                <div className="gombok">
                    <button type="button" onClick={onVissza}>
                        Vissza
                    </button>
                    <button type="button" onClick={onKilepes}>
                        Kilépés
                    </button>
                </div>
            </div>

            <form className="kartya" onSubmit={letrehozas}>
                <h2>Új camp</h2>
                <label>
                    Név
                    <input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                    />
                </label>
                <button type="submit" disabled={mentesFolyamatban || tolt}>
                    {mentesFolyamatban ? 'Mentés...' : 'Létrehozás'}
                </button>
            </form>

            {hiba && <p className="hiba">{hiba}</p>}

            {tolt ? (
                <p className="kartya">Betöltés...</p>
            ) : items.length === 0 ? (
                <p className="kartya">Még nincs camp elem.</p>
            ) : (
                <div className="lista">
                    {items.map((item) => (
                        <div className="kartya" key={item.id}>
                            <h3>{item.name ?? `Camp #${item.id}`}</h3>
                            {item.user != null && <p>Felhasználó: {item.user}</p>}
                            {item.userId != null && item.user == null && <p>User ID: {item.userId}</p>}
                            <button type="button" onClick={() => onMegnyit(item.id)}>
                                Modify/Enter
                            </button>
                            <button type="button" onClick={() => torles(item.id)}>
                                Törlés
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}