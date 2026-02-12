import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Layout } from '../../components/Layout';
import { useAuthStore } from '../../store/authStore';
import api from '../../utils/api';
import toast from 'react-hot-toast';

export default function TakeAssessment() {
  const { token } = useParams();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [assessment, setAssessment] = useState<any>(null);
  const [submission, setSubmission] = useState<any>(null);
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
  const [autoSubmitAttempted, setAutoSubmitAttempted] = useState(false);

  useEffect(() => {
    if (!token || !user || user.role !== 'candidate') return;
    startAssessment();
  }, [token, user?._id, user?.role]);

  // Initialize timer when submission and assessment are loaded
  useEffect(() => {
    if (submission && submission.startedAt && assessment?.duration && !hasSubmitted) {
      // Calculate initial time remaining
      const calculateTimeRemaining = () => {
        try {
          const startedAt = new Date(submission.startedAt);
          if (isNaN(startedAt.getTime())) {
            console.error('Invalid startedAt date:', submission.startedAt);
            return;
          }
          const elapsed = Math.floor((Date.now() - startedAt.getTime()) / 1000);
          const totalSeconds = assessment.duration * 60;
          const remaining = Math.max(0, totalSeconds - elapsed);
          setTimeRemaining(remaining);

          // Auto-submit if time is up (only once)
          if (remaining <= 0 && !isSubmitting && !hasSubmitted && !autoSubmitAttempted) {
            setAutoSubmitAttempted(true);
            handleAutoSubmit();
          }
        } catch (error) {
          console.error('Error calculating time remaining:', error);
        }
      };

      // Calculate immediately
      calculateTimeRemaining();

      // Then update every second
      const interval = setInterval(calculateTimeRemaining, 1000);

      return () => clearInterval(interval);
    } else if (assessment?.duration && !submission?.startedAt) {
      // If assessment is loaded but submission hasn't started yet, show full duration
      setTimeRemaining(assessment.duration * 60);
    }
  }, [submission, assessment, hasSubmitted, isSubmitting, autoSubmitAttempted]);

  useEffect(() => {
    if (!submission?._id) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setTabSwitches(prev => prev + 1);
        setLastActiveTime(Date.now());
      } else {
        const awayTime = Math.floor((Date.now() - lastActiveTime) / 1000);
        if (awayTime > 5) {
          setTimeAway(prev => prev + awayTime);
        }
      }
    };

    const handleBlur = () => {
      setTabSwitches(prev => prev + 1);
      setLastActiveTime(Date.now());
    };

    const handleFocus = () => {
      const awayTime = Math.floor((Date.now() - lastActiveTime) / 1000);
      if (awayTime > 5) {
        setTimeAway(prev => prev + awayTime);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);

    const proctoringInterval = setInterval(() => {
      if (submission?._id) {
        api.post('/submissions/proctoring', {
          submissionId: submission._id,
          tabSwitches,
          timeAway,
        }).catch(() => {});
      }
    }, 60000);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      clearInterval(proctoringInterval);
    };
  }, [submission, tabSwitches, timeAway, lastActiveTime]);

  useEffect(() => {
    const autoSaveInterval = setInterval(() => {
      if (submission?._id && Object.keys(answers).length > 0) {
        autoSave();
      }
    }, 30000);

    return () => clearInterval(autoSaveInterval);
  }, [answers, submission]);

  const startAssessment = async () => {
    const currentUser = useAuthStore.getState().user;
    if (!currentUser || currentUser.role !== 'candidate') {
      setLoading(false);
      return;
    }
    try {
      const assessmentRes = await api.get(`/assessments/invite/${token}`);
      const assessmentData = assessmentRes.data.data;
      setAssessment(assessmentData);

      const submissionRes = await api.post('/submissions/start', { inviteToken: token });
      const submissionData = submissionRes.data.data;
      setSubmission(submissionData);

      // Initialize timer immediately if we have both assessment and submission
      if (assessmentData?.duration && submissionData?.startedAt) {
        try {
          const startedAt = new Date(submissionData.startedAt);
          if (!isNaN(startedAt.getTime())) {
            const elapsed = Math.floor((Date.now() - startedAt.getTime()) / 1000);
            const totalSeconds = assessmentData.duration * 60;
            const remaining = Math.max(0, totalSeconds - elapsed);
            setTimeRemaining(remaining);
          }
        } catch (error) {
          console.error('Error initializing timer:', error);
        }
      }

      if (submissionData.answers) {
        const savedAnswers: Record<string, number> = {};
        submissionData.answers.forEach((a: any) => {
          // Ensure questionId is always a string
          const qId = typeof a.questionId === 'object' && a.questionId !== null
            ? a.questionId.toString()
            : String(a.questionId || '');
          if (qId) {
            savedAnswers[qId] = a.selectedOption;
          }
        });
        setAnswers(savedAnswers);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to load assessment');
      navigate('/dashboard/candidate');
    } finally {
      setLoading(false);
    }
  };

  const autoSave = async () => {
    if (!submission?._id) return;
    
    try {
      const normalizedAnswers = Object.entries(answers).map(([questionId, selectedOption]) => ({
        questionId: normalizeQuestionId(questionId),
        selectedOption: parseInt(String(selectedOption), 10),
      }));

      let submissionId = submission._id;
      if (typeof submissionId === 'object' && submissionId !== null) {
        submissionId = submissionId.toString();
      }

      await api.post('/submissions/autosave', {
        submissionId: String(submissionId).trim(),
        answers: normalizedAnswers,
      });
    } catch (error) {
      console.error('Auto-save failed:', error);
    }
  };

  // Helper function to normalize question IDs to strings
  const normalizeQuestionId = (questionId: any): string => {
    if (typeof questionId === 'object' && questionId !== null) {
      return questionId.toString();
    }
    return String(questionId || '');
  };

  const handleAnswer = (questionId: string | any, optionIndex: number) => {
    // Ensure questionId is always a string (handle ObjectId objects from MongoDB)
    const qId = normalizeQuestionId(questionId);
    setAnswers({ ...answers, [qId]: optionIndex });
  };

  const handleSubmit = async () => {
    if (hasSubmitted) {
      toast.error('Assessment has already been submitted');
      return;
    }

    if (!confirm('Are you sure you want to submit? You cannot change your answers after submission.')) {
      return;
    }

    if (!submission?._id) {
      toast.error('Submission not found');
      return;
    }

    if (isSubmitting) {
      return; // Prevent multiple submissions
    }

    setIsSubmitting(true);
    setSubmitting(true);
    
    try {
      // Prepare answers array - ensure proper formatting
      const validAnswers = Object.entries(answers)
        .filter(([questionId, selectedOption]) => {
          // Validate questionId - handle both string and object IDs
          let qId = questionId;
          if (typeof questionId === 'object' && questionId !== null) {
            qId = questionId.toString();
          }
          qId = String(qId).trim();
          if (!qId || qId === '' || qId === 'undefined' || qId === 'null') {
            return false;
          }

          // Validate selectedOption
          if (selectedOption === undefined || selectedOption === null) {
            return false;
          }
          const num = parseInt(String(selectedOption), 10);
          return !isNaN(num) && num >= 0;
        })
        .map(([questionId, selectedOption]) => {
          // Convert questionId to string (handle ObjectId objects)
          let qId = questionId;
          if (typeof questionId === 'object' && questionId !== null) {
            qId = questionId.toString();
          }
          qId = String(qId).trim();

          // Convert selectedOption to integer
          const opt = parseInt(String(selectedOption), 10);

          return {
            questionId: qId,
            selectedOption: opt,
          };
        });

      // Validate we have answers
      if (validAnswers.length === 0) {
        toast.error('Please answer at least one question before submitting');
        setSubmitting(false);
        return;
      }

      // Validate submissionId
      let submissionId = submission._id;
      if (typeof submissionId === 'object' && submissionId !== null) {
        submissionId = submissionId.toString();
      }
      submissionId = String(submissionId).trim();

      if (!submissionId || submissionId === '' || submissionId === 'undefined') {
        toast.error('Invalid submission ID');
        setSubmitting(false);
        return;
      }

      const payload = {
        submissionId: submissionId,
        answers: validAnswers,
      };

      console.log('Submitting assessment:', {
        submissionId: payload.submissionId,
        answersCount: payload.answers.length,
        sampleAnswer: payload.answers[0],
      });
      
      await api.post('/submissions/submit', payload);
      setHasSubmitted(true);
      toast.success('Assessment submitted successfully! 🎉');
      navigate(`/submissions/${submission._id}/result`);
    } catch (error: any) {
      console.error('Submit error:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      
      let errorMessage = 'Failed to submit assessment';
      if (error.response?.data?.errors && Array.isArray(error.response.data.errors)) {
        const validationErrors = error.response.data.errors.map((e: any) => 
          e.message || `${e.field}: ${e.message || 'Invalid'}`
        ).join(', ');
        errorMessage = `Validation error: ${validationErrors}`;
      } else if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.data?.details) {
        errorMessage = error.response.data.details;
      }
      
      toast.error(errorMessage, { duration: 5000 });
    } finally {
      setIsSubmitting(false);
      setSubmitting(false);
    }
  };

  const handleAutoSubmit = async () => {
    if (!submission?._id || hasSubmitted || isSubmitting || autoSubmitAttempted) {
      return; // Prevent multiple auto-submissions
    }

    setAutoSubmitAttempted(true);
    setIsSubmitting(true);
    setSubmitting(true);

    try {
      const validAnswers = Object.entries(answers)
        .filter(([questionId, selectedOption]) => {
          let qId = questionId;
          if (typeof questionId === 'object' && questionId !== null) {
            qId = questionId.toString();
          }
          qId = String(qId).trim();
          if (!qId || qId === '' || qId === 'undefined' || qId === 'null') return false;
          if (selectedOption === undefined || selectedOption === null) return false;
          const num = parseInt(String(selectedOption), 10);
          return !isNaN(num) && num >= 0;
        })
        .map(([questionId, selectedOption]) => {
          let qId = questionId;
          if (typeof questionId === 'object' && questionId !== null) {
            qId = questionId.toString();
          }
          return {
            questionId: String(qId).trim(),
            selectedOption: parseInt(String(selectedOption), 10),
          };
        });

      let submissionId = submission._id;
      if (typeof submissionId === 'object' && submissionId !== null) {
        submissionId = submissionId.toString();
      }

      await api.post('/submissions/submit', {
        submissionId: String(submissionId).trim(),
        answers: validAnswers,
      });
      setHasSubmitted(true);
      toast.success('Time up! Assessment auto-submitted ⏰', {
        icon: '⏰',
        duration: 5000,
      });
      navigate(`/submissions/${submission._id}/result`);
    } catch (error: any) {
      console.error('Auto-submit failed:', error.response?.data || error);
      
      // Only show error once, and provide helpful message
      if (error.code === 'ERR_NETWORK' || error.message?.includes('ERR_CONNECTION_REFUSED')) {
        toast.error('Cannot connect to server. Please submit manually before time runs out.', { 
          duration: 10000,
          id: 'auto-submit-error' // Use toast ID to prevent duplicates
        });
      } else {
        toast.error('Failed to auto-submit. Please submit manually.', { 
          duration: 8000,
          id: 'auto-submit-error'
        });
      }
      // Reset flags so user can try manually
      setIsSubmitting(false);
      setSubmitting(false);
      setAutoSubmitAttempted(false);
    }
  };

  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || seconds < 0) {
      return '0:00';
    }
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getTimeColor = () => {
    if (isNaN(timeRemaining) || timeRemaining <= 0) return 'text-gray-400';
    if (timeRemaining < 300) return 'text-red-600';
    if (timeRemaining < 600) return 'text-yellow-600';
    return 'text-primary-600';
  };

  const questions = assessment?.questions || [];
  const currentQuestion = questions[currentQuestionIndex];
  const answeredCount = Object.keys(answers).length;
  const totalQuestions = questions.length;

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center items-center h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-4 border-primary-200 border-t-primary-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading assessment...</p>
          </div>
        </div>
      </Layout>
    );
  }

  if (!assessment || !submission) {
    return (
      <Layout>
        <div className="text-center py-16">
          <div className="text-6xl mb-4">❌</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Assessment not found</h2>
          <p className="text-gray-600">The assessment link may be invalid or expired.</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-5xl mx-auto animate-fade-in">
        {/* Header Card */}
        <div className="card-modern mb-6 bg-gradient-to-r from-primary-50 to-primary-100 border-primary-200">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-1">{assessment.title}</h1>
              {assessment.jobId?.title && (
                <p className="text-gray-600 flex items-center">
                  <span className="mr-2">💼</span>
                  {assessment.jobId.title}
                </p>
              )}
            </div>
            <div className="flex items-center space-x-6">
              <div className="text-center">
                <div className={`text-4xl font-bold ${getTimeColor()} transition-colors`}>
                  {assessment?.duration ? formatTime(timeRemaining) : '--:--'}
                </div>
                <div className="text-sm text-gray-600 mt-1">
                  {assessment?.duration ? 'Time Remaining' : 'Loading...'}
                </div>
                {assessment?.duration && (
                  <div className="text-xs text-gray-500 mt-1">
                    Total: {assessment.duration} min
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="card-modern mb-6">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold text-gray-700">
              Progress: {answeredCount} / {totalQuestions} answered
            </span>
            <span className="text-sm font-semibold text-primary-600">
              {Math.round((answeredCount / totalQuestions) * 100)}%
            </span>
          </div>
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${(answeredCount / totalQuestions) * 100}%` }}
            ></div>
          </div>
        </div>

        {/* Question Navigation */}
        {questions.length > 1 && (
          <div className="card-modern mb-6">
            <div className="flex flex-wrap gap-2">
              {questions.map((q: any, index: number) => {
                const qId = normalizeQuestionId(q._id);
                const isAnswered = answers[qId] !== undefined;
                const isCurrent = index === currentQuestionIndex;
                return (
                  <button
                    key={q._id}
                    onClick={() => setCurrentQuestionIndex(index)}
                    className={`w-10 h-10 rounded-lg font-semibold transition-all duration-200 ${
                      isCurrent
                        ? 'bg-primary-600 text-white shadow-lg scale-110'
                        : isAnswered
                        ? 'bg-green-100 text-green-800 hover:bg-green-200'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {index + 1}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Current Question */}
        {currentQuestion && (
          <div className="card-modern mb-6 animate-slide-in">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center text-white font-bold text-xl">
                  {currentQuestionIndex + 1}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Question {currentQuestionIndex + 1} of {totalQuestions}</h2>
                  <p className="text-sm text-gray-500">{currentQuestion.points} points</p>
                </div>
              </div>
            </div>

            <div className="mb-6">
              <p className="text-lg text-gray-900 leading-relaxed">{currentQuestion.question}</p>
            </div>

            <div className="space-y-3">
              {currentQuestion.options.map((option: string, optIndex: number) => {
                const qId = normalizeQuestionId(currentQuestion._id);
                const isSelected = answers[qId] === optIndex;
                return (
                  <label
                    key={optIndex}
                    className={`flex items-center p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
                      isSelected
                        ? 'border-primary-500 bg-primary-50 shadow-md'
                        : 'border-gray-200 hover:border-primary-300 hover:bg-gray-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name={`question-${qId}`}
                      checked={isSelected}
                      onChange={() => handleAnswer(qId, optIndex)}
                      className="w-5 h-5 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="ml-4 text-gray-900 flex-1">{option}</span>
                    {isSelected && (
                      <span className="text-primary-600 text-xl">✓</span>
                    )}
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {/* Navigation & Submit */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex gap-3">
            {currentQuestionIndex > 0 && (
              <button
                onClick={() => setCurrentQuestionIndex(currentQuestionIndex - 1)}
                className="btn-secondary flex items-center space-x-2"
              >
                <span>←</span>
                <span>Previous</span>
              </button>
            )}
            {currentQuestionIndex < questions.length - 1 && (
              <button
                onClick={() => setCurrentQuestionIndex(currentQuestionIndex + 1)}
                className="btn-primary flex items-center space-x-2"
              >
                <span>Next</span>
                <span>→</span>
              </button>
            )}
          </div>

          <button
            onClick={handleSubmit}
            disabled={submitting || timeRemaining === 0 || hasSubmitted || isSubmitting}
            className="btn-primary bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 flex items-center space-x-2 disabled:opacity-50"
          >
            {submitting ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                <span>Submitting...</span>
              </>
            ) : (
              <>
                <span>✅</span>
                <span>Submit Assessment</span>
              </>
            )}
          </button>
        </div>

        {/* Warning for tab switches */}
        {tabSwitches > 0 && (
          <div className="mt-6 card-modern bg-yellow-50 border-yellow-200">
            <p className="text-sm text-yellow-800 flex items-center">
              <span className="mr-2">⚠️</span>
              Warning: You have switched tabs {tabSwitches} time(s). Excessive tab switching may be flagged.
            </p>
          </div>
        )}
      </div>
    </Layout>
  );
}
