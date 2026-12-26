// create_room -> {ok:true, roomCode, sessionToken}; join_room -> {ok:true, roomCode, playerId}
// room_session delivers the private token before the join acknowledgement.
// reconnect_room uses Socket.IO handshake credentials and sends room_state to the caller only.
// lobby_update -> {players:[{playerId,nickname,score,connected}],hostConnected,answeredCount}
// question_start -> {questionIndex,totalQuestions,text,options:[{id,text}],questionEndsAt,serverNow}
// leaderboard_update -> [{playerId,nickname,score}] once per accepted answer
// question_results -> {correctOptionId,leaderboard}; game_over -> {leaderboard}
// Game commands acknowledge {ok:true} or {ok:false,error}. Times are Unix milliseconds.
export const phases = {
  lobby: 'LOBBY', active: 'QUESTION_ACTIVE', results: 'QUESTION_RESULTS', finished: 'FINISHED',
}
export const answerEvent = 'submit_answer'
export const events = {
  session: 'room_session',
  lobby: 'lobby_update',
  question: 'question_start',
  leaderboard: 'leaderboard_update',
  results: 'question_results',
  finished: 'game_over',
  state: 'room_state',
  create: quizId => ['create_room', { quizId }],
  join: (roomCode, nickname) => ['join_room', { roomCode, nickname }],
  rejoin: ({ roomCode, playerId }) => ['reconnect_room', { roomCode, playerId }],
  start: roomCode => ['start_game', { roomCode }],
  next: roomCode => ['next_question', { roomCode }],
  end: roomCode => ['end_game', { roomCode }],
  answer: (roomCode, optionId) => [answerEvent, { roomCode, optionId }],
}

export const roomUpdates = [events.state, events.lobby, events.question,
  events.leaderboard, events.results, events.finished]
