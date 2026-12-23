import express from 'express'
import healthRoutes from './routes/health.js'
import infoRoute from './routes/info.js'
import quizRoutes from './routes/quiz.js'
const app = express()
const port = Number(process.env.PORT || 3000)

app.use(express.json())
app.use('/api', healthRoutes)
app.use('/api', infoRoute)
app.use('/api', quizRoutes)
app.listen(port, '127.0.0.1', () => {
  console.log(`Quiz API running at http://127.0.0.1:${port}`)
})


