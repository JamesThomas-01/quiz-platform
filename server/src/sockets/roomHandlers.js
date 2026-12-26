import prisma from '../../lib/prisma.js'
import { createRoom, joinRoom, leaveRoom, restoreSession } from './roomStore.js'
import { buildRoomState, publicLobby } from '../utils/roomState.js'
import { endIfEveryoneAnswered, registerGameHandlers } from './gameHandlers.js'

export function registerRoomHandlers(io, socket) {
    registerGameHandlers(io, socket)

    function updateLobby(room) {
        io.to(room.roomCode).emit('lobby_update', publicLobby(room))
    }

    socket.on('create_room', async (payload, ack) => {
        if (typeof ack !== 'function') return
        const quizId = payload?.quizId
        if (!Number.isInteger(quizId) || quizId < 1 || quizId > 2147483647) {
            return ack({ ok: false, error: 'Invalid quiz ID' })
        }
        if (socket.data.roomCode) return ack({ ok: false, error: 'Already in a room' })

        try {
            const quiz = await prisma.quiz.findUnique({ where: { id: quizId }, select: { id: true } })
            if (!quiz) return ack({ ok: false, error: 'Quiz not found' })
            // The lookup may have overlapped another request or a disconnect.
            if (!socket.connected) return
            if (socket.data.roomCode) return ack({ ok: false, error: 'Already in a room' })
            const { roomCode, hostToken } = createRoom(quizId, socket.id)
            socket.data.roomCode = roomCode
            socket.join(roomCode)
            ack({ ok: true, roomCode, sessionToken: hostToken })
        } catch (error) {
            console.error('Room creation failed', error)
            ack({ ok: false, error: 'Could not create room' })
        }
    })

    socket.on('join_room', (payload, ack) => {
        if (typeof ack !== 'function') return
        if (socket.data.roomCode) return ack({ ok: false, error: 'Already in a room' })
        const { room, player, error } = joinRoom(payload?.roomCode, payload?.nickname, socket.id)
        if (error) return ack({ ok: false, error })

        const { roomCode } = room
        socket.data.roomCode = roomCode
        socket.data.playerId = player.playerId
        socket.join(roomCode)
        // Keep the private credential separate from the public player ID.
        socket.emit('room_session', { sessionToken: player.sessionToken, ...publicLobby(room) })
        ack({ ok: true, roomCode, playerId: player.playerId })
        updateLobby(room)
    })

    socket.on('reconnect_room', (payload, ack) => {
        const reply = typeof ack === 'function' ? ack : () => {}
        if (socket.data.roomCode) return reply({ ok: false, error: 'Already in a room' })
        const { roomCode, playerId } = payload ?? {}
        const { sessionToken, role } = socket.handshake.auth
        const { room, player, previousSocketId, error } = restoreSession(
            { roomCode, playerId, sessionToken, role }, socket.id
        )
        if (error) return reply({ ok: false, code: 'INVALID_SESSION', error })

        // Replace the old connection before its delayed disconnect can mark us offline.
        if (previousSocketId) io.sockets.sockets.get(previousSocketId)?.disconnect(true)
        socket.data.roomCode = room.roomCode
        socket.data.playerId = player?.playerId
        socket.join(room.roomCode)
        socket.emit('room_state', buildRoomState(room, player?.playerId))
        reply({ ok: true })
        updateLobby(room)
    })

    socket.on('disconnect', () => {
        const { roomCode } = socket.data
        if (!roomCode) return
        const result = leaveRoom(roomCode, socket.id)
        if (result?.room) {
            updateLobby(result.room)
            endIfEveryoneAnswered(io, result.room)
        }
    })
}
