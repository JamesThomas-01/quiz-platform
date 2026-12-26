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
        roomCode, quizId, hostSocketId, hostToken: randomUUID(), status: 'LOBBY', players: [],
        cleanupTimer: null,
        lobbyReturns: new Map(),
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

    const player = {
        playerId: randomUUID(), sessionToken: randomUUID(), nickname, socketId,
        connected: true, score: 0, selectedOptionId: null, pointsEarned: 0,
    }
    clearTimeout(room.cleanupTimer)
    room.cleanupTimer = null
    room.players.push(player)
    return { room, player }
}

export function restoreSession(payload, socketId) {
    const { roomCode, playerId, sessionToken, role } = payload ?? {}
    const room = rooms.get(roomCode)
    if (!room || !sessionToken) return { error: 'Invalid or expired session' }
    let previousSocketId
    let player
    if (role === 'host' && sessionToken === room.hostToken) {
        previousSocketId = room.hostSocketId
        room.hostSocketId = socketId
    } else {
        const returning = room.lobbyReturns.get(playerId)
        player = returning?.player ?? room.players.find(p => p.playerId === playerId)
        if (role !== 'player' || !player || player.sessionToken !== sessionToken) {
            return { error: 'Invalid or expired session' }
        }
        if (returning) {
            room.lobbyReturns.delete(playerId)
            if (room.status !== 'LOBBY' || room.players.some(p =>
                p.nickname.toLowerCase() === player.nickname.toLowerCase())) {
                return { error: 'Lobby closed or nickname already taken' }
            }
            room.players.push(player)
        }
        previousSocketId = player.socketId
        player.socketId = socketId
        player.connected = true
    }
    clearTimeout(room.cleanupTimer)
    room.cleanupTimer = null
    return { room, player, previousSocketId }
}

export function leaveRoom(roomCode, socketId) {
    const room = rooms.get(roomCode)
    if (!room) return
    if (room.hostSocketId === socketId) {
        room.hostSocketId = null
    } else {
        const player = room.players.find(p => p.socketId === socketId)
        if (!player) return
        player.connected = false
        player.socketId = null
        if (room.status === 'LOBBY') {
            // Remove the seat immediately but allow a tab refresh to reclaim it.
            room.players.splice(room.players.indexOf(player), 1)
            const entry = { player }
            room.lobbyReturns.set(player.playerId, entry)
            setTimeout(() => {
                if (room.lobbyReturns.get(player.playerId) === entry) room.lobbyReturns.delete(player.playerId)
            }, 30000).unref()
        }
    }
    if (!room.hostSocketId && !room.players.some(p => p.connected)) {
        room.cleanupTimer = setTimeout(() => {
            clearTimeout(room.timerHandle)
            rooms.delete(roomCode)
        }, 30 * 60 * 1000)
        room.cleanupTimer.unref()
    }
    return { room }
}
