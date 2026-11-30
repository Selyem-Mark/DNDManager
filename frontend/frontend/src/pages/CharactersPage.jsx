import { useEffect, useState } from 'react'
import {
    createCharacter,
    deleteCharacterById,
    getCharacters,
    getCurrentUser,
} from '../api.js'

function kicsomagolLista(adat) {
    if (Array.isArray(adat)) return adat
    if (Array.isArray(adat?.content)) return adat.content
    return []
}

export default function CharactersPage({ token, onKilepes, onVissza }) {
    const [currentUser, setCurrentUser] = useState(null)
    const [characters, setCharacters] = useState([])

    const [name, setName] = useState('')
    const [race, setRace] = useState('')
    const [lvl, setLvl] = useState(1)
    const [maxHp, setMaxHp] = useState(10)
    const [ac, setAc] = useState(10)

    const [tolt, setTolt] = useState(false)
    const [mentesFolyamatban, setMentesFolyamatban] = useState(false)
    const [hiba, setHiba] = useState('')

    function kezeliAuthVagyHiba(err, alapertelmezettUzenet) {
        if (err?.status === 401) {
            onKilepes()
            return
        }
        if (err?.status === 403) {
            setHiba('Nincs jogosultságod ehhez a művelethez (403 Forbidden).')
            return
        }
        setHiba(err?.message || alapertelmezettUzenet)
    }

    async function adatokBetoltese() {
        setTolt(true)
        setHiba('')
        try {
            const [me, list] = await Promise.all([
                getCurrentUser(token),
                getCharacters(token),
            ])
            setCurrentUser(me)
            setCharacters(kicsomagolLista(list))
        } catch (err) {
            kezeliAuthVagyHiba(err, 'Nem sikerült betölteni az adatokat.')
        } finally {
            setTolt(false)
        }
    }

    useEffect(() => {
        adatokBetoltese()
    }, [token])

    async function karakterLetrehozas(e) {
        e.preventDefault()
        setHiba('')

        if (!currentUser?.id) {
            setHiba('Nem sikerült azonosítani a bejelentkezett felhasználót.')
            return
        }

        const parsedMaxHp = Number(maxHp)
        const payload = {
            name: name.trim(),
            race: race.trim(),
            lvl: Number(lvl),
            currentHp: parsedMaxHp,
            maxHp: parsedMaxHp,
            ac: Number(ac),
            user: currentUser.id,
        }

        setMentesFolyamatban(true)
        try {
            const ujKarakter = await createCharacter(token, payload)
            setName('')
            setRace('')
            setLvl(1)
            setMaxHp(10)
            setAc(10)

            const kimenet = ujKarakter?.character ?? ujKarakter
            if (kimenet && kimenet.id != null) {
                setCharacters((elozo) => [...elozo, kimenet])
            } else {
                await adatokBetoltese()
            }
        } catch (err) {
            kezeliAuthVagyHiba(err, 'Nem sikerült létrehozni a karaktert.')
        } finally {
            setMentesFolyamatban(false)
        }
    }

    async function karakterTorles(id) {
        setHiba('')
        try {
            await deleteCharacterById(token, id)
            setCharacters((elozo) => elozo.filter((karakter) => karakter.id !== id))
        } catch (err) {
            kezeliAuthVagyHiba(err, 'Nem sikerült törölni a karaktert.')
        }
    }

    return (
        <div className="oldal">
            <div className="kartya">
                <h1>Karakterek</h1>
                {currentUser && (
                    <p>
                        Bejelentkezve: <strong>{currentUser.username}</strong> (ID: {currentUser.id}
                        {currentUser.type ? `, típus: ${currentUser.type}` : ''})
                    </p>
                )}
                <button type="button" onClick={onKilepes}>
                    Kilépés
                </button>
            </div>

            <form className="kartya" onSubmit={karakterLetrehozas}>
                <h2>Új karakter létrehozása</h2>

                <label>
                    Név
                    <input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                    />
                </label>

                <label>
                    Faj
                    <input
                        value={race}
                        onChange={(e) => setRace(e.target.value)}
                        required
                    />
                </label>

                <label>
                    Szint
                    <input
                        type="number"
                        min="1"
                        value={lvl}
                        onChange={(e) => setLvl(e.target.value)}
                        required
                    />
                </label>

                <label>
                    Max HP
                    <input
                        type="number"
                        min="1"
                        value={maxHp}
                        onChange={(e) => setMaxHp(e.target.value)}
                        required
                    />
                </label>

                <label>
                    AC
                    <input
                        type="number"
                        min="1"
                        value={ac}
                        onChange={(e) => setAc(e.target.value)}
                        required
                    />
                </label>
                <button type="button" onClick={onVissza}>
                    Vissza
                </button>

                <button type="submit" disabled={mentesFolyamatban || tolt}>
                    {mentesFolyamatban ? 'Mentés...' : 'Létrehozás'}
                </button>
            </form>

            {hiba && <p className="hiba">{hiba}</p>}

            {tolt ? (
                <p className="kartya">Karakterek betöltése...</p>
            ) : characters.length === 0 ? (
                <p className="kartya">Még nincs megjeleníthető karakter.</p>
            ) : (
                <div className="lista">
                    {characters.map((karakter) => (
                        <div className="kartya" key={karakter.id}>
                            <h3>{karakter.name}</h3>
                            <p>
                                Faj: {karakter.race} | Szint: {karakter.lvl}
                            </p>
                            <p>
                                HP: {karakter.currentHp ?? karakter.maxHp}/{karakter.maxHp} | AC: {karakter.ac}
                            </p>
                            {karakter.userId != null && <p>Tulajdonos ID: {karakter.userId}</p>}
                            <button type="button" onClick={() => karakterTorles(karakter.id)}>
                                Törlés
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}