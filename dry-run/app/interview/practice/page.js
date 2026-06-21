'use client';

import { useEffect, useRef, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';

export default function InterviewPracticePage() {
  const params = useSearchParams();
  const router = useRouter();
  const sessionId = params.get('sessionId');

  const [questions, setQuestions] = useState([]);
  const [index, setIndex] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(true);
  const recognitionRef = useRef(null);

  useEffect(() => {
    if (!sessionId) return;
    fetch(`/api/interview-questions?sessionId=${sessionId}`)
      .then((res) => res.json())
      .then((d) => setQuestions(d.questions || []));
  }, [sessionId]);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceSupported(false);
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    recognition.onresult = (event) => {
      let text = '';
      for (let i = 0; i < event.results.length; i++) {
        text += event.results[i][0].transcript + ' ';
      }
      setTranscript(text.trim());
    };
    recognitionRef.current = recognition;
  }, []);

  const current = questions[index];

  function speakQuestion() {
    if (!current || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(current.question);
    window.speechSynthesis.speak(utterance);
  }

  useEffect(() => {
    if (current) {
      setTranscript('');
      setFeedback(null);
      speakQuestion();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, questions.length]);

  function startRecording() {
    setTranscript('');
    setIsRecording(true);
    recognitionRef.current?.start();
  }

  function stopRecording() {
    setIsRecording(false);
    recognitionRef.current?.stop();
  }

  async function submitAnswer() {
    setSubmitting(true);
    try {
      const res = await fetch('/api/interview-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          questionIndex: index,
          question: current.question,
          transcript,
          idealAnswerPoints: current.idealAnswerPoints,
        }),
      });
      const data = await res.json();
      setFeedback(data.feedback);
    } finally {
      setSubmitting(false);
    }
  }

  function nextQuestion() {
    if (index + 1 < questions.length) {
      setIndex(index + 1);
    } else {
      router.push(`/interview/feedback?sessionId=${sessionId}`);
    }
  }

  if (!current) return <p className="text-slate-400">Loading questions…</p>;

  return (
    <div className="max-w-2xl space-y-6">
      <p className="text-sm text-slate-500">
        Question {index + 1} of {questions.length}
      </p>
      <h1 className="text-2xl font-medium">{current.question}</h1>
      <button onClick={speakQuestion} className="text-sm text-amber-300 underline">
        Hear question again
      </button>

      {!voiceSupported && (
        <p className="text-xs text-amber-400 bg-amber-950/40 border border-amber-900 rounded-lg p-3">
          Voice input isn't supported in this browser. Type your answer instead — everything else
          works the same way.
        </p>
      )}

      <div className="bg-slate-900 border border-slate-800 rounded-lg p-4">
        {voiceSupported ? (
          <>
            <div className="flex gap-3 mb-3">
              {!isRecording ? (
                <button
                  onClick={startRecording}
                  className="bg-emerald-500 text-slate-950 px-4 py-2 rounded-lg font-medium"
                >
                  Start answering
                </button>
              ) : (
                <button
                  onClick={stopRecording}
                  className="bg-red-500 text-slate-950 px-4 py-2 rounded-lg font-medium"
                >
                  Stop recording
                </button>
              )}
            </div>
            <p className="text-sm text-slate-400 min-h-[3rem]">
              {transcript || 'Your answer will appear here as you speak…'}
            </p>
          </>
        ) : (
          <textarea
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            rows={5}
            placeholder="Type your answer…"
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2"
          />
        )}
      </div>

      {!feedback ? (
        <button
          onClick={submitAnswer}
          disabled={!transcript.trim() || submitting}
          className="bg-amber-400 text-slate-950 font-medium px-5 py-2.5 rounded-lg hover:bg-amber-300 disabled:opacity-50"
        >
          {submitting ? 'Getting feedback…' : 'Submit answer'}
        </button>
      ) : (
        <div className="space-y-3">
          <FeedbackCard feedback={feedback} />
          <button
            onClick={nextQuestion}
            className="bg-amber-400 text-slate-950 font-medium px-5 py-2.5 rounded-lg hover:bg-amber-300"
          >
            {index + 1 < questions.length ? 'Next question →' : 'See full feedback →'}
          </button>
        </div>
      )}
    </div>
  );
}

function FeedbackCard({ feedback }) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-2">
      <div className="flex items-center justify-between">
        <span className="font-medium">Score</span>
        <span className="text-amber-300 font-semibold">{feedback.score}/100</span>
      </div>
      <p className="text-sm text-slate-400">{feedback.structureNote}</p>
      <div>
        <p className="text-sm text-emerald-300 font-medium">Strengths</p>
        <ul className="text-sm text-slate-300">
          {feedback.strengths?.map((s, i) => (
            <li key={i}>• {s}</li>
          ))}
        </ul>
      </div>
      <div>
        <p className="text-sm text-amber-300 font-medium">Improve</p>
        <ul className="text-sm text-slate-300">
          {feedback.improvements?.map((s, i) => (
            <li key={i}>• {s}</li>
          ))}
        </ul>
      </div>
      <p className="text-xs text-slate-500">
        Filler words used: {feedback.fillerWordCount} · Words spoken: {feedback.wordCount}
      </p>
    </div>
  );
}
