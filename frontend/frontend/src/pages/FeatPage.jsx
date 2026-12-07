import { useEffect, useState } from 'react'
import './LocationPage.css'

function kicsomagolLista(adat) {
    if (Array.isArray(adat)) return adat
    if (Array.isArray(adat?.content)) return adat.content
    return []
}

function formatBonus(bonus) {
    const val = bonus?.value ?? 0
    const sign = val >= 0 ? `+${val}` : `${val}`
    const note = bonus?.note ? ` (${bonus.note})` : ''
    return `${bonus?.target ?? ''}: ${sign}${note}`
}

export default function FeatsPage({
                                      token,
                                      onNavigalas,
                                      onSelectFeat,
                                      onModositas,
                                      onNewFeat,
                                      onUjFeat,
                                      onVissza,
                                      onKilepes,
                                  }) {
    const [feats, setFeats] = useState([])
    const [search, setSearch] = useState('')
    const [tolt, setTolt] = useState(false)
    const [torlesFolyamatbanId, setTorlesFolyamatbanId] = useState(null)
    const [hiba, setHiba] = useState('')
    const [siker, setSiker] = useState('')

    function kezeliHibat(err, alapUzenet) {
        if (err?.status === 401) {
            onKilepes?.()
            return
        }
        if (err?.status === 403) {
            setHiba('You do not have permission for this action')
            return
        }
        setHiba(err?.message || alapUzenet)
    }

    async function betoltFeateket(query = search) {
        setTolt(true)
        setHiba('')
        try {
            const params = new URLSearchParams({ page: '0', size: '500' })
            if (query.trim()) {
                params.set('name', query.trim())
            }

            const res = await fetch(`/api/feats?${params.toString()}`, {
                method: 'GET',
                headers: token ? { Authorization: 'Bearer ' + token } : {},
            })

            if (res.status === 401) {
                onKilepes?.()
                return
            }

            if (!res.ok) {
                const err = new Error('Error loading feats')
                err.status = res.status
                throw err
            }

            const data = await res.json()
            const sajatVagyNemSablon = kicsomagolLista(data).filter((feat) => !feat?.isTemplate)
            setFeats(sajatVagyNemSablon)
        } catch (err) {
            kezeliHibat(err, 'Failed to load feats.')
        } finally {
            setTolt(false)
        }
    }

    useEffect(() => {
        betoltFeateket('')
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token])

    function handleNewClick() {
        if (typeof onNewFeat === 'function') {
            onNewFeat()
            return
        }
        if (typeof onUjFeat === 'function') {
            onUjFeat()
            return
        }
        onNavigalas?.('current-feat', { featId: null, feat: null })
    }

    function handleEditClick(feat) {
        if (typeof onModositas === 'function') {
            onModositas(feat)
            return
        }
        if (typeof onSelectFeat === 'function') {
            onSelectFeat(feat?.id ?? null, feat)
            return
        }
        onNavigalas?.('current-feat', { featId: feat?.id ?? null, feat })
    }

    async function handleDelete(feat) {
        const id = feat?.id
        if (id == null) return

        const nev = feat?.name || `Feat #${id}`
        if (!window.confirm(`Are you sure you want to delete "${nev}"?`)) {
            return
        }

        setHiba('')
        setSiker('')
        setTorlesFolyamatbanId(id)

        try {
            const res = await fetch(`/api/feats/${id}`, {
                method: 'DELETE',
                headers: token ? { Authorization: 'Bearer ' + token } : {},
            })

            if (res.status === 401) {
                onKilepes?.()
                return
            }

            if (!res.ok) {
                const err = new Error('Error deleting feat')
                err.status = res.status
                throw err
            }

            setFeats((elozo) => elozo.filter((item) => item?.id !== id))
            setSiker(`"${nev}" deleted.`)
        } catch (err) {
            kezeliHibat(err, 'Failed to delete feat.')
        } finally {
            setTorlesFolyamatbanId(null)
        }
    }

    function handleBackClick() {
        if (typeof onVissza === 'function') {
            onVissza()
            return
        }
        onNavigalas?.('home')
    }

    return (
        <div className="dnd-loc-oldal">
            <div className="dnd-loc-fejlec">
                <div>
                    <h1>Feats</h1>
                    <span className="dnd-loc-alcim">List of abilities and modifier bonuses</span>
                </div>

                <div className="dnd-loc-gombok">
                    <button type="button" onClick={handleNewClick}>
                        New Feat
                    </button>
                    <button type="button" onClick={handleBackClick}>
                        Back
                    </button>
                    {onKilepes && (
                        <button type="button" onClick={onKilepes}>
                            Logout
                        </button>
                    )}
                </div>
            </div>

            {hiba && <p className="dnd-loc-hiba">{hiba}</p>}
            {siker && <p className="dnd-loc-siker">{siker}</p>}

            <div className="dnd-loc-lap">
                <div style={{ marginBottom: '1rem' }}>
                    <input
                        type="text"
                        placeholder="Search by name..."
                        value={search}
                        onChange={(e) => {
                            const val = e.target.value
                            setSearch(val)
                            betoltFeateket(val)
                        }}
                    />
                </div>

                {tolt ? (
                    <p>Loading feats...</p>
                ) : feats.length === 0 ? (
                    <p>No feats to display yet.</p>
                ) : (
                    <div className="dnd-loc-racs">
                        {feats.map((feat, idx) => {
                            const id = feat?.id
                            const torlesFolyamatban = id != null && torlesFolyamatbanId === id
                            const bonuses = Array.isArray(feat?.bonuses) ? feat.bonuses : []

                            return (
                                <div key={id ?? idx} className="dnd-loc-kartya">
                                    <div>
                                        <h2 className="dnd-loc-kartya-cim">{feat?.name || `Feat #${id}`}</h2>
                                        <span className="dnd-loc-kartya-meta">
                                            {id != null ? `ID: #${id}` : ''}
                                            {feat?.minLevel != null ? ` • Min. LVL ${feat.minLevel}` : ''}
                                        </span>
                                    </div>

                                    {feat?.description ? (
                                        <p className="dnd-loc-kartya-leiras">{feat.description}</p>
                                    ) : (
                                        <p className="dnd-loc-kartya-leiras dnd-loc-kartya-ures">
                                            No description provided.
                                        </p>
                                    )}

                                    {bonuses.length > 0 && (
                                        <ul style={{ margin: '0.5rem 0', paddingLeft: '1.1rem' }}>
                                            {bonuses.map((b, bIdx) => (
                                                <li key={bIdx}>{formatBonus(b)}</li>
                                            ))}
                                        </ul>
                                    )}

                                    <div className="dnd-loc-gombok dnd-loc-kartya-gombok">
                                        <button
                                            type="button"
                                            disabled={id == null || torlesFolyamatban}
                                            onClick={() => handleEditClick(feat)}
                                        >
                                            Edit
                                        </button>
                                        <button
                                            type="button"
                                            disabled={id == null || torlesFolyamatban}
                                            onClick={() => handleDelete(feat)}
                                        >
                                            {torlesFolyamatban ? 'Deleting...' : 'Delete'}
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