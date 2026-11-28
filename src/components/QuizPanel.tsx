"use client";

import React, { useEffect, useState } from "react";
import { Note } from "@/types/database";
import { QuizSource, SavedQuiz, shuffleQuizForAttempt } from "@/types/quiz";
import { MarkdownRenderer } from "./MarkdownRenderer";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  RotateCcw,
  Shuffle,
  XCircle,
} from "lucide-react";

interface QuizPanelProps {
  note: Note;
}

type PanelView = "library" | "taking" | "review";
type QuizMode = "practice" | "exam";

const SOURCE_LABELS: Record<QuizSource, string> = {
  note: "Note",
  slide: "Slide PDF",
  both: "Note + Slide",
};

export function QuizPanel({ note }: QuizPanelProps) {
  const [quizzes, setQuizzes] = useState<SavedQuiz[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Active attempt state
  const [view, setView] = useState<PanelView>("library");
  const [quizMode, setQuizMode] = useState<QuizMode>("practice");
  const [sourceQuiz, setSourceQuiz] = useState<SavedQuiz | null>(null);
  const [attemptQuiz, setAttemptQuiz] = useState<SavedQuiz | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [reviewFilter, setReviewFilter] = useState<"all" | "incorrect">("all");

  // Fetch the 3 pre-generated quizzes for active note (and refresh when extraction finishes)
  useEffect(() => {
    let cancelled = false;

    async function fetchQuizzes() {
      setLoadingList(true);
      setErrorMsg(null);
      setView("library");
      setAttemptQuiz(null);
      setSourceQuiz(null);

      try {
        const res = await fetch(`/api/quizzes?noteId=${encodeURIComponent(note.id)}`, {
          cache: "no-store",
        });
        if (!res.ok) {
          throw new Error("Could not load quizzes");
        }
        const data = await res.json();
        if (!cancelled) {
          setQuizzes(Array.isArray(data.quizzes) ? data.quizzes : []);
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : "Failed to load quizzes");
        }
      } finally {
        if (!cancelled) {
          setLoadingList(false);
        }
      }
    }

    fetchQuizzes();
    return () => {
      cancelled = true;
    };
  }, [note.id, note.extraction_status]);

  const startAttempt = (quiz: SavedQuiz, shuffle: boolean) => {
    const prepared = shuffle ? shuffleQuizForAttempt(quiz) : quiz;
    setSourceQuiz(quiz);
    setAttemptQuiz(prepared);
    setCurrentIndex(0);
    setAnswers({});
    setReviewFilter("all");
    setView("taking");
  };

  // --- QUIZ RUNNER VIEW ---
  if (view === "taking" && attemptQuiz) {
    const questions = attemptQuiz.questions;
    const current = questions[currentIndex];
    const selectedOption = answers[current.id];
    const hasAnsweredCurrent = typeof selectedOption === "number";
    const answeredCount = Object.keys(answers).length;
    const progressPct = Math.round(((currentIndex + 1) / questions.length) * 100);

    return (
      <div className="h-full flex flex-col bg-white dark:bg-slate-950 overflow-hidden">
        <div className="h-12 border-b border-slate-200 dark:border-slate-800 px-4 flex items-center justify-between shrink-0 bg-slate-50/70 dark:bg-slate-900">
          <div className="flex items-center space-x-3 overflow-hidden">
            <button
              onClick={() => setView("library")}
              className="flex items-center space-x-1 text-xs text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Quizzes</span>
            </button>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <span className="font-serif text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {attemptQuiz.title}
            </span>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              {currentIndex + 1} / {questions.length}
            </span>
            <button
              onClick={() => sourceQuiz && startAttempt(sourceQuiz, true)}
              className="flex items-center space-x-1 px-2 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              title="Reshuffle questions and options"
            >
              <Shuffle className="w-3 h-3" />
              <span>Reshuffle</span>
            </button>
          </div>
        </div>

        <div className="h-1 bg-slate-100 dark:bg-slate-900 shrink-0">
          <div
            className="h-full bg-blue-600 dark:bg-blue-500 transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <div className="flex items-center space-x-2">
                {current.topic && (
                  <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium normal-case">
                    {current.topic}
                  </span>
                )}
                {current.difficulty && (
                  <span className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-800">
                    {current.difficulty}
                  </span>
                )}
              </div>
              <span className="font-mono">
                {answeredCount} of {questions.length} answered
              </span>
            </div>

            <div className="font-serif text-lg leading-relaxed text-slate-900 dark:text-slate-100 markdown-inline">
              <MarkdownRenderer content={current.question} />
            </div>

            <div className="space-y-2.5">
              {current.options.map((option, idx) => {
                const letter = String.fromCharCode(65 + idx);
                const isSelected = selectedOption === idx;
                const isCorrect = idx === current.correctIndex;
                const reveal = quizMode === "practice" && hasAnsweredCurrent;

                let cardStyle =
                  "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-400 dark:hover:border-blue-500";
                if (reveal) {
                  if (isCorrect) {
                    cardStyle =
                      "border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100";
                  } else if (isSelected) {
                    cardStyle =
                      "border-rose-500 bg-rose-50/70 dark:bg-rose-950/40 text-rose-950 dark:text-rose-100";
                  } else {
                    cardStyle =
                      "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 opacity-60";
                  }
                } else if (isSelected) {
                  cardStyle =
                    "border-blue-600 dark:border-blue-500 bg-blue-50/60 dark:bg-blue-950/40";
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={reveal}
                    onClick={() =>
                      setAnswers((prev) => ({ ...prev, [current.id]: idx }))
                    }
                    className={`w-full text-left p-3.5 rounded-xl border transition flex items-start space-x-3 ${cardStyle}`}
                  >
                    <span
                      className={`font-mono text-xs font-semibold w-6 h-6 rounded-md flex items-center justify-center shrink-0 mt-0.5 ${
                        isSelected
                          ? "bg-blue-600 text-white"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {letter}
                    </span>
                    <div className="flex-1 text-sm leading-relaxed text-slate-800 dark:text-slate-200 markdown-inline">
                      <MarkdownRenderer content={option} />
                    </div>
                    {reveal && isCorrect && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-1" />
                    )}
                    {reveal && isSelected && !isCorrect && (
                      <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-1" />
                    )}
                  </button>
                );
              })}
            </div>

            {quizMode === "practice" && hasAnsweredCurrent && (
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Explanation
                  </p>
                  {current.sourceRef && (
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                      {current.sourceRef}
                    </span>
                  )}
                </div>
                <div className="text-sm text-slate-700 dark:text-slate-300 markdown-inline">
                  <MarkdownRenderer content={current.explanation} />
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="h-14 border-t border-slate-200 dark:border-slate-800 px-6 flex items-center justify-between shrink-0 bg-white dark:bg-slate-900">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Previous</span>
          </button>

          <div className="flex items-center space-x-2">
            {currentIndex < questions.length - 1 ? (
              <button
                type="button"
                onClick={() =>
                  setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))
                }
                className="flex items-center space-x-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition"
              >
                <span>Next</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setView("review")}
                className="flex items-center space-x-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Finish & Grade</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // --- QUIZ REVIEW VIEW ---
  if (view === "review" && attemptQuiz) {
    const questions = attemptQuiz.questions;
    const correctCount = questions.reduce(
      (acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc),
      0
    );
    const pct = Math.round((correctCount / questions.length) * 100);
    const visibleQuestions =
      reviewFilter === "incorrect"
        ? questions.filter((q) => answers[q.id] !== q.correctIndex)
        : questions;

    return (
      <div className="h-full flex flex-col bg-white dark:bg-slate-950 overflow-hidden">
        <div className="h-12 border-b border-slate-200 dark:border-slate-800 px-4 flex items-center justify-between shrink-0 bg-slate-50/70 dark:bg-slate-900">
          <button
            onClick={() => setView("library")}
            className="flex items-center space-x-1.5 text-xs text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Quizzes</span>
          </button>

          <button
            onClick={() => sourceQuiz && startAttempt(sourceQuiz, true)}
            className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retake (Jumbled)</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Assessment Summary
                </p>
                <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  {attemptQuiz.title}
                </h2>
              </div>
              <div className="text-right">
                <p className="font-mono text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {correctCount} / {questions.length}
                </p>
                <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  {pct}% accuracy
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2 text-xs">
              <button
                onClick={() => setReviewFilter("all")}
                className={`px-3 py-1.5 rounded-lg font-medium transition ${
                  reviewFilter === "all"
                    ? "bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                All ({questions.length})
              </button>
              <button
                onClick={() => setReviewFilter("incorrect")}
                className={`px-3 py-1.5 rounded-lg font-medium transition ${
                  reviewFilter === "incorrect"
                    ? "bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                Incorrect / Skipped ({questions.length - correctCount})
              </button>
            </div>

            <div className="space-y-4">
              {visibleQuestions.map((q, idx) => {
                const userAnswer = answers[q.id];
                const isCorrect = userAnswer === q.correctIndex;
                return (
                  <div
                    key={q.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="font-serif text-base font-medium text-slate-900 dark:text-slate-100 markdown-inline">
                        <span className="font-mono text-xs text-slate-400 mr-2">
                          Q{idx + 1}.
                        </span>
                        <MarkdownRenderer content={q.question} />
                      </div>
                      {isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-1" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-1" />
                      )}
                    </div>

                    <div className="space-y-1.5 text-xs">
                      {q.options.map((opt, oIdx) => {
                        const isChosen = userAnswer === oIdx;
                        const isRight = q.correctIndex === oIdx;
                        return (
                          <div
                            key={oIdx}
                            className={`px-3 py-2 rounded-lg border flex items-start space-x-2 ${
                              isRight
                                ? "border-emerald-500/50 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200"
                                : isChosen
                                  ? "border-rose-500/50 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200"
                                  : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400"
                            }`}
                          >
                            <span className="font-mono font-semibold">
                              {String.fromCharCode(65 + oIdx)}.
                            </span>
                            <div className="markdown-inline">
                              <MarkdownRenderer content={opt} />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
                      {q.sourceRef && (
                        <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          Source: {q.sourceRef}
                        </div>
                      )}
                      <div className="markdown-inline">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          Explanation:{" "}
                        </span>
                        <MarkdownRenderer content={q.explanation} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- READ-ONLY QUIZ LIBRARY (NO MANUAL CREATION OR DELETION) ---
  return (
    <div className="h-full flex flex-col bg-white dark:bg-slate-950 overflow-hidden">
      <div className="h-12 border-b border-slate-200 dark:border-slate-800 px-4 flex items-center justify-between shrink-0 bg-slate-50/70 dark:bg-slate-900">
        <div className="flex items-center space-x-2">
          <ClipboardCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
            Practice Quizzes
          </span>
          <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
            ({quizzes.length})
          </span>
        </div>

        <div className="flex items-center bg-slate-200/70 dark:bg-slate-800 p-0.5 rounded-lg text-[11px] font-medium">
          <button
            type="button"
            onClick={() => setQuizMode("practice")}
            className={`px-2 py-1 rounded-md transition ${
              quizMode === "practice"
                ? "bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            Instant Check
          </button>
          <button
            type="button"
            onClick={() => setQuizMode("exam")}
            className={`px-2 py-1 rounded-md transition ${
              quizMode === "exam"
                ? "bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            Exam Mode
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        <div className="max-w-2xl mx-auto space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          {note.extraction_status === "processing" ? (
            <div className="py-12 flex items-center justify-center text-xs text-slate-500 dark:text-slate-400 space-x-2">
              <Loader2 className="w-4 h-4 animate-spin text-blue-600 dark:text-blue-400" />
              <span>Generating Small, Big, and Detailed quizzes from the uploaded slide…</span>
            </div>
          ) : loadingList ? (
            <div className="py-12 flex items-center justify-center text-xs text-slate-500 dark:text-slate-400 space-x-2">
              <Loader2 className="w-4 h-4 animate-spin text-blue-600 dark:text-blue-400" />
              <span>Loading quizzes…</span>
            </div>
          ) : quizzes.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400 dark:text-slate-500">
              No quizzes available for this note. Quizzes are created automatically when a slide PDF is uploaded.
            </div>
          ) : (
            <div className="space-y-3">
              {quizzes.map((quiz) => (
                <div
                  key={quiz.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <h4 className="font-serif text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {quiz.title}
                    </h4>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-mono text-blue-600 dark:text-blue-400 font-medium">
                        {quiz.questionCount} questions
                      </span>
                      <span>·</span>
                      <span className="capitalize">{quiz.size}</span>
                      <span>·</span>
                      <span>{SOURCE_LABELS[quiz.source]}</span>
                      <span>·</span>
                      <span>{new Date(quiz.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => startAttempt(quiz, true)}
                    className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white text-xs font-medium transition shrink-0"
                    title="Start or retake with jumbled questions and shuffled options"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>Start / Retake</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
