import { useEffect, useState } from 'react'
import { getCurrentUser } from '../api.js'

export default function HomePage({ token, onNavigalas, onKilepes }) {
    const [currentUser, setCurrentUser] = useState(null)

    useEffect(() => {
        let aktiv = true
        getCurrentUser(token)
            .then((me) => {
                if (aktiv) setCurrentUser(me)
            })
            .catch(() => {})
        return () => {
            aktiv = false
        }
    }, [token])

    function ugras(celOldal) {
        onNavigalas?.(celOldal)
    }

    return (
        <div className="oldal">
            <div className="kartya">
                <h1>DNDManager</h1>
                {currentUser && (
                    <p>
                        Bejelentkezve: <strong>{currentUser.username}</strong> (#{currentUser.id} –{' '}
                        {currentUser.type})
                    </p>
                )}

                <p style={{ lineHeight: 1.55 }}>
                    Üdvözöl a <strong>DNDManager</strong>! Ezen a felületen kezelheted a kampányaidat,
                    a karaktereidet, a szörnyeidet és a helyszíneidet egy helyen.
                </p>

                <ul style={{ lineHeight: 1.6, paddingLeft: '1.25rem', margin: '0.75rem 0 1.25rem' }}>
                    <li>
                        <strong>Kampányok (Camp):</strong> Kampányok létrehozása, megnyitása és
                        szerkesztése, valamint a kampányhoz tartozó karakterek, szörnyek és
                        helyszínek kezelése.
                    </li>
                    <li>
                        <strong>Karakterek:</strong> Saját karaktereid böngészése, létrehozása és
                        módosítása.
                    </li>
                    <li>
                        <strong>Szörnyek:</strong> Szörnyek és ellenfelek kezelése a kalandokhoz.
                    </li>
                    <li>
                        <strong>Helyszínek:</strong> Saját helyszínek létrehozása és szerkesztése,
                        sablon helyszínekből való gyors kitöltéssel, valamint DM jegyzetek
                        vezetésével.
                    </li>
                </ul>
            </div>
        </div>
    )
}