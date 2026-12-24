import { randomInt, randomUUID } from 'node:crypto'

const rooms = new Map()
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'

export function getRoom(roomCode) {
    return rooms.get(roomCode)
}

export function createRoom(quizId, hostSocketId) {
    let roomCode
    do {
        roomCode = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join('')
    } while (rooms.has(roomCode))

    const room = {
        roomCode, quizId, hostSocketId, status: 'LOBBY', players: [],
        questions: [],
        currentQuestionIndex: -1,
        questionEndsAt: null,
        timerHandle: null,
        answeredPlayerIds: new Set(),
    }
    rooms.set(roomCode, room)
    return room
}

export function joinRoom(code, name, socketId) {
    const roomCode = typeof code === 'string' ? code.trim().toUpperCase() : ''
    const nickname = typeof name === 'string' ? name.trim() : ''
    const room = rooms.get(roomCode)
    if (!room) return { error: 'Room not found' }
    if (room.status !== 'LOBBY') return { error: 'Room is no longer accepting players' }
    if (!nickname) return { error: 'Nickname is required' }
    if (room.players.some(p => p.nickname.toLowerCase() === nickname.toLowerCase())) {
        return { error: 'Nickname already taken' }
    }

    room.players.push({ id: randomUUID(), nickname, socketId, score: 0 })
    return { room }
}

export function leaveRoom(roomCode, socketId) {
    const room = rooms.get(roomCode)
    if (!room) return
    if (room.hostSocketId === socketId) {
        clearTimeout(room.timerHandle)
        room.timerHandle = null
        rooms.delete(roomCode)
        return { closed: true }
    }
    room.players = room.players.filter(p => p.socketId !== socketId)
    return { room }
}
