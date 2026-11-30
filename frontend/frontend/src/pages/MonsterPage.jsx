import { useEffect, useMemo, useState } from 'react'
import { getCurrentUser } from '../api.js'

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

export default function MonsterPage({ token, onVissza, onKilepes }) {
    const [currentUser, setCurrentUser] = useState(null)
    const [sajatSzornyek, setSajatSzornyek] = useState([])

    // Új szörny űrlap állapota
    const [ujNev, setUjNev] = useState('')
    const [ujTipus, setUjTipus] = useState('')
    const [ujMaxHp, setUjMaxHp] = useState('')
    const [ujAc, setUjAc] = useState('')
    const [ujDl, setUjDl] = useState('')

    // Szerkesztés állapota
    const [szerkesztettId, setSzerkesztettId] = useState(null)
    const [szerkNev, setSzerkNev] = useState('')
    const [szerkTipus, setSzerkTipus] = useState('')
    const [szerkMaxHp, setSzerkMaxHp] = useState('')
    const [szerkAc, setSzerkAc] = useState('')
    const [szerkDl, setSzerkDl] = useState('')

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
            setHiba('Nincs jogosultságod ehhez a művelethez (403 Forbidden).')
            return
        }
        setHiba(err?.message || alapUzenet)
    }

    function buildPayload({ name, type, maxHp, ac, dl }, userId) {
        return {
            name: String(name ?? '').trim(),
            user: Number(userId),
            type: normalizeNullableString(type),
            maxHp: normalizeNullableNumber(maxHp),
            ac: normalizeNullableNumber(ac),
            dl: normalizeNullableNumber(dl),
        }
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
                const bodyText = await res.text().catch(() => '')
                const err = new Error(
                    `Hiba a szörnyek betöltésekor (${res.status}): ${bodyText || res.statusText}`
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
        setSzerkesztettId(null)
        setSiker('')
        betoltes()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token])

    function szerkesztesInditasa(monster) {
        setHiba('')
        setSiker('')
        setSzerkesztettId(monster.id)
        setSzerkNev(monster.name ?? '')
        setSzerkTipus(monster.type ?? '')
        setSzerkMaxHp(monster.maxHp ?? monster.hp ?? '')
        setSzerkAc(monster.ac ?? '')
        setSzerkDl(monster.dl ?? '')
    }

    function szerkesztesMegszakitasa() {
        setSzerkesztettId(null)
        setSzerkNev('')
        setSzerkTipus('')
        setSzerkMaxHp('')
        setSzerkAc('')
        setSzerkDl('')
    }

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
            const payload = buildPayload(
                { name: ujNev, type: ujTipus, maxHp: ujMaxHp, ac: ujAc, dl: ujDl },
                currentUserId
            )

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
                const bodyText = await res.text().catch(() => '')
                const err = new Error(
                    `Hiba a szörny létrehozásakor (${res.status}): ${bodyText || res.statusText}`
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

    async function handleModositas(e, monster) {
        e.preventDefault()
        setHiba('')
        setSiker('')

        if (!szerkNev.trim()) {
            setHiba('A szörny nevének megadása kötelező.')
            return
        }

        const ownerId = getOwnerId(monster) ?? currentUserId
        if (ownerId == null) {
            setHiba('Nem sikerült meghatározni a szörny tulajdonosát.')
            return
        }

        setMentesTolt(true)
        try {
            const payload = buildPayload(
                {
                    name: szerkNev,
                    type: szerkTipus,
                    maxHp: szerkMaxHp,
                    ac: szerkAc,
                    dl: szerkDl,
                },
                ownerId
            )

            const res = await fetch(`/api/monsters/${monster.id}`, {
                method: 'PUT',
                headers,
                body: JSON.stringify(payload),
            })

            if (res.status === 401) {
                onKilepes?.()
                return
            }

            if (!res.ok) {
                const bodyText = await res.text().catch(() => '')
                const err = new Error(
                    `Hiba a szörny módosításakor (${res.status}): ${bodyText || res.statusText}`
                )
                err.status = res.status
                throw err
            }

            setSiker(`"${payload.name}" módosítva.`)
            szerkesztesMegszakitasa()
            await betoltes()
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült módosítani a szörnyet.')
        } finally {
            setMentesTolt(false)
        }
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
                const bodyText = await res.text().catch(() => '')
                const err = new Error(
                    `Hiba a szörny törlésekor (${res.status}): ${bodyText || res.statusText}`
                )
                err.status = res.status
                throw err
            }

            setSiker(`"${monster.name || 'Szörny'}" törölve.`)
            if (szerkesztettId === monster.id) {
                szerkesztesMegszakitasa()
            }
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
                    <button type="button" onClick={onVissza}>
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
                            const szerkesztesAlatt = szerkesztettId === monster.id
                            const displayMaxHp = monster.maxHp ?? monster.hp

                            return (
                                <div key={monster.id} className="kartya">
                                    {szerkesztesAlatt ? (
                                        <form onSubmit={(e) => handleModositas(e, monster)} className="urlap">
                                            <div>
                                                <label htmlFor={`szerkNev-${monster.id}`}>Név (kötelező)</label>
                                                <input
                                                    id={`szerkNev-${monster.id}`}
                                                    type="text"
                                                    value={szerkNev}
                                                    onChange={(e) => setSzerkNev(e.target.value)}
                                                    disabled={mentesTolt}
                                                />
                                            </div>

                                            <div>
                                                <label htmlFor={`szerkTipus-${monster.id}`}>Típus</label>
                                                <input
                                                    id={`szerkTipus-${monster.id}`}
                                                    type="text"
                                                    value={szerkTipus}
                                                    onChange={(e) => setSzerkTipus(e.target.value)}
                                                    placeholder="Üresen hagyható"
                                                    disabled={mentesTolt}
                                                />
                                            </div>

                                            <div>
                                                <label htmlFor={`szerkMaxHp-${monster.id}`}>Max HP</label>
                                                <input
                                                    id={`szerkMaxHp-${monster.id}`}
                                                    type="number"
                                                    value={szerkMaxHp}
                                                    onChange={(e) => setSzerkMaxHp(e.target.value)}
                                                    placeholder="Üresen hagyható"
                                                    disabled={mentesTolt}
                                                />
                                            </div>

                                            <div>
                                                <label htmlFor={`szerkAc-${monster.id}`}>AC</label>
                                                <input
                                                    id={`szerkAc-${monster.id}`}
                                                    type="number"
                                                    value={szerkAc}
                                                    onChange={(e) => setSzerkAc(e.target.value)}
                                                    placeholder="Üresen hagyható"
                                                    disabled={mentesTolt}
                                                />
                                            </div>

                                            <div>
                                                <label htmlFor={`szerkDl-${monster.id}`}>DL</label>
                                                <input
                                                    id={`szerkDl-${monster.id}`}
                                                    type="number"
                                                    value={szerkDl}
                                                    onChange={(e) => setSzerkDl(e.target.value)}
                                                    placeholder="Üresen hagyható"
                                                    disabled={mentesTolt}
                                                />
                                            </div>

                                            <div className="gombok">
                                                <button type="submit" disabled={mentesTolt}>
                                                    {mentesTolt ? 'Mentés...' : 'Mentés'}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={szerkesztesMegszakitasa}
                                                    disabled={mentesTolt}
                                                >
                                                    Mégse
                                                </button>
                                            </div>
                                        </form>
                                    ) : (
                                        <>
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
                                                    onClick={() => szerkesztesInditasa(monster)}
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
                                        </>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                )}
            </div>
        </div>
    )
}