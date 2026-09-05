import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, CheckCircle2, ChevronRight, Clock3 } from 'lucide-react'

export default function InterviewRoom({ sessionId, questions, onExit }) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [secondsRemaining, setSecondsRemaining] = useState(60)
  const [answerText, setAnswerText] = useState('')
  const answerTextRef = useRef('')
  const [answers, setAnswers] = useState([])
  const [isComplete, setIsComplete] = useState(false)

  const currentQuestion = questions[currentIndex]
  const isLastQuestion = currentIndex === questions.length - 1

  const advanceQuestion = useCallback(() => {
    setAnswers((currentAnswers) => [
      ...currentAnswers.filter((answer) => answer.questionId !== currentQuestion.id),
      { questionId: currentQuestion.id, text: answerTextRef.current },
    ])

    if (isLastQuestion) {
      setIsComplete(true)
      return
    }

    setCurrentIndex((index) => index + 1)
    answerTextRef.current = ''
    setAnswerText('')
    setSecondsRemaining(60)
  }, [currentQuestion.id, isLastQuestion])

  useEffect(() => {
    if (isComplete) return undefined

    const timer = window.setInterval(() => {
      setSecondsRemaining((remaining) => {
        if (remaining <= 1) {
          window.clearInterval(timer)
          advanceQuestion()
          return 0
        }
        return remaining - 1
      })
    }, 1000)

    return () => window.clearInterval(timer)
  }, [advanceQuestion, currentIndex, isComplete])

  if (isComplete) {
    return (
      <main className="interview-room">
        <section className="interview-complete panel" aria-labelledby="interview-complete-title">
          <CheckCircle2 size={42} className="interview-complete-icon" />
          <span className="eyebrow">Session complete</span>
          <h1 id="interview-complete-title">Nice work. Your interview is complete.</h1>
          <p>You answered {answers.length} of {questions.length} questions. Your responses are kept in this session for now.</p>
          <button className="primary-button" type="button" onClick={onExit}>Return to dashboard <ArrowLeft size={16} /></button>
        </section>
      </main>
    )
  }

  return (
    <main className="interview-room">
      <header className="interview-room-header">
        <button className="quiet-button" type="button" onClick={onExit}><ArrowLeft size={16} /> Exit interview</button>
        <span className="interview-session-label">Session {sessionId.slice(0, 8)}</span>
      </header>
      <section className="interview-card panel" aria-labelledby="question-title">
        <div className="interview-progress-row">
          <span className="eyebrow">Question {currentIndex + 1} of {questions.length}</span>
          <span className={`interview-timer ${secondsRemaining <= 10 ? 'urgent' : ''}`}><Clock3 size={16} /> {secondsRemaining}s</span>
        </div>
        <div className="interview-progress-track" aria-hidden="true"><span style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }} /></div>
        <span className="interview-category">{currentQuestion.category}</span>
        <h1 id="question-title">{currentQuestion.text}</h1>
        <label className="interview-answer-label" htmlFor="interview-answer">Your answer</label>
        <textarea id="interview-answer" value={answerText} onChange={(event) => { answerTextRef.current = event.target.value; setAnswerText(event.target.value) }} placeholder="Type your answer here..." autoFocus />
        <div className="interview-card-footer"><span>Your answer is saved when you continue.</span><button className="primary-button" type="button" onClick={advanceQuestion}>{isLastQuestion ? 'Finish interview' : 'Next question'} <ChevronRight size={16} /></button></div>
      </section>
    </main>
  )
}
