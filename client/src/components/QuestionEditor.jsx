import Icon from './Icon'

let nextKey = 1
export function newQuestion() {
  return {
    key: nextKey++, text: '', timeLimitSec: 20,
    options: Array.from({ length: 4 }, () => ({ text: '', isCorrect: false })),
  }
}

export default function QuestionEditor({ question, number, change, remove }) {
  const { key, text, timeLimitSec, options } = question
  return <section className="panel grid gap-5">
    <div className="row">
      <h2>Question {number}</h2>
      {remove && <button className="back danger" type="button" onClick={remove}><Icon name="delete" size={17}/>Remove</button>}
    </div>
    <div className="grid gap-4 sm:grid-cols-[1fr_9rem]">
      <label>Question text<input required placeholder="What would you like to ask?" value={text}
        onChange={e => change({ text: e.target.value })}/></label>
      <label>Time limit (sec)<input type="number" required min="1" max="2147483647" value={timeLimitSec}
        onChange={e => change({ timeLimitSec: e.target.value })}/></label>
    </div>
    <fieldset>
      <legend>Answers · Select the correct option</legend>
      <div className="grid sm:grid-cols-2 gap-3 mt-3">
        {options.map((option, i) => {
          const letter = 'ABCD'[i]
          return <div key={i} className={'option-edit ' + (option.isCorrect ? 'correct' : '')}>
            <input type="radio" name={'answer-' + key} aria-label={'Mark ' + letter + ' correct'} required
              checked={option.isCorrect} onChange={() => change({
                options: options.map((o, j) => ({ ...o, isCorrect: j === i })),
              })}/>
            <input required aria-label={'Answer ' + letter} placeholder={'Option ' + letter} value={option.text}
              onChange={e => change({
                options: options.map((o, j) => j === i ? { ...o, text: e.target.value } : o),
              })}/>
          </div>
        })}
      </div>
    </fieldset>
  </section>
}
