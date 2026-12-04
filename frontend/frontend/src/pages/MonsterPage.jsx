import { useEffect, useMemo, useState } from 'react'
import { getCurrentUser } from '../api.js'
import './MonsterPage.css'

function kicsomagolLista(adat) {
    if (Array.isArray(adat)) return adat
    if (Array.isArray(adat?.content)) return adat.content
    return []
}

function parseJwtPayload(token) {
    if (!token) return null
    try {
        const parts = token.split('.')
        if (parts.length !== 3) return null
        const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
        const json = decodeURIComponent(
            atob(base64)
                .split('')
                .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
                .join('')
        )
        return JSON.parse(json)
    } catch {
        return null
    }
}

function getOwnerId(monster) {
    return (
        monster?.userId ??
        monster?.ownerId ??
        monster?.user?.id ??
        (typeof monster?.user === 'number' || typeof monster?.user === 'string'
            ? monster.user
            : null)
    )
}

function normalizeNullableString(val) {
    if (val == null) return null
    const trimmed = String(val).trim()
    return trimmed === '' ? null : trimmed
}

function normalizeNullableNumber(val) {
    if (val == null || String(val).trim() === '') return null
    const num = Number(val)
    return Number.isNaN(num) ? null : num
}

export default function MonsterPage({
                                        token,
                                        onNavigalas,
                                        onModositas,
                                        onVissza,
                                        onKilepes,
                                    }) {
    const [currentUser, setCurrentUser] = useState(null)
    const [sajatSzornyek, setSajatSzornyek] = useState([])

    const [ujNev, setUjNev] = useState('')
    const [ujTipus, setUjTipus] = useState('')
    const [ujMaxHp, setUjMaxHp] = useState('')
    const [ujAc, setUjAc] = useState('')
    const [ujDl, setUjDl] = useState('')

    const [tolt, setTolt] = useState(false)
    const [mentesTolt, setMentesTolt] = useState(false)
    const [hiba, setHiba] = useState('')
    const [siker, setSiker] = useState('')

    const jwtPayload = useMemo(() => parseJwtPayload(token), [token])
    const currentUserId =
        currentUser?.id ?? jwtPayload?.userId ?? jwtPayload?.id ?? jwtPayload?.uid ?? null

    const headers = useMemo(
        () => ({
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        }),
        [token]
    )

    function kezeliHibat(err, alapUzenet) {
        if (err?.status === 401) {
            onKilepes?.()
            return
        }
        if (err?.status === 403) {
            setHiba('Nincs jogosultságod ehhez a művelethez')
            return
        }
        setHiba(err?.message || alapUzenet)
    }

    async function betoltes() {
        setTolt(true)
        setHiba('')

        try {
            const [me, res] = await Promise.all([
                getCurrentUser(token).catch(() => null),
                fetch('/api/monsters?page=0&size=200', { headers }),
            ])

            if (me) setCurrentUser(me)

            if (res.status === 401) {
                onKilepes?.()
                return
            }

            if (!res.ok) {
                const err = new Error(
                    `Hiba a szörnyek betöltésekor`
                )
                err.status = res.status
                throw err
            }

            const data = await res.json()
            const lista = kicsomagolLista(data)
            const activeUserId =
                me?.id ?? jwtPayload?.userId ?? jwtPayload?.id ?? jwtPayload?.uid ?? null

            const sajat =
                activeUserId != null
                    ? lista.filter((m) => String(getOwnerId(m)) === String(activeUserId))
                    : lista

            setSajatSzornyek(sajat)
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült betölteni a szörnyeket.')
        } finally {
            setTolt(false)
        }
    }

    useEffect(() => {
        setSiker('')
        betoltes()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token])

    async function handleLetrehozas(e) {
        e.preventDefault()
        setHiba('')
        setSiker('')

        if (!ujNev.trim()) {
            setHiba('A szörny nevének megadása kötelező.')
            return
        }
        if (currentUserId == null) {
            setHiba('Nem sikerült meghatározni a bejelentkezett felhasználó azonosítóját.')
            return
        }

        setMentesTolt(true)
        try {
            const payload = {
                name: ujNev.trim(),
                user: Number(currentUserId),
                type: normalizeNullableString(ujTipus),
                maxHp: normalizeNullableNumber(ujMaxHp),
                ac: normalizeNullableNumber(ujAc),
                dl: normalizeNullableNumber(ujDl),
            }

            const res = await fetch('/api/monsters', {
                method: 'POST',
                headers,
                body: JSON.stringify(payload),
            })

            if (res.status === 401) {
                onKilepes?.()
                return
            }

            if (!res.ok) {
                const err = new Error(
                    `Hiba a szörny létrehozásakor`
                )
                err.status = res.status
                throw err
            }

            setSiker(`"${payload.name}" létrehozva.`)
            setUjNev('')
            setUjTipus('')
            setUjMaxHp('')
            setUjAc('')
            setUjDl('')
            await betoltes()
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült létrehozni a szörnyet.')
        } finally {
            setMentesTolt(false)
        }
    }

    function handleModositasClick(monster) {
        if (typeof onModositas === 'function') {
            onModositas(monster)
            return
        }
        onNavigalas?.('current-monster', { monsterId: monster.id, monster })
    }

    async function handleTorles(monster) {
        setHiba('')
        setSiker('')
        setMentesTolt(true)

        try {
            const res = await fetch(`/api/monsters/${monster.id}`, {
                method: 'DELETE',
                headers,
            })

            if (res.status === 401) {
                onKilepes?.()
                return
            }

            if (!res.ok) {
                const err = new Error(
                    `Hiba a szörny törlésekor`
                )
                err.status = res.status
                throw err
            }

            setSiker(`"${monster.name || 'Szörny'}" törölve.`)
            setSajatSzornyek((prev) => prev.filter((m) => m.id !== monster.id))
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült törölni a szörnyet.')
        } finally {
            setMentesTolt(false)
        }
    }

    return (
        <div className="oldal">
            <div className="kartya">
                <h1>Saját szörnyeim</h1>
                {currentUser && (
                    <p>
                        Bejelentkezve: <strong>{currentUser.username}</strong> (#{currentUser.id} –{' '}
                        {currentUser.type})
                    </p>
                )}
                <div className="gombok">
                    <button
                        type="button"
                        onClick={() => (typeof onVissza === 'function' ? onVissza() : onNavigalas?.('home'))}
                    >
                        Vissza a főoldalra
                    </button>
                    <button type="button" onClick={onKilepes}>
                        Kilépés
                    </button>
                </div>
            </div>

            {hiba && <p className="hiba">{hiba}</p>}
            {siker && <p>{siker}</p>}

            <div className="kartya">
                <h2>Új saját szörny felvétele</h2>
                <form onSubmit={handleLetrehozas} className="urlap">
                    <div>
                        <label htmlFor="ujMonsterNev">Név (kötelező)</label>
                        <input
                            id="ujMonsterNev"
                            type="text"
                            value={ujNev}
                            onChange={(e) => setUjNev(e.target.value)}
                            placeholder="Szörny neve..."
                            disabled={mentesTolt}
                        />
                    </div>

                    <div>
                        <label htmlFor="ujMonsterTipus">Típus (opcionális)</label>
                        <input
                            id="ujMonsterTipus"
                            type="text"
                            value={ujTipus}
                            onChange={(e) => setUjTipus(e.target.value)}
                            placeholder="Üresen hagyható"
                            disabled={mentesTolt}
                        />
                    </div>

                    <div>
                        <label htmlFor="ujMonsterMaxHp">Max HP (opcionális)</label>
                        <input
                            id="ujMonsterMaxHp"
                            type="number"
                            value={ujMaxHp}
                            onChange={(e) => setUjMaxHp(e.target.value)}
                            placeholder="Üresen hagyható"
                            disabled={mentesTolt}
                        />
                    </div>

                    <div>
                        <label htmlFor="ujMonsterAc">AC (opcionális)</label>
                        <input
                            id="ujMonsterAc"
                            type="number"
                            value={ujAc}
                            onChange={(e) => setUjAc(e.target.value)}
                            placeholder="Üresen hagyható"
                            disabled={mentesTolt}
                        />
                    </div>

                    <div>
                        <label htmlFor="ujMonsterDl">DL (opcionális)</label>
                        <input
                            id="ujMonsterDl"
                            type="number"
                            value={ujDl}
                            onChange={(e) => setUjDl(e.target.value)}
                            placeholder="Üresen hagyható"
                            disabled={mentesTolt}
                        />
                    </div>

                    <button type="submit" disabled={mentesTolt}>
                        {mentesTolt ? 'Mentés...' : 'Létrehozás'}
                    </button>
                </form>
            </div>

            <div className="kartya">
                <h2>Saját szörnyek listája</h2>
                {tolt ? (
                    <p>Szörnyek betöltése...</p>
                ) : sajatSzornyek.length === 0 ? (
                    <p>Még nincs saját szörnyed.</p>
                ) : (
                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                            gap: '1rem',
                        }}
                    >
                        {sajatSzornyek.map((monster) => {
                            const displayMaxHp = monster.maxHp ?? monster.hp

                            return (
                                <div key={monster.id} className="kartya">
                                    <h3>{monster.name || `Szörny #${monster.id}`}</h3>
                                    {monster.type != null && monster.type !== '' && (
                                        <p>
                                            <strong>Típus:</strong> {monster.type}
                                        </p>
                                    )}
                                    {displayMaxHp != null && (
                                        <p>
                                            <strong>Max HP:</strong> {displayMaxHp}
                                        </p>
                                    )}
                                    {monster.ac != null && (
                                        <p>
                                            <strong>AC:</strong> {monster.ac}
                                        </p>
                                    )}
                                    {monster.dl != null && (
                                        <p>
                                            <strong>DL:</strong> {monster.dl}
                                        </p>
                                    )}
                                    <div className="gombok">
                                        <button
                                            type="button"
                                            onClick={() => handleModositasClick(monster)}
                                            disabled={mentesTolt}
                                        >
                                            Módosítás
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleTorles(monster)}
                                            disabled={mentesTolt}
                                        >
                                            Törlés
                                        </button>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                )}
            </div>
        </div>
    )
}