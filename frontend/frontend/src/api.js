export async function login(username, password) {
    const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
    })

    if (!response.ok) {
        throw new Error('Hibás felhasználónév vagy jelszó')
    }

    return await response.text()
}

export async function register(payload) {
    const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    })

    if (!response.ok) {
        throw new Error('Sikertelen regisztráció (státusz: ' + response.status + ')')
    }

    return await response.text()
}

export async function getCharacters(token) {
    const response = await fetch('/api/characters', {
        headers: { Authorization: 'Bearer ' + token },
    })

    if (!response.ok) {
        const err = new Error('Hiba: ' + response.status)
        err.status = response.status
        throw err
    }

    return await response.json()
}

export async function createCharacter(token, characterData) {
    const response = await fetch('/api/characters', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ' + token,
        },
        body: JSON.stringify(characterData),
    })

    if (!response.ok) {
        const err = new Error('Hiba létrehozáskor: ' + response.status)
        err.status = response.status
        throw err
    }

    return await response.json()
}

export async function deleteCharacterById(token, id) {
    const response = await fetch(`/api/characters/${id}`, {
        method: 'DELETE',
        headers: { Authorization: 'Bearer ' + token },
    })

    if (!response.ok) {
        const err = new Error('Hiba törléskor: ' + response.status)
        err.status = response.status
        throw err
    }
}
export async function getCurrentUser(token) {
    const response = await fetch('/api/users/me', {
        headers: { Authorization: 'Bearer ' + token },
    })

    if (!response.ok) {
        const err = new Error('Hiba a felhasználó lekérésekor: ' + response.status)
        err.status = response.status
        throw err
    }

    return await response.json()
}