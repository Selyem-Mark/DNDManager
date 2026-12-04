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

function getCampMonsterId(item) {
    return item?.id ?? item?.campMonsterId ?? null
}

function getCampMonsterName(item, linkedMonster) {
    return (
        item?.name ??
        item?.monsterName ??
        item?.monster?.name ??
        linkedMonster?.name ??
        'Névtelen szörny'
    )
}

function getCampIdFromItem(item) {
    return item?.campId ?? item?.camp?.id ?? item?.camp ?? null
}

function getMonsterIdFromItem(item) {
    return item?.monsterId ?? item?.monster?.id ?? item?.monster ?? null
}

function getCurrentHpValue(item, linkedMonster) {
    const raw =
        item?.currenthp ??
        item?.currentHp ??
        item?.hp ??
        linkedMonster?.maxHp ??
        linkedMonster?.hp ??
        null
    if (raw == null || String(raw).trim() === '') return null
    const num = Number(raw)
    return Number.isNaN(num) ? null : num
}

function normalizeNullableString(val) {
    if (val == null) return null
    const trimmed = String(val).trim()
    return trimmed === '' ? null : trimmed.toLowerCase()
}

function normalizeNullableNumber(val) {
    if (val == null || String(val).trim() === '') return null
    const num = Number(val)
    return Number.isNaN(num) ? null : num
}

function isExactSameMonsterData(existing, candidate) {
    if (!existing || !candidate) return false
    if (normalizeNullableString(existing.name) !== normalizeNullableString(candidate.name)) {
        return false
    }

    const existingOwner = getOwnerId(existing)
    if (existingOwner != null && candidate.user != null) {
        if (String(existingOwner) !== String(candidate.user)) return false
    }

    const existingType = normalizeNullableString(existing.type)
    const candidateType = normalizeNullableString(candidate.type)
    if (existingType !== candidateType) return false

    const existingMaxHp = normalizeNullableNumber(existing.maxHp ?? existing.hp ?? existing.hitPoints)
    const candidateMaxHp = normalizeNullableNumber(candidate.maxHp)
    if (existingMaxHp !== candidateMaxHp) return false

    const existingAc = normalizeNullableNumber(existing.ac ?? existing.armorClass)
    const candidateAc = normalizeNullableNumber(candidate.ac)
    if (existingAc !== candidateAc) return false

    const existingDl = normalizeNullableNumber(existing.dl ?? existing.level ?? existing.cr)
    const candidateDl = normalizeNullableNumber(candidate.dl)
    if (existingDl !== candidateDl) return false

    return true
}

export default function CampMonsterPage({ token, campId, onVissza, onKilepes }) {
    const [currentUser, setCurrentUser] = useState(null)
    const [camp, setCamp] = useState(null)
    const [campMonsters, setCampMonsters] = useState([])
    const [allMonsters, setAllMonsters] = useState([])
    const [templateMonsters, setTemplateMonsters] = useState([])

    // Csak a mezők kitöltésére szolgál; alapból üres ("Custom")
    const [selectedTemplateId, setSelectedTemplateId] = useState('')
    const [monsterName, setMonsterName] = useState('')
    const [monsterType, setMonsterType] = useState('')
    const [maxHp, setMaxHp] = useState('')
    const [ac, setAc] = useState('')
    const [dl, setDl] = useState('')
    const [repeatCount, setRepeatCount] = useState(1)

    // Saját szörnyek lehívásához darabszám kártyánként: { [monsterId]: string }
    const [summonCounts, setSummonCounts] = useState({})

    // Kártyánkénti heal és damage beviteli mezők: { [campMonsterId]: string }
    const [healInputs, setHealInputs] = useState({})
    const [damageInputs, setDamageInputs] = useState({})

    const [tolt, setTolt] = useState(false)
    const [kuldesTolt, setKuldesTolt] = useState(false)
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
        setHiba(err?.message || alapUzenet)
    }

    function resetFormFields() {
        setSelectedTemplateId('')
        setMonsterName('')
        setMonsterType('')
        setMaxHp('')
        setAc('')
        setDl('')
        setRepeatCount(1)
    }

    async function betoltes() {
        setTolt(true)
        setHiba('')

        try {
            const mePromise = getCurrentUser(token).catch(() => null)
            const promises = [
                mePromise,
                fetch('/api/camp-monsters?page=0&size=200', { headers }),
                fetch('/api/monsters?page=0&size=200', { headers }),
            ]
            if (campId != null) {
                promises.push(fetch(`/api/camps/${campId}`, { headers }))
            }

            const [me, cmRes, mRes, cRes] = await Promise.all(promises)
            if (me) setCurrentUser(me)

            if (cmRes.status === 401 || mRes.status === 401 || cRes?.status === 401) {
                onKilepes?.()
                return
            }

            if (!cmRes.ok) {
                const err = new Error(
                    `Hiba a kampány szörnyeinek betöltésekor`
                )
                err.status = cmRes.status
                throw err
            }

            const cmData = await cmRes.json()
            const allCampMonsters = kicsomagolLista(cmData)
            const filtered =
                campId != null
                    ? allCampMonsters.filter((item) => {
                        const itemCampId = getCampIdFromItem(item)
                        return itemCampId == null || String(itemCampId) === String(campId)
                    })
                    : allCampMonsters
            setCampMonsters(filtered)

            if (mRes.ok) {
                const mData = await mRes.json()
                const monstersList = kicsomagolLista(mData)
                setAllMonsters(monstersList)
                // Csak azok a szörnyek jelennek meg mintaként, amelyek tulajdonosa id = 1
                const ownerOneTemplates = monstersList.filter(
                    (m) => String(getOwnerId(m)) === '1'
                )
                setTemplateMonsters(ownerOneTemplates)
            }

            if (cRes && cRes.ok) {
                const cData = await cRes.json()
                setCamp(cData?.camp ?? cData)
            }
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült betölteni a kampány szörnyeit.')
        } finally {
            setTolt(false)
        }
    }

    useEffect(() => {
        resetFormFields()
        setSiker('')
        betoltes()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token, campId])

    const ownMonsters = useMemo(() => {
        if (currentUserId == null) return []
        return allMonsters.filter((m) => String(getOwnerId(m)) === String(currentUserId))
    }, [allMonsters, currentUserId])

    function handleTemplateChange(e) {
        const val = e.target.value
        setSelectedTemplateId(val)

        if (!val) {
            setMonsterName('')
            setMonsterType('')
            setMaxHp('')
            setAc('')
            setDl('')
            return
        }

        const chosen = templateMonsters.find((m) => String(m.id) === String(val))
        if (chosen) {
            setMonsterName(chosen.name ?? '')
            setMonsterType(chosen.type ?? '')
            setMaxHp(chosen.maxHp ?? chosen.hp ?? '')
            setAc(chosen.ac ?? '')
            setDl(chosen.dl ?? '')
        }
    }

    async function postCampMonsterInstances(targetMonsterId, initialHp, count) {
        const times = Math.max(1, Math.min(50, Number(count) || 1))
        const parsedHp =
            initialHp == null || String(initialHp).trim() === '' || Number.isNaN(Number(initialHp))
                ? null
                : Number(initialHp)

        const campMonsterPayload = {
            camp: Number(campId),
            monster: Number(targetMonsterId),
            currentHp: parsedHp,
        }

        for (let i = 0; i < times; i++) {
            const res = await fetch('/api/camp-monsters', {
                method: 'POST',
                headers,
                body: JSON.stringify(campMonsterPayload),
            })

            if (res.status === 401) {
                onKilepes?.()
                return false
            }

            if (!res.ok) {
                const err = new Error(
                    'Hiba a kampány-szörny hozzáadásakor'
                )
                err.status = res.status
                throw err
            }
        }

        return times
    }

    async function handleSummonOwnMonster(monster) {
        if (monster?.id == null) return
        if (campId == null) {
            setHiba('Hiányzik a kampány azonosítója a szörny lehívásához.')
            return
        }

        const key = String(monster.id)
        const rawCount = summonCounts[key]
        const times = Math.max(1, Math.min(50, Number(rawCount) || 1))
        const baseHp = monster.maxHp ?? monster.hp ?? null

        setHiba('')
        setSiker('')
        setKuldesTolt(true)

        try {
            const addedTimes = await postCampMonsterInstances(monster.id, baseHp, times)
            if (addedTimes === false) return

            const nev = monster.name || `Szörny #${monster.id}`
            setSiker(
                addedTimes > 1
                    ? `"${nev}" ${addedTimes} alkalommal lehívva a kampányba.`
                    : `"${nev}" lehívva a kampányba.`
            )
            setSummonCounts((prev) => ({ ...prev, [key]: '' }))
            await betoltes()
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült lehívni a szörnyet a kampányba.')
        } finally {
            setKuldesTolt(false)
        }
    }

    async function ensureMonsterExists(trimmedName, userId) {
        const normalizedMaxHp = normalizeNullableNumber(maxHp)
        const candidate = {
            name: trimmedName,
            user: Number(userId),
            type: monsterType.trim() === '' ? null : monsterType.trim(),
            maxHp: normalizedMaxHp,
            ac: normalizeNullableNumber(ac),
            dl: normalizeNullableNumber(dl),
        }

        // 1. Ellenőrzés: pontosan ezekkel az adatokkal van-e már Monster rekord
        const existing = allMonsters.find((m) => isExactSameMonsterData(m, candidate))
        if (existing?.id != null) {
            return { monsterId: existing.id, resolvedMaxHp: normalizedMaxHp }
        }

        // 2. Ha nincs még ilyen, felvesszük a Monster táblába
        const createRes = await fetch('/api/monsters', {
            method: 'POST',
            headers,
            body: JSON.stringify(candidate),
        })

        if (createRes.status === 401) {
            onKilepes?.()
            return null
        }

        if (!createRes.ok) {
            const err = new Error('Hiba a szörny létrehozásakor')
            err.status = createRes.status
            throw err
        }

        const created = await createRes.json()
        const createdId = created?.id ?? created?.monster?.id ?? null
        return { monsterId: createdId, resolvedMaxHp: normalizedMaxHp }
    }

    async function handleAddMonster(e) {
        e.preventDefault()
        setHiba('')
        setSiker('')

        const trimmedName = monsterName.trim()
        if (!trimmedName) {
            setHiba('Add meg a szörny nevét (vagy válassz egy mintát).')
            return
        }

        if (currentUserId == null) {
            setHiba('Nem sikerült meghatározni a bejelentkezett felhasználó azonosítóját (user).')
            return
        }

        const times = Math.max(1, Math.min(50, Number(repeatCount) || 1))

        setKuldesTolt(true)
        try {
            const ensured = await ensureMonsterExists(trimmedName, currentUserId)
            if (!ensured || ensured.monsterId == null) {
                throw new Error('Nem sikerült meghatározni a szörny azonosítóját')
            }

            const addedTimes = await postCampMonsterInstances(
                ensured.monsterId,
                ensured.resolvedMaxHp,
                times
            )
            if (addedTimes === false) return

            setSiker(
                addedTimes > 1
                    ? `"${trimmedName}" ${addedTimes} alkalommal hozzáadva a kampányhoz.`
                    : `"${trimmedName}" hozzáadva a kampányhoz.`
            )
            resetFormFields()
            await betoltes()
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült hozzáadni a szörnyet.')
        } finally {
            setKuldesTolt(false)
        }
    }

    async function handleHpChange(item, linkedMonster, mode) {
        const id = getCampMonsterId(item)
        if (!id) return

        const key = String(id)
        const rawInput = mode === 'heal' ? healInputs[key] : damageInputs[key]
        const amount = Number(rawInput)

        if (rawInput == null || String(rawInput).trim() === '' || Number.isNaN(amount) || amount <= 0) {
            setHiba(
                mode === 'heal'
                    ? 'Adj meg egy pozitív számot a heal mezőben.'
                    : 'Adj meg egy pozitív számot a damage mezőben.'
            )
            return
        }

        const baseHp = getCurrentHpValue(item, linkedMonster) ?? 0
        const maxHpVal = item?.maxHp ?? linkedMonster?.maxHp ?? linkedMonster?.hp ?? null
        const parsedMaxHp = maxHpVal != null && !Number.isNaN(Number(maxHpVal)) ? Number(maxHpVal) : null

        let nextHp = mode === 'heal' ? baseHp + amount : baseHp - amount
        if (mode === 'heal' && parsedMaxHp != null) {
            nextHp = Math.min(parsedMaxHp, nextHp)
        }
        if (mode === 'damage') {
            nextHp = Math.max(0, nextHp)
        }

        const resolvedCampId = getCampIdFromItem(item) ?? campId
        const resolvedMonsterId = getMonsterIdFromItem(item) ?? linkedMonster?.id ?? null

        const payload = {
            ...(resolvedCampId != null ? { camp: Number(resolvedCampId) } : {}),
            ...(resolvedMonsterId != null ? { monster: Number(resolvedMonsterId) } : {}),
            currentHp: nextHp,
        }

        setHiba('')
        setSiker('')
        setKuldesTolt(true)

        try {
            const res = await fetch(`/api/camp-monsters/${id}`, {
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
                    `Hiba a HP frissítésekor`
                )
                err.status = res.status
                throw err
            }

            const nev = getCampMonsterName(item, linkedMonster)
            setSiker(
                mode === 'heal'
                    ? `"${nev}" gyógyítva (+${amount}), új HP: ${nextHp}`
                    : `"${nev}" sebződött (-${amount}), új HP: ${nextHp}`
            )

            if (mode === 'heal') {
                setHealInputs((prev) => ({ ...prev, [key]: '' }))
            } else {
                setDamageInputs((prev) => ({ ...prev, [key]: '' }))
            }

            await betoltes()
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült frissíteni a szörny HP-ját.')
        } finally {
            setKuldesTolt(false)
        }
    }

    async function handleDeleteMonster(item) {
        const id = getCampMonsterId(item)
        if (!id) return

        setHiba('')
        setSiker('')
        setKuldesTolt(true)

        try {
            const res = await fetch(`/api/camp-monsters/${id}`, {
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

            setSiker(`"${getCampMonsterName(item)}" eltávolítva.`)
            setCampMonsters((prev) => prev.filter((m) => getCampMonsterId(m) !== id))
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült eltávolítani a szörnyet.')
        } finally {
            setKuldesTolt(false)
        }
    }

    const monsterLookup = useMemo(() => {
        const map = new Map()
        for (const m of allMonsters) {
            if (m?.id != null) map.set(String(m.id), m)
        }
        return map
    }, [allMonsters])

    return (
        <div className="oldal">
            <div className="kartya">
                <h1>{camp?.name ? `${camp.name} – Szörnyek` : `Kampány #${campId ?? ''} – Szörnyek`}</h1>
                <div className="gombok">
                    <button type="button" onClick={onVissza}>
                        Vissza a kampányhoz
                    </button>
                    <button type="button" onClick={onKilepes}>
                        Kilépés
                    </button>
                </div>
            </div>

            {hiba && <p className="hiba">{hiba}</p>}
            {siker && <p>{siker}</p>}

            <div className="kartya">
                <h2>Szörny hozzáadása</h2>
                <form onSubmit={handleAddMonster} className="urlap">
                    <div>
                        <label htmlFor="monsterTemplateSelect">Minta szörny (id=1 tulajdonostól)</label>
                        <select
                            id="monsterTemplateSelect"
                            value={selectedTemplateId}
                            onChange={handleTemplateChange}
                            disabled={kuldesTolt}
                        >
                            <option value="">Custom (üres)</option>
                            {templateMonsters.map((m) => (
                                <option key={m.id} value={m.id}>
                                    {m.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label htmlFor="monsterNameInput">Szörny neve (kötelező)</label>
                        <input
                            id="monsterNameInput"
                            type="text"
                            value={monsterName}
                            onChange={(e) => setMonsterName(e.target.value)}
                            placeholder="Add meg a szörny nevét..."
                            disabled={kuldesTolt}
                        />
                    </div>

                    <div>
                        <label htmlFor="monsterTypeInput">Típus (type – opcionális)</label>
                        <input
                            id="monsterTypeInput"
                            type="text"
                            value={monsterType}
                            onChange={(e) => setMonsterType(e.target.value)}
                            placeholder="Üresen hagyható"
                            disabled={kuldesTolt}
                        />
                    </div>

                    <div>
                        <label htmlFor="monsterMaxHpInput">Max HP (maxHp – opcionális)</label>
                        <input
                            id="monsterMaxHpInput"
                            type="number"
                            value={maxHp}
                            onChange={(e) => setMaxHp(e.target.value)}
                            placeholder="Üresen hagyható"
                            disabled={kuldesTolt}
                        />
                    </div>

                    <div>
                        <label htmlFor="monsterAcInput">AC (ac – opcionális)</label>
                        <input
                            id="monsterAcInput"
                            type="number"
                            value={ac}
                            onChange={(e) => setAc(e.target.value)}
                            placeholder="Üresen hagyható"
                            disabled={kuldesTolt}
                        />
                    </div>

                    <div>
                        <label htmlFor="monsterDlInput">DL (dl – opcionális)</label>
                        <input
                            id="monsterDlInput"
                            type="number"
                            value={dl}
                            onChange={(e) => setDl(e.target.value)}
                            placeholder="Üresen hagyható"
                            disabled={kuldesTolt}
                        />
                    </div>

                    <div>
                        <label htmlFor="monsterRepeatInput">Hányszor adja hozzá</label>
                        <input
                            id="monsterRepeatInput"
                            type="number"
                            min={1}
                            max={50}
                            value={repeatCount}
                            onChange={(e) => setRepeatCount(e.target.value)}
                            disabled={kuldesTolt}
                        />
                    </div>

                    <button type="submit" disabled={kuldesTolt}>
                        {kuldesTolt ? 'Mentés...' : 'Hozzáadás'}
                    </button>
                </form>
            </div>

            <div className="kartya">
                <h2>Saját szörnyeim (lehívás a kampányba)</h2>
                {tolt ? (
                    <p>Saját szörnyek betöltése...</p>
                ) : ownMonsters.length === 0 ? (
                    <p>Még nincs saját elmentett szörnyed.</p>
                ) : (
                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                            gap: '1rem',
                        }}
                    >
                        {ownMonsters.map((monster) => {
                            const key = String(monster.id)
                            const baseMaxHp = monster.maxHp ?? monster.hp

                            return (
                                <div key={monster.id} className="kartya">
                                    <h3>{monster.name || `Szörny #${monster.id}`}</h3>
                                    {monster.type != null && monster.type !== '' && (
                                        <p>
                                            <strong>Típus:</strong> {monster.type}
                                        </p>
                                    )}
                                    {baseMaxHp != null && (
                                        <p>
                                            <strong>Max HP:</strong> {baseMaxHp}
                                        </p>
                                    )}
                                    {monster.ac != null && (
                                        <p>
                                            <strong>AC:</strong> {monster.ac}
                                        </p>
                                    )}
                                    {monster.dl != null && monster.dl !== '' && (
                                        <p>
                                            <strong>Danger level:</strong> {monster.dl}
                                        </p>
                                    )}

                                    <div className="gombok" style={{ marginTop: 'auto', paddingTop: '8px' }}>
                                        <input
                                            type="number"
                                            min={1}
                                            max={50}
                                            aria-label={`Darabszám (${monster.name || monster.id})`}
                                            placeholder="1 db"
                                            value={summonCounts[key] ?? ''}
                                            onChange={(e) =>
                                                setSummonCounts((prev) => ({
                                                    ...prev,
                                                    [key]: e.target.value,
                                                }))
                                            }
                                            disabled={kuldesTolt}
                                            style={{ width: '68px' }}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => handleSummonOwnMonster(monster)}
                                            disabled={kuldesTolt}
                                        >
                                            Lehívás
                                        </button>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                )}
            </div>

            <div className="kartya">
                <h2>Kampány szörnyei</h2>
                {tolt ? (
                    <p>Szörnyek betöltése...</p>
                ) : campMonsters.length === 0 ? (
                    <p>Még nincs szörny ebben a kampányban.</p>
                ) : (
                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                            gap: '1rem',
                        }}
                    >
                        {campMonsters.map((item, idx) => {
                            const id = getCampMonsterId(item) ?? idx
                            const key = String(id)
                            const linkedMonsterId = getMonsterIdFromItem(item)
                            const linkedMonster =
                                (typeof item?.monster === 'object' && item.monster) ||
                                (linkedMonsterId != null ? monsterLookup.get(String(linkedMonsterId)) : null)

                            const name = getCampMonsterName(item, linkedMonster)
                            const itemCurrentHp = getCurrentHpValue(item, linkedMonster)
                            const itemType = item?.type ?? linkedMonster?.type
                            const itemMaxHp = item?.maxHp ?? linkedMonster?.maxHp ?? linkedMonster?.hp
                            const itemAc = item?.ac ?? linkedMonster?.ac
                            const itemDl = item?.dl ?? linkedMonster?.dl

                            return (
                                <div key={id} className="kartya">
                                    <h3>{name}</h3>
                                    {(itemCurrentHp != null || itemMaxHp != null) && (
                                        <p>
                                            <strong>HP:</strong>{' '}
                                            {itemCurrentHp != null ? itemCurrentHp : '-'}
                                            {itemMaxHp != null ? ` / ${itemMaxHp}` : ''}
                                        </p>
                                    )}
                                    {itemDl != null && itemDl !== '' && (
                                        <p>
                                            <strong>Danger level:</strong> {itemDl}
                                        </p>
                                    )}
                                    {itemType != null && (
                                        <p>
                                            <strong>Típus:</strong> {itemType}
                                        </p>
                                    )}
                                    {itemAc != null && (
                                        <p>
                                            <strong>AC:</strong> {itemAc}
                                        </p>
                                    )}

                                    <div
                                        style={{
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: '0.5rem',
                                            marginTop: '0.5rem',
                                        }}
                                    >
                                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                            <input
                                                type="number"
                                                min={1}
                                                aria-label={`Heal értéke (${name})`}
                                                value={healInputs[key] ?? ''}
                                                onChange={(e) =>
                                                    setHealInputs((prev) => ({
                                                        ...prev,
                                                        [key]: e.target.value,
                                                    }))
                                                }
                                                placeholder="Heal"
                                                disabled={kuldesTolt}
                                                style={{ width: '80px' }}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => handleHpChange(item, linkedMonster, 'heal')}
                                                disabled={kuldesTolt}
                                            >
                                                Heal
                                            </button>
                                        </div>

                                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                            <input
                                                type="number"
                                                min={1}
                                                aria-label={`Damage értéke (${name})`}
                                                value={damageInputs[key] ?? ''}
                                                onChange={(e) =>
                                                    setDamageInputs((prev) => ({
                                                        ...prev,
                                                        [key]: e.target.value,
                                                    }))
                                                }
                                                placeholder="Damage"
                                                disabled={kuldesTolt}
                                                style={{ width: '80px' }}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => handleHpChange(item, linkedMonster, 'damage')}
                                                disabled={kuldesTolt}
                                            >
                                                Damage
                                            </button>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => handleDeleteMonster(item)}
                                            disabled={kuldesTolt}
                                        >
                                            Eltávolítás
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