import express from 'express'
import { createServer } from 'node:http'
import { Server } from 'socket.io'
import { registerRoomHandlers } from './sockets/roomHandlers.js'
import healthRoutes from './routes/health.js'
import infoRoute from './routes/info.js'
import quizRoutes from './routes/quiz.js'
const app = express()
const port = Number(process.env.PORT || 3000)

app.use(express.json())
app.use('/api', healthRoutes)
app.use('/api', infoRoute)
app.use('/api', quizRoutes)
const server = createServer(app)
const io = new Server(server)
io.on('connection', socket => registerRoomHandlers(io, socket))

server.listen(port, '127.0.0.1', () => {
  console.log(`Quiz API and live rooms running at http://127.0.0.1:${server.address().port}`)
})


