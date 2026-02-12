import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Layout } from '../../components/Layout';
import { useAuthStore } from '../../store/authStore';
import api from '../../utils/api';
import toast from 'react-hot-toast';

interface Assessment {
  _id: string;
  title: string;
  duration: number;
  questions: any[];
  jobId?: { title: string };
  status: string;
}

interface Submission {
  _id: string;
  startedAt: string;
  answers?: Array<{ questionId: string; selectedOption: number }>;
}

export default function TakeAssessment() {
  const { token } = useParams();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [tabSwitches, setTabSwitches] = useState(0);
  const [timeAway, setTimeAway] = useState(0);
  const [lastActiveTime, setLastActiveTime] = useState(Date.now());
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);

  // Use ref for autoSubmitAttempted to avoid stale closures in intervals
  const autoSubmitAttemptedRef = useRef(false);

  // Constants
  const MIN_LOADING_TIME = 1000;

  useEffect(() => {
    if (!token || !user || user.role !== 'candidate') return;

    // Minimum loading time for smooth UX
    const startTime = Date.now();

    startAssessment().then(() => {
      const elapsedTime = Date.now() - startTime;
      if (elapsedTime < MIN_LOADING_TIME) {
        setTimeout(() => setLoading(false), MIN_LOADING_TIME - elapsedTime);
      } else {
        setLoading(false);
      }
    });
  }, [token, user?._id, user?.role]);

  // Handle Auto-Submit Logic
  const handleAutoSubmit = useCallback(async () => {
    if (!submission?._id || hasSubmitted || isSubmitting || autoSubmitAttemptedRef.current) {
      return;
    }

    autoSubmitAttemptedRef.current = true;
    setIsSubmitting(true);
    setSubmitting(true);

    try {
      const validAnswers = Object.entries(answers)
        .map(([questionId, selectedOption]) => ({
          questionId: String(questionId).trim(),
          selectedOption: Math.floor(Number(selectedOption)),
        }));

      await api.post('/submissions/submit', {
        submissionId: String(submission._id).trim(),
        answers: validAnswers,
      });

      setHasSubmitted(true);
      toast.success('Time up! Assessment auto-submitted ⏰', { duration: 5000 });
      navigate(`/submissions/${submission._id}/result`);

    } catch (error: any) {
      console.error('Auto-submit failed:', error);
      toast.error('Failed to auto-submit. Please submit manually.', { duration: 8000 });
      // Reset flags to allow manual submission
      setIsSubmitting(false);
      setSubmitting(false);
    }
  }, [submission, hasSubmitted, isSubmitting, answers, navigate]);


  // Timer Logic
  useEffect(() => {
    if (submission?.startedAt && assessment?.duration && !hasSubmitted) {
      const calculateTimeRemaining = () => {
        try {
          const startedAt = new Date(submission.startedAt);
          if (isNaN(startedAt.getTime())) return;

          const elapsed = Math.floor((Date.now() - startedAt.getTime()) / 1000);
          const totalSeconds = assessment.duration * 60;
          const remaining = Math.max(0, totalSeconds - elapsed);

          setTimeRemaining(remaining);

          if (remaining <= 0 && !hasSubmitted && !isSubmitting && !autoSubmitAttemptedRef.current) {
            handleAutoSubmit();
          }
        } catch (error) {
          console.error('Timer error:', error);
        }
      };

      calculateTimeRemaining();
      const interval = setInterval(calculateTimeRemaining, 1000);
      return () => clearInterval(interval);
    } else if (assessment?.duration && !submission?.startedAt) {
      setTimeRemaining(assessment.duration * 60);
    }
  }, [submission, assessment, hasSubmitted, isSubmitting, handleAutoSubmit]);

  // Proctoring Logic
  useEffect(() => {
    if (!submission?._id) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setTabSwitches(prev => prev + 1);
        setLastActiveTime(Date.now());
      } else {
        const awayTime = Math.floor((Date.now() - lastActiveTime) / 1000);
        if (awayTime > 5) setTimeAway(prev => prev + awayTime);
      }
    };

    const handleBlur = () => {
      setTabSwitches(prev => prev + 1);
      setLastActiveTime(Date.now());
    };

    const handleFocus = () => {
      const awayTime = Math.floor((Date.now() - lastActiveTime) / 1000);
      if (awayTime > 5) setTimeAway(prev => prev + awayTime);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);

    const proctoringInterval = setInterval(() => {
      if (submission._id) {
        api.post('/submissions/proctoring', {
          submissionId: submission._id,
          tabSwitches,
          timeAway,
        }).catch(() => { });
      }
    }, 60000);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      clearInterval(proctoringInterval);
    };
  }, [submission, tabSwitches, timeAway, lastActiveTime]);

  // Auto-Save Logic
  useEffect(() => {
    const autoSaveInterval = setInterval(() => {
      if (submission?._id && Object.keys(answers).length > 0) {
        const normalizedAnswers = Object.entries(answers).map(([qid, opt]) => ({
          questionId: String(qid),
          selectedOption: Number(opt)
        }));

        api.post('/submissions/autosave', {
          submissionId: String(submission._id).trim(),
          answers: normalizedAnswers
        }).catch(err => console.error('Auto-save failed', err));
      }
    }, 30000);

    return () => clearInterval(autoSaveInterval);
  }, [answers, submission]);

  const startAssessment = async () => {
    try {
      const assessmentRes = await api.get(`/assessments/invite/${token}`);
      const assessmentData = assessmentRes.data.data;
      setAssessment(assessmentData);

      const submissionRes = await api.post('/submissions/start', { inviteToken: token });
      const submissionData = submissionRes.data.data;
      setSubmission(submissionData);

      if (submissionData.answers) {
        const savedAnswers: Record<string, number> = {};
        submissionData.answers.forEach((a: any) => {
          // Helper to safely convert any ID to string
          const safeId = a.questionId && typeof a.questionId === 'object'
            ? a.questionId.toString()
            : String(a.questionId || '');

          if (safeId) savedAnswers[safeId] = a.selectedOption;
        });
        setAnswers(savedAnswers);
      }
    } catch (error: any) {
      const errorMsg = error.response?.data?.error || 'Failed to load assessment';
      console.error('Assessment load failed:', error);
      // Don't redirect immediately so user can see the error page
      // navigate('/dashboard/candidate'); 
      setLoading(false); // Stop loading to show the error UI
      setAssessment(null); // Ensure assessment is null to trigger error view
    }
  };

  const handleAnswer = (questionId: any, optionIndex: number) => {
    // Robust ID normalization
    const qId = questionId && typeof questionId === 'object'
      ? questionId.toString()
      : String(questionId || '');

    setAnswers(prev => ({ ...prev, [qId]: optionIndex }));
  };

  const handleSubmit = async () => {
    if (hasSubmitted || isSubmitting) return;

    if (!confirm('Are you sure you want to submit? You cannot change your answers after submission.')) {
      return;
    }

    setIsSubmitting(true);
    setSubmitting(true);

    try {
      const validAnswers = Object.entries(answers).map(([qId, opt]) => ({
        questionId: String(qId).trim(),
        selectedOption: Math.floor(Number(opt))
      }));

      // Validate submission ID is string
      const subId = submission?._id && typeof submission._id === 'object'
        ? (submission._id as any).toString()
        : String(submission?._id || '');

      await api.post('/submissions/submit', {
        submissionId: subId,
        answers: validAnswers,
      });

      setHasSubmitted(true);
      toast.success('Assessment submitted successfully! 🎉');
      navigate(`/submissions/${subId}/result`);
    } catch (error: any) {
      console.error('Submit error:', error);
      toast.error(error.response?.data?.error || 'Failed to submit assessment');
    } finally {
      setIsSubmitting(false);
      setSubmitting(false);
    }
  };

  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || seconds < 0) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getTimeColor = () => {
    if (isNaN(timeRemaining) || timeRemaining <= 0) return 'text-slate-400';
    if (timeRemaining < 300) return 'text-danger-600';
    if (timeRemaining < 600) return 'text-warning-600';
    return 'text-primary-600';
  };

  const questions = assessment?.questions || [];
  const currentQuestion = questions[currentQuestionIndex];
  const answeredCount = Object.keys(answers).length;
  const totalQuestions = questions.length;

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center items-center h-screen bg-white">
          <div className="flex flex-col items-center animate-fade-in">
            <div className="w-16 h-16 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mb-4"></div>
            <h2 className="text-xl font-bold text-slate-700">Loading Assessment...</h2>
            <p className="text-slate-500">Preparing your environment</p>
          </div>
        </div>
      </Layout>
    );
  }

  if (!assessment || !submission) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
          <div className="w-24 h-24 bg-danger-50 rounded-full flex items-center justify-center mb-6">
            <span className="text-4xl">❌</span>
          </div>
          <h2 className="text-3xl font-display font-bold text-slate-900 mb-2">Assessment Not Found</h2>
          <p className="text-slate-600 max-w-md mx-auto mb-8">
            The assessment link may be invalid, expired, or you may not have permission to view it.
          </p>
          <button onClick={() => navigate('/dashboard/candidate')} className="btn-primary">
            Return to Dashboard
          </button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-5xl mx-auto animate-fade-in pb-12">
        {/* Header Card */}
        <div className="glass-card mb-6 p-6 rounded-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary-500/5 rounded-full blur-3xl -mr-16 -mt-16"></div>

          <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <div className="flex items-center space-x-3 mb-2">
                <span className="px-3 py-1 rounded-full bg-primary-50 text-primary-700 text-xs font-bold uppercase tracking-wider backdrop-blur-sm">
                  Assessment
                </span>
                {assessment.jobId?.title && (
                  <span className="px-3 py-1 rounded-full bg-slate-50 text-slate-600 text-xs font-bold uppercase tracking-wider backdrop-blur-sm border border-slate-100">
                    {assessment.jobId.title}
                  </span>
                )}
              </div>
              <h1 className="text-3xl font-display font-bold text-slate-900 mb-2">{assessment.title}</h1>
            </div>

            <div className="flex items-center gap-6 bg-white/50 backdrop-blur-md p-4 rounded-xl border border-white/60 shadow-sm">
              <div className="text-center px-2">
                <div className={`text-4xl font-mono font-bold ${getTimeColor()} tabular-nums tracking-tight`}>
                  {formatTime(timeRemaining)}
                </div>
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mt-1">Time Remaining</div>
              </div>
              <div className="h-10 w-px bg-slate-200"></div>
              <div className="text-center px-2">
                <div className="text-2xl font-bold text-slate-700">{answeredCount}/{totalQuestions}</div>
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mt-1">Answered</div>
              </div>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-futuristic transition-all duration-500 ease-out"
              style={{ width: `${(answeredCount / totalQuestions) * 100}%` }}
            ></div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar Navigation */}
          <div className="lg:col-span-1 order-2 lg:order-1">
            <div className="glass-card p-5 rounded-2xl sticky top-24">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Question Navigator</h3>
              <div className="grid grid-cols-5 gap-2">
                {questions.map((q: any, index: number) => {
                  const validQId = q._id && typeof q._id === 'object' ? q._id.toString() : String(q._id || '');
                  const isAnswered = answers[validQId] !== undefined;
                  const isCurrent = index === currentQuestionIndex;

                  return (
                    <button
                      key={validQId || index}
                      onClick={() => setCurrentQuestionIndex(index)}
                      className={`aspect-square rounded-lg text-sm font-bold transition-all duration-200 flex items-center justify-center ${isCurrent
                        ? 'bg-primary-600 text-white shadow-lg scale-110 ring-2 ring-primary-200'
                        : isAnswered
                          ? 'bg-success-50 text-success-700 border border-success-200'
                          : 'bg-slate-50 text-slate-500 hover:bg-slate-100 border border-slate-100'
                        }`}
                    >
                      {index + 1}
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 space-y-3">
                <div className="flex items-center text-xs text-slate-500">
                  <div className="w-3 h-3 rounded bg-primary-600 mr-2"></div> Current
                </div>
                <div className="flex items-center text-xs text-slate-500">
                  <div className="w-3 h-3 rounded bg-success-50 border border-success-200 mr-2"></div> Answered
                </div>
                <div className="flex items-center text-xs text-slate-500">
                  <div className="w-3 h-3 rounded bg-slate-50 border border-slate-100 mr-2"></div> Unanswered
                </div>
              </div>
            </div>
          </div>

          {/* Main Question Area */}
          <div className="lg:col-span-3 order-1 lg:order-2">
            {currentQuestion && (
              <div className="glass-card p-8 rounded-2xl animate-slide-up">
                <div className="flex items-start justify-between mb-6">
                  <span className="inline-flex items-center justify-center h-10 w-10 rounded-full bg-primary-50 text-primary-700 font-bold text-lg border-2 border-primary-100">
                    {currentQuestionIndex + 1}
                  </span>
                  <span className="text-sm font-medium text-slate-500 bg-slate-50 px-3 py-1 rounded-full border border-slate-100">
                    {currentQuestion.points} Points
                  </span>
                </div>

                <div className="prose prose-slate max-w-none mb-8">
                  <p className="text-xl font-medium text-slate-900 leading-relaxed">
                    {currentQuestion.question}
                  </p>
                </div>

                <div className="space-y-3">
                  {currentQuestion.options.map((option: string, optIndex: number) => {
                    const validQId = currentQuestion._id && typeof currentQuestion._id === 'object'
                      ? currentQuestion._id.toString()
                      : String(currentQuestion._id || '');

                    const isSelected = answers[validQId] === optIndex;

                    return (
                      <label
                        key={optIndex}
                        className={`group flex items-center p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 ${isSelected
                          ? 'border-primary-500 bg-primary-50/50 shadow-sm'
                          : 'border-slate-100 bg-white hover:border-primary-200 hover:bg-slate-50'
                          }`}
                      >
                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center mr-4 transition-colors ${isSelected ? 'border-primary-600 bg-primary-600' : 'border-slate-300 group-hover:border-primary-400'
                          }`}>
                          {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-white"></div>}
                        </div>

                        <input
                          type="radio"
                          name={`question-${validQId}`}
                          checked={isSelected}
                          onChange={() => handleAnswer(validQId, optIndex)}
                          className="hidden"
                        />
                        <span className={`text-base flex-1 ${isSelected ? 'font-medium text-primary-900' : 'text-slate-700'}`}>
                          {option}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Bottom Actions */}
            <div className="mt-6 flex justify-between items-center bg-white p-4 rounded-xl shadow-sm border border-slate-100">
              <button
                onClick={() => setCurrentQuestionIndex(Math.max(0, currentQuestionIndex - 1))}
                disabled={currentQuestionIndex === 0}
                className="btn-secondary px-6 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                ← Previous
              </button>

              {currentQuestionIndex < questions.length - 1 ? (
                <button
                  onClick={() => setCurrentQuestionIndex(currentQuestionIndex + 1)}
                  className="btn-primary px-8"
                >
                  Next Question →
                </button>
              ) : (
                <button
                  onClick={handleSubmit}
                  disabled={submitting || hasSubmitted}
                  className={`px-8 py-2.5 rounded-xl font-bold text-white shadow-lg transition-all transform hover:-translate-y-0.5 flex items-center space-x-2 ${submitting
                    ? 'bg-slate-400 cursor-not-allowed'
                    : 'bg-gradient-to-r from-success-500 to-success-600 hover:from-success-600 hover:to-success-700 shadow-success-500/30'
                    }`}
                >
                  {submitting ? 'Submitting...' : 'Submit Assessment ✨'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Warning Toast style for proctoring */}
        {tabSwitches > 0 && (
          <div className="fixed bottom-6 left-6 right-6 md:left-auto md:right-6 md:w-96 bg-warning-50 border border-warning-200 p-4 rounded-xl shadow-lg z-50 animate-slide-up">
            <div className="flex items-start gap-3">
              <span className="text-2xl">⚠️</span>
              <div>
                <h4 className="font-bold text-warning-800 text-sm">Proctoring Alert</h4>
                <p className="text-xs text-warning-700 mt-1">
                  Tab switching detected ({tabSwitches} times). This actioin is recorded and flagged to the recruiter.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
