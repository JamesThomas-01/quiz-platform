import prisma from '../../lib/prisma.js'
import { createRoom, joinRoom, leaveRoom } from './roomStore.js'
import { endIfEveryoneAnswered, registerGameHandlers } from './gameHandlers.js'

export function registerRoomHandlers(io, socket) {
    registerGameHandlers(io, socket)

    function updateLobby(room) {
        const update = { players: room.players }
        if (room.status === 'QUESTION_ACTIVE') {
            update.answeredCount = room.players.filter(p => room.answeredPlayerIds.has(p.id)).length
        }
        io.to(room.roomCode).emit('lobby_update', update)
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
            const { roomCode } = createRoom(quizId, socket.id)
            socket.data.roomCode = roomCode
            socket.join(roomCode)
            ack({ ok: true, roomCode })
        } catch (error) {
            console.error('Room creation failed', error)
            ack({ ok: false, error: 'Could not create room' })
        }
    })

    socket.on('join_room', (payload, ack) => {
        if (typeof ack !== 'function') return
        if (socket.data.roomCode) return ack({ ok: false, error: 'Already in a room' })
        const { room, error } = joinRoom(payload?.roomCode, payload?.nickname, socket.id)
        if (error) return ack({ ok: false, error })

        const { roomCode, quizId, status, players } = room
        socket.data.roomCode = roomCode
        socket.join(roomCode)
        ack({ ok: true, room: { roomCode, quizId, status, players } })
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
        if (result?.closed) io.in(roomCode).disconnectSockets(true)
    })
}
