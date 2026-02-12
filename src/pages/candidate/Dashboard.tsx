import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Layout } from '../../components/Layout';
import api from '../../utils/api';
import toast from 'react-hot-toast';

interface Submission {
  _id: string;
  assessmentId: {
    title: string;
    inviteToken?: string;
  };
  jobId?: {
    title: string;
  };
  status: string;
  submittedAt?: string;
  createdAt: string;
}

export default function CandidateDashboard() {
  const navigate = useNavigate();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteToken, setInviteToken] = useState('');
  const [processingInvite, setProcessingInvite] = useState(false);

  useEffect(() => {
    fetchSubmissions();
  }, []);

  const fetchSubmissions = async () => {
    try {
      const response = await api.get('/submissions?limit=10');
      setSubmissions(response.data.data.submissions);
    } catch (error: any) {
      toast.error('Failed to load submissions');
    } finally {
      setLoading(false);
    }
  };

  const handleStartAssessment = async () => {
    if (!inviteToken.trim()) {
      toast.error('Please enter an invite token');
      return;
    }

    setProcessingInvite(true);
    try {
      navigate(`/assessment/${inviteToken.trim()}`);
    } catch (error: any) {
      toast.error('Invalid invite token');
    } finally {
      setProcessingInvite(false);
    }
  };

  const extractTokenFromLink = (link: string) => {
    const match = link.match(/\/assessment\/([a-f0-9-]+)/i);
    return match ? match[1] : link.trim();
  };

  const handlePasteInviteLink = async () => {
    try {
      const text = await navigator.clipboard.readText();
      const token = extractTokenFromLink(text);
      setInviteToken(token);
      toast.success('Invite token extracted from clipboard');
    } catch (error) {
      toast.error('Could not read from clipboard');
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      in_progress: { bg: 'bg-blue-100', text: 'text-blue-800', icon: '⏳', label: 'In Progress' },
      submitted: { bg: 'bg-yellow-100', text: 'text-yellow-800', icon: '⏱️', label: 'Evaluating' },
      evaluated: { bg: 'bg-green-100', text: 'text-green-800', icon: '✅', label: 'Completed' },
    };
    const config = statusConfig[status as keyof typeof statusConfig] || { bg: 'bg-gray-100', text: 'text-gray-800', icon: '📋', label: status };
    return (
      <span className={`badge ${config.bg} ${config.text} flex items-center space-x-1`}>
        <span>{config.icon}</span>
        <span>{config.label}</span>
      </span>
    );
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center items-center h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-4 border-primary-200 border-t-primary-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading your assessments...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-8 animate-fade-in">
        {/* Header */}
        <div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">My Dashboard</h1>
          <p className="text-gray-600">Manage your assessments and track your progress</p>
        </div>

        {/* Start New Assessment Card */}
        <div className="card-modern bg-gradient-to-br from-primary-50 to-primary-100 border-primary-200">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Start New Assessment</h2>
              <p className="text-gray-600">
                Enter the invite token or paste the invite link to begin
              </p>
            </div>
            <div className="text-5xl">🚀</div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <span className="text-gray-400">🔗</span>
              </div>
              <input
                type="text"
                value={inviteToken}
                onChange={(e) => setInviteToken(e.target.value)}
                placeholder="Enter invite token or paste invite link"
                className="input-modern pl-12 w-full"
                onKeyPress={(e) => e.key === 'Enter' && handleStartAssessment()}
              />
            </div>
            <button
              onClick={handlePasteInviteLink}
              className="btn-secondary flex items-center justify-center space-x-2"
            >
              <span>📋</span>
              <span>Paste</span>
            </button>
            <button
              onClick={handleStartAssessment}
              disabled={processingInvite || !inviteToken.trim()}
              className="btn-primary flex items-center justify-center space-x-2"
            >
              {processingInvite ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  <span>Starting...</span>
                </>
              ) : (
                <>
                  <span>Start Assessment</span>
                  <span>→</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* My Assessments */}
        <div className="card-modern">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">My Assessments</h2>
          {submissions.length === 0 ? (
            <div className="text-center py-16">
              <div className="text-7xl mb-6">📚</div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No assessments yet</h3>
              <p className="text-gray-600 mb-6">
                Use an invite link above to start your first assessment
              </p>
              <div className="inline-flex items-center space-x-2 text-sm text-gray-500 bg-gray-50 px-4 py-2 rounded-lg">
                <span>💡</span>
                <span>Ask your recruiter for an assessment invite link</span>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {submissions.map((submission) => (
                <div
                  key={submission._id}
                  className="p-6 rounded-xl border-2 border-gray-200 hover:border-primary-300 hover:shadow-lg transition-all duration-200 bg-white"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <h3 className="text-xl font-bold text-gray-900 mb-1">
                            {submission.assessmentId?.title}
                          </h3>
                          {submission.jobId?.title && (
                            <p className="text-sm text-gray-600 flex items-center">
                              <span className="mr-2">💼</span>
                              {submission.jobId.title}
                            </p>
                          )}
                        </div>
                        {getStatusBadge(submission.status)}
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
                        {submission.submittedAt && (
                          <span className="flex items-center">
                            <span className="mr-2">📅</span>
                            Submitted: {new Date(submission.submittedAt).toLocaleDateString()}
                          </span>
                        )}
                        <span className="flex items-center">
                          <span className="mr-2">🕐</span>
                          Started: {new Date(submission.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      {submission.status === 'in_progress' && submission.assessmentId?.inviteToken && (
                        <Link
                          to={`/assessment/${submission.assessmentId.inviteToken}`}
                          className="btn-primary inline-flex items-center justify-center space-x-2"
                        >
                          <span>▶️</span>
                          <span>Continue</span>
                        </Link>
                      )}
                      {submission.status === 'evaluated' && (
                        <Link
                          to={`/submissions/${submission._id}/result`}
                          className="btn-primary bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 inline-flex items-center justify-center space-x-2"
                        >
                          <span>📊</span>
                          <span>View Result</span>
                        </Link>
                      )}
                      {submission.status === 'submitted' && (
                        <div className="px-6 py-3 bg-yellow-50 border-2 border-yellow-200 text-yellow-800 rounded-lg text-center font-medium">
                          <span className="flex items-center justify-center space-x-2">
                            <span className="animate-pulse">⏱️</span>
                            <span>Evaluating...</span>
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
