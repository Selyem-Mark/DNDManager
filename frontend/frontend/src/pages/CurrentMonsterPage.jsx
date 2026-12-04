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

export default function CurrentMonsterPage({
                                               token,
                                               monsterId,
                                               initialMonster = null,
                                               onNavigalas,
                                               onVissza,
                                               onKilepes,
                                           }) {
    const [currentUser, setCurrentUser] = useState(null)
    const [monster, setMonster] = useState(initialMonster)

    const [name, setName] = useState(initialMonster?.name ?? '')
    const [type, setType] = useState(initialMonster?.type ?? '')
    const [maxHp, setMaxHp] = useState(initialMonster?.maxHp ?? initialMonster?.hp ?? '')
    const [ac, setAc] = useState(initialMonster?.ac ?? '')
    const [dl, setDl] = useState(initialMonster?.dl ?? '')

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

    function applyMonsterToForm(m) {
        setMonster(m)
        setName(m?.name ?? '')
        setType(m?.type ?? '')
        setMaxHp(m?.maxHp ?? m?.hp ?? '')
        setAc(m?.ac ?? '')
        setDl(m?.dl ?? '')
    }

    async function betoltes() {
        const targetId = monsterId ?? initialMonster?.id
        if (targetId == null) {
            setHiba('Nincs kiválasztott szörny.')
            return
        }

        setTolt(true)
        setHiba('')

        try {
            const mePromise = getCurrentUser(token).catch(() => null)
            const singlePromise = fetch(`/api/monsters/${targetId}`, { headers })
            const [me, res] = await Promise.all([mePromise, singlePromise])
            if (me) setCurrentUser(me)

            if (res.status === 401) {
                onKilepes?.()
                return
            }

            if (res.ok) {
                const data = await res.json()
                applyMonsterToForm(data?.monster ?? data)
                return
            }

            // Ha nincs külön GET /api/monsters/{id}, megpróbáljuk a listából kikeresni
            const listRes = await fetch('/api/monsters?page=0&size=200', { headers })
            if (listRes.status === 401) {
                onKilepes?.()
                return
            }
            if (listRes.ok) {
                const listData = await listRes.json()
                const talalat = kicsomagolLista(listData).find(
                    (m) => String(m?.id) === String(targetId)
                )
                if (talalat) {
                    applyMonsterToForm(talalat)
                    return
                }
            }

            if (initialMonster) {
                applyMonsterToForm(initialMonster)
                return
            }

            const err = new Error(
                `Hiba a szörny betöltésekor`
            )
            err.status = res.status
            throw err
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült betölteni a szörny adatait.')
        } finally {
            setTolt(false)
        }
    }

    useEffect(() => {
        setSiker('')
        if (initialMonster && String(initialMonster.id) === String(monsterId)) {
            applyMonsterToForm(initialMonster)
        }
        betoltes()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token, monsterId])

    async function handleMentes(e) {
        e.preventDefault()
        setHiba('')
        setSiker('')

        const targetId = monster?.id ?? monsterId
        if (targetId == null) {
            setHiba('Hiányzik a módosítandó szörny azonosítója.')
            return
        }

        if (!name.trim()) {
            setHiba('A szörny nevének megadása kötelező.')
            return
        }

        const ownerId = getOwnerId(monster) ?? currentUserId
        if (ownerId == null) {
            setHiba('Nem sikerült meghatározni a szörny tulajdonosát.')
            return
        }

        const payload = {
            name: name.trim(),
            user: Number(ownerId),
            type: normalizeNullableString(type),
            maxHp: normalizeNullableNumber(maxHp),
            ac: normalizeNullableNumber(ac),
            dl: normalizeNullableNumber(dl),
        }

        setMentesTolt(true)
        try {
            const res = await fetch(`/api/monsters/${targetId}`, {
                method: 'PUT',
                headers,
                body: JSON.stringify(payload),
            })

            if (res.status === 401) {
                onKilepes?.()
                return
            }

            if (!res.ok) {
                const err = new Error(
                    `Hiba a szörny módosításakor`
                )
                err.status = res.status
                throw err
            }

            const updatedData = await res.json().catch(() => null)
            const frissSzorny = updatedData?.monster ?? updatedData ?? { ...monster, ...payload }
            applyMonsterToForm(frissSzorny)
            setSiker(`"${payload.name}" sikeresen módosítva.`)
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült módosítani a szörnyet.')
        } finally {
            setMentesTolt(false)
        }
    }

    function handleVisszaClick() {
        if (typeof onVissza === 'function') {
            onVissza()
            return
        }
        onNavigalas?.('monsters')
    }

    return (
        <div className="oldal">
            <div className="kartya">
                <h1>
                    {monster?.name
                        ? `${monster.name} – Módosítás`
                        : `Szörny #${monsterId ?? ''} – Módosítás`}
                </h1>
                {currentUser && (
                    <p>
                        Bejelentkezve: <strong>{currentUser.username}</strong> (#{currentUser.id} –{' '}
                        {currentUser.type})
                    </p>
                )}
                <div className="gombok">
                    <button type="button" onClick={handleVisszaClick}>
                        Vissza a szörnyekhez
                    </button>
                    <button type="button" onClick={onKilepes}>
                        Kilépés
                    </button>
                </div>
            </div>

            {hiba && <p className="hiba">{hiba}</p>}
            {siker && <p>{siker}</p>}

            <div className="kartya">
                <h2>Szörny adatainak módosítása</h2>
                {tolt ? (
                    <p>Szörny adatainak betöltése...</p>
                ) : (
                    <form onSubmit={handleMentes} className="urlap">
                        <div>
                            <label htmlFor="modMonsterNev">Név (kötelező)</label>
                            <input
                                id="modMonsterNev"
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Szörny neve..."
                                disabled={mentesTolt}
                            />
                        </div>

                        <div>
                            <label htmlFor="modMonsterTipus">Típus (opcionális)</label>
                            <input
                                id="modMonsterTipus"
                                type="text"
                                value={type}
                                onChange={(e) => setType(e.target.value)}
                                placeholder="Üresen hagyható"
                                disabled={mentesTolt}
                            />
                        </div>

                        <div>
                            <label htmlFor="modMonsterMaxHp">Max HP (opcionális)</label>
                            <input
                                id="modMonsterMaxHp"
                                type="number"
                                value={maxHp}
                                onChange={(e) => setMaxHp(e.target.value)}
                                placeholder="Üresen hagyható"
                                disabled={mentesTolt}
                            />
                        </div>

                        <div>
                            <label htmlFor="modMonsterAc">AC (opcionális)</label>
                            <input
                                id="modMonsterAc"
                                type="number"
                                value={ac}
                                onChange={(e) => setAc(e.target.value)}
                                placeholder="Üresen hagyható"
                                disabled={mentesTolt}
                            />
                        </div>

                        <div>
                            <label htmlFor="modMonsterDl">DL (opcionális)</label>
                            <input
                                id="modMonsterDl"
                                type="number"
                                value={dl}
                                onChange={(e) => setDl(e.target.value)}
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
                                onClick={handleVisszaClick}
                                disabled={mentesTolt}
                            >
                                Mégse
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    )
}