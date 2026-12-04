import { useEffect, useState } from 'react'
import { getCurrentUser } from '../api.js'
import './CharacterPage.css'

function kicsomagolLista(adat) {
    if (Array.isArray(adat)) return adat
    if (Array.isArray(adat?.content)) return adat.content
    return []
}

export default function CampCharactersPage({ token, campId, onVissza, onKilepes }) {
    const [currentUser, setCurrentUser] = useState(null)
    const [camp, setCamp] = useState(null)
    const [campKarakterek, setCampKarakterek] = useState([])
    const [elerhetoKarakterek, setElerhetoKarakterek] = useState([])

    const [kivalasztottCharId, setKivalasztottCharId] = useState('')
    const [meghivasFolyamatban, setMeghivasFolyamatban] = useState(false)

    const [tolt, setTolt] = useState(false)
    const [hiba, setHiba] = useState('')
    const [uzenet, setUzenet] = useState('')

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
            const me = await getCurrentUser(token)
            setCurrentUser(me)
        } catch (_) {
            // Nem kritikus, ha a fejléc user adatai nem jönnek le
        }

        if (campId == null) {
            setHiba('Nincs kiválasztott camp.')
            setTolt(false)
            return
        }

        try {
            const headers = { Authorization: 'Bearer ' + token }

            const [campRes, ccRes, charRes] = await Promise.all([
                fetch(`/api/camps/${campId}`, { headers }),
                fetch('/api/camp-characters?page=0&size=200', { headers }),
                fetch('/api/characters?page=0&size=200', { headers }),
            ])

            if (!campRes.ok) {
                const err = new Error(
                    `Hiba a camp betöltésekor`
                )
                err.status = campRes.status
                throw err
            }

            if (!ccRes.ok) {
                const err = new Error(
                    `Hiba a kampánykarakterek betöltésekor`
                )
                err.status = ccRes.status
                throw err
            }

            const campData = await campRes.json()
            const ccData = await ccRes.json()
            const charData = charRes.ok ? await charRes.json() : []

            setCamp(campData?.camp ?? campData)

            const allLinks = kicsomagolLista(ccData)
            const allChars = kicsomagolLista(charData)

            const charMap = new Map()
            for (const c of allChars) {
                if (c?.id != null) {
                    charMap.set(String(c.id), c)
                }
            }

            const szurt = allLinks
                .filter((link) => {
                    const linkCampId = link.camp ?? link.campId ?? link.camp?.id
                    return String(linkCampId) === String(campId)
                })
                .map((link) => {
                    const charId = link.character ?? link.characterId ?? link.character?.id
                    const charObj =
                        (typeof link.character === 'object' && link.character) ||
                        charMap.get(String(charId)) ||
                        {}

                    return {
                        id: link.id,
                        status: link.status || 'INVITED',
                        joined: link.joined || null,
                        characterId: charId,
                        name: link.characterName ?? charObj.name ?? `Karakter #${charId}`,
                        race: charObj.race ?? '-',
                        lvl: charObj.lvl ?? '-',
                        currentHp: charObj.currentHp ?? charObj.maxHp ?? '-',
                        maxHp: charObj.maxHp ?? '-',
                        ac: charObj.ac ?? '-',
                        ownerId:
                            charObj.userId ??
                            charObj.ownerId ??
                            charObj.user?.id ??
                            charObj.owner?.id ??
                            (typeof charObj.user === 'number' || typeof charObj.user === 'string'
                                ? charObj.user
                                : null),
                    }
                })

            setCampKarakterek(szurt)

            const marBenneVanIds = new Set(
                szurt
                    .map((item) => item.characterId)
                    .filter((id) => id != null)
                    .map((id) => String(id))
            )

            const szabadKarakterek = allChars.filter(
                (c) => c?.id != null && !marBenneVanIds.has(String(c.id))
            )
            setElerhetoKarakterek(szabadKarakterek)
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült betölteni a kampány karaktereit.')
        } finally {
            setTolt(false)
        }
    }

    async function meghivKaraktert(e) {
        e.preventDefault()
        setHiba('')
        setUzenet('')

        if (campId == null) {
            setHiba('Nincs kiválasztott camp.')
            return
        }
        if (!kivalasztottCharId) {
            setHiba('Válassz ki egy karaktert a meghíváshoz.')
            return
        }

        const payload = {
            camp: Number(campId),
            character: Number(kivalasztottCharId),
            status: 'INVITED',
        }

        setMeghivasFolyamatban(true)
        try {
            const res = await fetch('/api/camp-characters', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: 'Bearer ' + token,
                },
                body: JSON.stringify(payload),
            })

            if (!res.ok) {
                const err = new Error(
                    `Hiba a karakter meghívásakor`
                )
                err.status = res.status
                throw err
            }

            const kivalasztottObj = elerhetoKarakterek.find(
                (c) => String(c.id) === String(kivalasztottCharId)
            )
            setUzenet(
                `"${kivalasztottObj?.name ?? `Karakter #${kivalasztottCharId}`}" meghívva a campbe.`
            )
            setKivalasztottCharId('')
            await betoltes()
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült meghívni a karaktert.')
        } finally {
            setMeghivasFolyamatban(false)
        }
    }

    async function eltavolit(linkId, charName) {
        setHiba('')
        setUzenet('')
        try {
            const res = await fetch(`/api/camp-characters/${linkId}`, {
                method: 'DELETE',
                headers: { Authorization: 'Bearer ' + token },
            })

            if (!res.ok) {
                const err = new Error(
                    `Hiba az eltávolításkor`
                )
                err.status = res.status
                throw err
            }

            setUzenet(`"${charName}" eltávolítva a campből.`)
            await betoltes()
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült eltávolítani a karaktert.')
        }
    }

    useEffect(() => {
        setKivalasztottCharId('')
        setUzenet('')
        betoltes()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token, campId])

    return (
        <div className="oldal">
            <div className="kartya">
                <h1>
                    Kampánykarakterek – {camp?.name ? camp.name : `Camp #${campId ?? ''}`}
                </h1>
                {currentUser && (
                    <p>
                        Bejelentkezve: <strong>{currentUser.username}</strong> (#{currentUser.id} –{' '}
                        {currentUser.type})
                    </p>
                )}
                <div className="gombok">
                    <button type="button" onClick={onVissza}>
                        Vissza a camphez
                    </button>
                    <button type="button" onClick={onKilepes}>
                        Kilépés
                    </button>
                </div>
            </div>

            {hiba && <p className="hiba">{hiba}</p>}
            {uzenet && <p>{uzenet}</p>}

            <div className="kartya">
                <h2>Karakter meghívása a campbe</h2>
                <form onSubmit={meghivKaraktert} className="urlap">
                    <div>
                        <label htmlFor="inviteCharacterSelect">Karakter kiválasztása</label>
                        <select
                            id="inviteCharacterSelect"
                            value={kivalasztottCharId}
                            onChange={(e) => setKivalasztottCharId(e.target.value)}
                            disabled={meghivasFolyamatban || tolt}
                        >
                            <option value="">-- Válassz karaktert --</option>
                            {elerhetoKarakterek.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name} ({c.race || 'ismeretlen faj'}, {c.lvl ?? 1} lvl)
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="gombok">
                        <button
                            type="submit"
                            disabled={meghivasFolyamatban || tolt || !kivalasztottCharId}
                        >
                            {meghivasFolyamatban ? 'Meghívás...' : 'Karakter meghívása'}
                        </button>
                    </div>
                </form>
            </div>

            {tolt ? (
                <p className="kartya">Karakterek betöltése...</p>
            ) : campKarakterek.length === 0 ? (
                <p className="kartya">Ehhez a camphez még nincs karakter rendelve vagy meghívva.</p>
            ) : (
                <div
                    className="lista"
                    style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '16px',
                        alignItems: 'stretch',
                    }}
                >
                    {campKarakterek.map((karakter) => (
                        <div
                            className="kartya"
                            key={karakter.id}
                            style={{
                                flex: '1 1 240px',
                                maxWidth: '320px',
                                margin: 0,
                            }}
                        >
                            <h3>{karakter.name}</h3>
                            <p>
                                <strong>Állapot:</strong> {karakter.status}
                            </p>
                            <p>
                                <strong>Faj:</strong> {karakter.race} | <strong>Szint:</strong>{' '}
                                {karakter.lvl}
                            </p>
                            <p>
                                <strong>HP:</strong> {karakter.currentHp}/{karakter.maxHp} |{' '}
                                <strong>AC:</strong> {karakter.ac}
                            </p>
                            {karakter.joined && (
                                <p>
                                    <strong>Csatlakozott:</strong> {karakter.joined}
                                </p>
                            )}
                            {karakter.ownerId != null && (
                                <p>
                                    <strong>Tulajdonos ID:</strong> {karakter.ownerId}
                                </p>
                            )}
                            <button
                                type="button"
                                onClick={() => eltavolit(karakter.id, karakter.name)}
                            >
                                Eltávolítás
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}