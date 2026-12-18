# Stage 1 design

## Where a request goes

When a host saves a question, React sends JSON to Express. A **route** matches
the HTTP method and path. A **controller** reads the request, calls a **service**
and translates its result into an HTTP response. The service checks quiz rules
and uses Prisma to save the question and its options in one transaction.

Live events take a parallel path. A **socket handler** receives an event,
calls a service and broadcasts the result only to that room. Keeping HTTP and
Socket.IO details out of services lets both paths reuse the same rules.
Saved quizzes belong in PostgreSQL. Temporary room state will live in a
server-side Map keyed by room code.

## Data sketch

See [the Prisma schema](../server/prisma/schema.prisma) for the exact fields.

    Quiz.id  1 ─── many Question.quizId
    Question.id  1 ─── many Option.questionId

For example, quiz 7 can have questions 12 and 13. Both store quizId 7.
Options for question 12 store questionId 12. These foreign keys require
existing parents. Deleting question 12 also deletes its options and leaves
question 13 intact. Deleting quiz 7 cascades through both levels.

Each quiz has its own sequence of question positions starting at zero.
The database prevents duplicate positions within a quiz. The service will
require nonblank text, a positive integer timer and 2–4 options with exactly
one correct answer. A draft quiz can be empty. Starting a game requires at
least one question.

## Planned host API

| Method | Path | JSON request body | Success response |
| --- | --- | --- | --- |
| POST | `/api/quizzes` | `{"title":"Space"}` | 201 with the saved quiz |
| GET | `/api/quizzes` | None | 200 with an array of quizzes including questions |
| GET | `/api/quizzes/:id` | None | 200 with one quiz, ordered questions and options |
| POST | `/api/quizzes/:id/questions` | `{"text":"Which is a star?","timeLimitSec":20,"options":[{"text":"Sun","isCorrect":true},{"text":"Moon","isCorrect":false}]}` | 201 with the question, assigned position and options |
| DELETE | `/api/quizzes/:id` | None | 204 with no body |

`:id` is the quiz ID. The first four operations come from the roadmap.
DELETE is a proposed fifth operation to exercise cascading deletes.
Return 400 for invalid input and 404 for a missing quiz. Keep answer keys
restricted to the host. Never include isCorrect in a live question.

## Planned room transitions

```mermaid
stateDiagram-v2
    [*] --> LOBBY : create_room
    LOBBY --> QUESTION_ACTIVE : start_game
    QUESTION_ACTIVE --> QUESTION_RESULTS : time expires
    QUESTION_RESULTS --> QUESTION_ACTIVE : next_question when more remain
    QUESTION_RESULTS --> FINISHED : final results acknowledged
    LOBBY --> FINISHED : end_game
    QUESTION_ACTIVE --> FINISHED : end_game
    QUESTION_RESULTS --> FINISHED : end_game
    FINISHED --> [*]
```

The server verifies host controls. New players join in LOBBY. Only
QUESTION_ACTIVE accepts answers, once per player before the server deadline.
QUESTION_RESULTS locks answers and shows scores. FINISHED clears the timer
and freezes the final standings.
