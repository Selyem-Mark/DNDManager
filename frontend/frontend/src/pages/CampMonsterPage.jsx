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
        'Unnamed Monster'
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

export default function CampMonsterPage({
                                            token,
                                            campId,
                                            onNavigalas,
                                            onOpenMonsterCreator,
                                            onVissza,
                                            onKilepes,
                                        }) {
    const [currentUser, setCurrentUser] = useState(null)
    const [camp, setCamp] = useState(null)
    const [campMonsters, setCampMonsters] = useState([])
    const [templateMonsters, setTemplateMonsters] = useState([])
    const [ownMonsters, setOwnMonsters] = useState([])

    const [selectedOptionKey, setSelectedOptionKey] = useState('')
    const [count, setCount] = useState(1)

    const [healInputs, setHealInputs] = useState({})
    const [damageInputs, setDamageInputs] = useState({})

    const [tolt, setTolt] = useState(false)
    const [kuldesTolt, setKuldesTolt] = useState(false)
    const [hiba, setHiba] = useState('')
    const [siker, setSiker] = useState('')

    const jwtPayload = useMemo(() => parseJwtPayload(token), [token])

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

    function handleGoToCreator() {
        if (typeof onOpenMonsterCreator === 'function') {
            onOpenMonsterCreator(campId)
            return
        }
        onNavigalas?.('current-monster', { monsterId: null, monster: null, campId })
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
                fetch('/api/monsters/templates', { headers }).catch(() => null),
            ]
            if (campId != null) {
                promises.push(fetch(`/api/camps/${campId}`, { headers }))
            }

            const [me, cmRes, mRes, tplRes, cRes] = await Promise.all(promises)
            const resolvedUser = me ?? currentUser
            if (me) setCurrentUser(me)

            if (cmRes.status === 401 || mRes.status === 401 || cRes?.status === 401) {
                onKilepes?.()
                return
            }

            if (!cmRes.ok) {
                const err = new Error('Error loading campaign monsters')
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

            const monstersList = mRes.ok ? kicsomagolLista(await mRes.json()) : []
            const activeUserId =
                resolvedUser?.id ?? jwtPayload?.userId ?? jwtPayload?.id ?? jwtPayload?.uid ?? null

            let templates = []
            if (tplRes && tplRes.ok) {
                templates = kicsomagolLista(await tplRes.json())
            } else {
                templates = monstersList.filter(
                    (m) => Boolean(m?.isTemplate) || String(getOwnerId(m)) === '1'
                )
            }

            const own = monstersList.filter((m) => {
                if (Boolean(m?.isTemplate)) return false
                const ownerId = getOwnerId(m)
                if (activeUserId != null && ownerId != null) {
                    return String(ownerId) === String(activeUserId)
                }
                return String(ownerId) !== '1'
            })

            setTemplateMonsters(templates)
            setOwnMonsters(own)

            if (cRes && cRes.ok) {
                const cData = await cRes.json()
                setCamp(cData?.camp ?? cData)
            }
        } catch (err) {
            kezeliHibat(err, 'Failed to load campaign monsters.')
        } finally {
            setTolt(false)
        }
    }

    useEffect(() => {
        setSelectedOptionKey('')
        setCount(1)
        setSiker('')
        betoltes()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token, campId])

    const selectedMonster = useMemo(() => {
        if (!selectedOptionKey) return null
        const [kind, idPart] = selectedOptionKey.split(':')
        if (!idPart) return null

        if (kind === 'tpl') {
            return templateMonsters.find((m) => String(m?.id) === String(idPart)) ?? null
        }
        if (kind === 'own') {
            return ownMonsters.find((m) => String(m?.id) === String(idPart)) ?? null
        }
        return null
    }, [selectedOptionKey, templateMonsters, ownMonsters])

    async function handleAddSelectedMonster(e) {
        e.preventDefault()
        setHiba('')
        setSiker('')

        if (campId == null) {
            setHiba('Missing campaign ID to add monster.')
            return
        }

        if (!selectedMonster || selectedMonster.id == null) {
            setHiba('Select a template or custom monster.')
            return
        }

        const times = Math.max(1, Math.min(50, Number(count) || 1))
        const hpVal = selectedMonster.maxHp ?? selectedMonster.hp
        const parsedHp =
            hpVal == null || String(hpVal).trim() === '' || Number.isNaN(Number(hpVal))
                ? null
                : Number(hpVal)

        const campMonsterPayload = {
            camp: Number(campId),
            monster: Number(selectedMonster.id),
            currentHp: parsedHp,
        }

        setKuldesTolt(true)
        try {
            for (let i = 0; i < times; i++) {
                const res = await fetch('/api/camp-monsters', {
                    method: 'POST',
                    headers,
                    body: JSON.stringify(campMonsterPayload),
                })

                if (res.status === 401) {
                    onKilepes?.()
                    return
                }

                if (!res.ok) {
                    const err = new Error('Error adding monster to campaign')
                    err.status = res.status
                    throw err
                }
            }

            const nev = selectedMonster.name || `Monster #${selectedMonster.id}`
            setSiker(
                times > 1
                    ? `"${nev}" added to campaign ${times} times.`
                    : `"${nev}" added to campaign.`
            )
            setCount(1)
            await betoltes()
        } catch (err) {
            kezeliHibat(err, 'Failed to add monster.')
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
                    ? 'Enter a positive number in the heal field.'
                    : 'Enter a positive number in the damage field.'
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
                const err = new Error('Error updating HP')
                err.status = res.status
                throw err
            }

            const nev = getCampMonsterName(item, linkedMonster)
            setSiker(
                mode === 'heal'
                    ? `"${nev}" healed (+${amount}), new HP: ${nextHp}`
                    : `"${nev}" took damage (-${amount}), new HP: ${nextHp}`
            )

            if (mode === 'heal') {
                setHealInputs((prev) => ({ ...prev, [key]: '' }))
            } else {
                setDamageInputs((prev) => ({ ...prev, [key]: '' }))
            }

            await betoltes()
        } catch (err) {
            kezeliHibat(err, 'Failed to update monster HP.')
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
                const err = new Error('Error removing monster')
                err.status = res.status
                throw err
            }

            setSiker(`"${getCampMonsterName(item)}" removed.`)
            setCampMonsters((prev) => prev.filter((m) => getCampMonsterId(m) !== id))
        } catch (err) {
            kezeliHibat(err, 'Failed to remove monster.')
        } finally {
            setKuldesTolt(false)
        }
    }

    const monsterLookup = useMemo(() => {
        const map = new Map()
        for (const m of [...templateMonsters, ...ownMonsters]) {
            if (m?.id != null) map.set(String(m.id), m)
        }
        return map
    }, [templateMonsters, ownMonsters])

    return (
        <div className="oldal">
            <div className="kartya">
                <h1>{camp?.name ? `${camp.name} – Monsters` : `Campaign #${campId ?? ''} – Monsters`}</h1>
                <div className="gombok">
                    <button type="button" onClick={onVissza}>
                        Back to Campaign
                    </button>
                    <button type="button" onClick={onKilepes}>
                        Logout
                    </button>
                </div>
            </div>

            {hiba && <p className="hiba">{hiba}</p>}
            {siker && <p>{siker}</p>}

            <div className="kartya">
                <h2>Add Monster to Campaign</h2>
                <form onSubmit={handleAddSelectedMonster} className="urlap">
                    <div>
                        <label htmlFor="campMonsterSelect">Monster (Template or Custom)</label>
                        <select
                            id="campMonsterSelect"
                            value={selectedOptionKey}
                            onChange={(e) => setSelectedOptionKey(e.target.value)}
                            disabled={kuldesTolt || tolt}
                        >
                            <option value="">-- Select a monster --</option>
                            {templateMonsters.length > 0 && (
                                <optgroup label="Templates">
                                    {templateMonsters.map((m) => (
                                        <option key={`tpl-${m.id}`} value={`tpl:${m.id}`}>
                                            {m.name}
                                            {m.dl != null && m.dl !== '' ? ` (DL ${m.dl})` : ''}
                                        </option>
                                    ))}
                                </optgroup>
                            )}
                            {ownMonsters.length > 0 && (
                                <optgroup label="Custom">
                                    {ownMonsters.map((m) => (
                                        <option key={`own-${m.id}`} value={`own:${m.id}`}>
                                            {m.name}
                                            {m.dl != null && m.dl !== '' ? ` (DL ${m.dl})` : ''}
                                        </option>
                                    ))}
                                </optgroup>
                            )}
                        </select>
                    </div>

                    <div>
                        <label htmlFor="campMonsterCount">Quantity</label>
                        <input
                            id="campMonsterCount"
                            type="number"
                            min={1}
                            max={50}
                            value={count}
                            onChange={(e) => setCount(e.target.value)}
                            disabled={kuldesTolt || tolt}
                        />
                    </div>

                    <div className="gombok">
                        <button type="submit" disabled={kuldesTolt || tolt || !selectedOptionKey}>
                            {kuldesTolt ? 'Adding...' : 'Add'}
                        </button>
                        <button type="button" onClick={handleGoToCreator} disabled={kuldesTolt}>
                            Monster Creator
                        </button>
                    </div>
                </form>
            </div>

            <div className="kartya">
                <h2>Campaign Monsters</h2>
                {tolt ? (
                    <p>Loading monsters...</p>
                ) : campMonsters.length === 0 ? (
                    <p>No monsters in this campaign yet.</p>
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
                                            <strong>Danger Level:</strong> {itemDl}
                                        </p>
                                    )}
                                    {itemType != null && (
                                        <p>
                                            <strong>Type:</strong> {itemType}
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
                                                aria-label={`Heal amount (${name})`}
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
                                                aria-label={`Damage amount (${name})`}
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
                                            Remove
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