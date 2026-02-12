import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Layout } from '../../components/Layout';
import api from '../../utils/api';
import toast from 'react-hot-toast';

export default function AssessmentDetails() {
  const { id } = useParams();
  const [assessment, setAssessment] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [inviteEmail, setInviteEmail] = useState('');
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [showBulkInvite, setShowBulkInvite] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<any>(null);
  const [editingAssessment, setEditingAssessment] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchAssessment();
  }, [id]);

  const fetchAssessment = async () => {
    try {
      const response = await api.get(`/assessments/${id}`);
      setAssessment(response.data.data);
    } catch (error: any) {
      toast.error('Failed to load assessment');
    } finally {
      setLoading(false);
    }
  };

  const sendInvite = async () => {
    if (!inviteEmail) {
      toast.error('Please enter an email');
      return;
    }

    // Warn if assessment is draft - it will be auto-published
    if (assessment?.status === 'draft') {
      if (!confirm('This assessment is in draft status. Sending an invite will automatically publish it. Continue?')) {
        return;
      }
    }

    try {
      await api.post('/assessments/send-invite', {
        assessmentId: id,
        candidateEmail: inviteEmail,
      });
      toast.success('Invite sent successfully! 📧');
      setInviteEmail('');
      // Refresh assessment to get updated status
      fetchAssessment();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to send invite');
    }
  };

  const sendBulkInvites = async () => {
    if (!csvFile) {
      toast.error('Please select a CSV file');
      return;
    }

    // Warn if assessment is draft - it will be auto-published
    if (assessment?.status === 'draft') {
      if (!confirm('This assessment is in draft status. Sending bulk invites will automatically publish it. Continue?')) {
        return;
      }
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('csvFile', csvFile);
      formData.append('assessmentId', id || '');

      const response = await api.post('/assessments/send-bulk-invites', formData);
      
      toast.success(response.data.message || `Bulk invites sent: ${response.data.successCount} successful, ${response.data.failCount} failed`);
      setCsvFile(null);
      setShowBulkInvite(false);
      
      const fileInput = document.getElementById('csvFileInput') as HTMLInputElement;
      if (fileInput) fileInput.value = '';
      
      // Refresh assessment to get updated status
      fetchAssessment();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to send bulk invites');
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.name.endsWith('.csv')) {
        toast.error('Please select a CSV file');
        return;
      }
      setCsvFile(file);
    }
  };

  const updateAssessment = async (updateData: any) => {
    try {
      await api.put(`/assessments/${id}`, updateData);
      toast.success('Assessment updated successfully! ✅');
      setEditingAssessment(false);
      fetchAssessment();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to update assessment');
    }
  };

  const updateQuestion = async (questionId: string, updateData: any) => {
    try {
      await api.put(`/assessments/questions/${questionId}`, {
        assessmentId: id,
        ...updateData,
      });
      toast.success('Question updated successfully! ✅');
      setEditingQuestion(null);
      fetchAssessment();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to update question');
    }
  };

  const deleteQuestion = async (questionId: string) => {
    if (!confirm('Are you sure you want to delete this question?')) return;

    try {
      await api.delete(`/assessments/questions/${questionId}?assessmentId=${id}`);
      toast.success('Question deleted successfully! 🗑️');
      fetchAssessment();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to delete question');
    }
  };

  const exportCSV = async () => {
    try {
      const response = await api.get(`/export/results/${id}/csv`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `assessment-${id}-results.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Results exported successfully! 📊');
    } catch (error: any) {
      toast.error('Failed to export results');
    }
  };

  const exportPDF = async () => {
    try {
      const response = await api.get(`/export/results/${id}/pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `assessment-${id}-results.html`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Results exported successfully! 📄');
    } catch (error: any) {
      toast.error('Failed to export results');
    }
  };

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

  if (!assessment) {
    return (
      <Layout>
        <div className="text-center py-16">
          <div className="text-6xl mb-4">❌</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Assessment not found</h2>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-6xl mx-auto space-y-6 animate-fade-in">
        {/* Header */}
        <div className="card-modern bg-gradient-to-r from-primary-50 to-primary-100 border-primary-200">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h1 className="text-4xl font-bold text-gray-900 mb-2">{assessment.title}</h1>
              {assessment.description && (
                <p className="text-gray-700">{assessment.description}</p>
              )}
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to={`/assessments/${id}/results`}
                className="btn-primary inline-flex items-center space-x-2"
              >
                <span>📊</span>
                <span>View Results</span>
              </Link>
              <Link
                to={`/analytics/assessment/${id}`}
                className="btn-primary bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 inline-flex items-center space-x-2"
              >
                <span>📈</span>
                <span>Analytics</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Assessment Details Card */}
        <div className="card-modern">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Assessment Details</h2>
            <button
              onClick={() => setEditingAssessment(!editingAssessment)}
              className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
                editingAssessment
                  ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  : 'btn-secondary'
              }`}
            >
              {editingAssessment ? '✕ Cancel' : '✏️ Edit'}
            </button>
          </div>
          {editingAssessment ? (
            <AssessmentEditForm assessment={assessment} onSave={updateAssessment} />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="p-4 bg-gray-50 rounded-xl">
                <p className="text-sm text-gray-600 mb-1">Status</p>
                <p className="text-lg font-bold capitalize text-gray-900">
                  <span className={`inline-block w-3 h-3 rounded-full mr-2 ${
                    assessment.status === 'published' ? 'bg-green-500' : 'bg-yellow-500'
                  }`}></span>
                  {assessment.status}
                </p>
              </div>
              <div className="p-4 bg-gray-50 rounded-xl">
                <p className="text-sm text-gray-600 mb-1">Duration</p>
                <p className="text-lg font-bold text-gray-900">{assessment.duration} minutes</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-xl">
                <p className="text-sm text-gray-600 mb-1">Total Questions</p>
                <p className="text-lg font-bold text-gray-900">{assessment.totalQuestions}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-xl">
                <p className="text-sm text-gray-600 mb-1">Total Points</p>
                <p className="text-lg font-bold text-gray-900">{assessment.totalPoints}</p>
              </div>
              {assessment.startDate && (
                <div className="p-4 bg-gray-50 rounded-xl">
                  <p className="text-sm text-gray-600 mb-1">Start Date</p>
                  <p className="text-lg font-bold text-gray-900">
                    {new Date(assessment.startDate).toLocaleDateString()}
                  </p>
                </div>
              )}
              {assessment.endDate && (
                <div className="p-4 bg-gray-50 rounded-xl">
                  <p className="text-sm text-gray-600 mb-1">End Date</p>
                  <p className="text-lg font-bold text-gray-900">
                    {new Date(assessment.endDate).toLocaleDateString()}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Invites Section */}
        <div className="card-modern">
          {assessment.status === 'draft' && (
            <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-xl">
              <p className="text-sm text-yellow-800 flex items-center">
                <span className="mr-2">⚠️</span>
                This assessment is in draft status. You can still send invites, but consider publishing it for better visibility.
              </p>
            </div>
          )}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
            <h2 className="text-2xl font-bold text-gray-900">Send Invites</h2>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setShowBulkInvite(!showBulkInvite)}
                  className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
                    showBulkInvite
                      ? 'bg-primary-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  {showBulkInvite ? '📧 Bulk Invite' : '📧 Bulk Invite'}
                </button>
                <button
                  onClick={exportCSV}
                  className="btn-secondary inline-flex items-center space-x-2"
                >
                  <span>📊</span>
                  <span>Export CSV</span>
                </button>
                <button
                  onClick={exportPDF}
                  className="btn-secondary inline-flex items-center space-x-2"
                >
                  <span>📄</span>
                  <span>Export PDF</span>
                </button>
              </div>
            </div>

            {showBulkInvite ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Upload CSV File with Email Addresses
                  </label>
                  <div className="relative">
                    <input
                      id="csvFileInput"
                      type="file"
                      accept=".csv"
                      onChange={handleFileChange}
                      className="input-modern"
                    />
                  </div>
                  <p className="mt-2 text-xs text-gray-500">
                    CSV format: First column should contain email addresses. Header row is optional.
                  </p>
                  {csvFile && (
                    <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                      <p className="text-sm text-green-800 flex items-center">
                        <span className="mr-2">✅</span>
                        Selected: {csvFile.name} ({(csvFile.size / 1024).toFixed(2)} KB)
                      </p>
                    </div>
                  )}
                </div>
                <button
                  onClick={sendBulkInvites}
                  disabled={!csvFile || uploading}
                  className="btn-primary inline-flex items-center space-x-2 disabled:opacity-50"
                >
                  {uploading ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      <span>Sending...</span>
                    </>
                  ) : (
                    <>
                      <span>📧</span>
                      <span>Send Bulk Invites</span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1 relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <span className="text-gray-400">📧</span>
                  </div>
                  <input
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="Candidate email address"
                    className="input-modern pl-12 w-full"
                    onKeyPress={(e) => e.key === 'Enter' && sendInvite()}
                  />
                </div>
                <button
                  onClick={sendInvite}
                  className="btn-primary inline-flex items-center space-x-2"
                >
                  <span>📤</span>
                  <span>Send Invite</span>
                </button>
              </div>
            )}

            {assessment.inviteToken && (
              <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-xl">
                <p className="text-sm font-semibold text-gray-700 mb-2">Invite Link:</p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    readOnly
                    value={`${window.location.origin}/assessment/${assessment.inviteToken}`}
                    className="input-modern flex-1 bg-white"
                  />
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(
                        `${window.location.origin}/assessment/${assessment.inviteToken}`
                      );
                      toast.success('Link copied to clipboard! 📋');
                    }}
                    className="btn-secondary inline-flex items-center justify-center space-x-2"
                  >
                    <span>📋</span>
                    <span>Copy</span>
                  </button>
                </div>
              </div>
            )}
        </div>

        {/* Questions Section */}
        {assessment.questions && assessment.questions.length > 0 && (
          <div className="card-modern">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Questions ({assessment.questions.length})
            </h2>
            <div className="space-y-6">
              {assessment.questions.map((q: any, index: number) => (
                <div
                  key={q._id}
                  className="p-6 border-2 border-gray-200 rounded-xl hover:border-primary-300 transition-all duration-200 bg-white"
                >
                  {editingQuestion?._id === q._id ? (
                    <QuestionEditForm
                      question={q}
                      onSave={(data) => updateQuestion(q._id, data)}
                      onCancel={() => setEditingQuestion(null)}
                    />
                  ) : (
                    <>
                      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-start space-x-3 mb-4">
                            <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg flex items-center justify-center text-white font-bold flex-shrink-0">
                              {index + 1}
                            </div>
                            <p className="text-lg font-semibold text-gray-900 flex-1">{q.question}</p>
                          </div>
                          <div className="ml-13 space-y-2">
                            {q.options.map((opt: string, optIndex: number) => (
                              <div
                                key={optIndex}
                                className={`p-3 rounded-lg border-2 ${
                                  optIndex === q.correctOption
                                    ? 'border-green-500 bg-green-50'
                                    : 'border-gray-200 bg-gray-50'
                                }`}
                              >
                                <span className="flex items-center">
                                  {optIndex === q.correctOption && (
                                    <span className="text-green-600 mr-2 font-bold">✓</span>
                                  )}
                                  <span className={optIndex === q.correctOption ? 'text-green-800 font-medium' : 'text-gray-700'}>
                                    {opt}
                                  </span>
                                </span>
                              </div>
                            ))}
                          </div>
                          <div className="mt-4 flex items-center space-x-4 text-sm text-gray-600">
                            <span className="flex items-center">
                              <span className="mr-1">⭐</span>
                              {q.points} points
                            </span>
                          </div>
                        </div>
                        <div className="flex gap-2 lg:flex-col">
                          <button
                            onClick={() => setEditingQuestion(q)}
                            className="btn-secondary px-4 py-2 text-sm inline-flex items-center space-x-1"
                          >
                            <span>✏️</span>
                            <span>Edit</span>
                          </button>
                          <button
                            onClick={() => deleteQuestion(q._id)}
                            className="btn-danger px-4 py-2 text-sm inline-flex items-center space-x-1"
                          >
                            <span>🗑️</span>
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}

function AssessmentEditForm({ assessment, onSave }: any) {
  const [formData, setFormData] = useState({
    title: assessment.title,
    description: assessment.description || '',
    duration: assessment.duration,
    passingScore: assessment.passingScore || 60,
    startDate: assessment.startDate ? new Date(assessment.startDate).toISOString().slice(0, 16) : '',
    endDate: assessment.endDate ? new Date(assessment.endDate).toISOString().slice(0, 16) : '',
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave({
          ...formData,
          startDate: formData.startDate ? new Date(formData.startDate).toISOString() : null,
          endDate: formData.endDate ? new Date(formData.endDate).toISOString() : null,
        });
      }}
      className="space-y-5"
    >
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">Title</label>
        <input
          type="text"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          className="input-modern"
          required
        />
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">Description</label>
        <textarea
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          className="input-modern"
          rows={3}
        />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Duration (minutes)</label>
          <input
            type="number"
            value={formData.duration}
            onChange={(e) => setFormData({ ...formData, duration: parseInt(e.target.value) })}
            className="input-modern"
            min={5}
            max={300}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Passing Score (%)</label>
          <input
            type="number"
            value={formData.passingScore}
            onChange={(e) => setFormData({ ...formData, passingScore: parseInt(e.target.value) })}
            className="input-modern"
            min={0}
            max={100}
          />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Start Date</label>
          <input
            type="datetime-local"
            value={formData.startDate}
            onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
            className="input-modern"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">End Date</label>
          <input
            type="datetime-local"
            value={formData.endDate}
            onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
            className="input-modern"
          />
        </div>
      </div>
      <div className="flex gap-3">
        <button type="submit" className="btn-primary inline-flex items-center space-x-2">
          <span>💾</span>
          <span>Save Changes</span>
        </button>
      </div>
    </form>
  );
}

function QuestionEditForm({ question, onSave, onCancel }: any) {
  const [formData, setFormData] = useState({
    question: question.question,
    options: [...question.options],
    correctOption: question.correctOption,
    points: question.points || 1,
  });

  const updateOption = (index: number, value: string) => {
    const newOptions = [...formData.options];
    newOptions[index] = value;
    setFormData({ ...formData, options: newOptions });
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave(formData);
      }}
      className="space-y-4"
    >
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">Question</label>
        <textarea
          value={formData.question}
          onChange={(e) => setFormData({ ...formData, question: e.target.value })}
          className="input-modern"
          rows={3}
          required
        />
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-3">Options</label>
        {formData.options.map((opt: string, index: number) => (
          <div key={index} className="mb-3 flex items-center gap-3">
            <input
              type="radio"
              checked={formData.correctOption === index}
              onChange={() => setFormData({ ...formData, correctOption: index })}
              className="w-5 h-5 text-primary-600"
            />
            <input
              type="text"
              value={opt}
              onChange={(e) => updateOption(index, e.target.value)}
              className="input-modern flex-1"
              required
            />
          </div>
        ))}
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">Points</label>
        <input
          type="number"
          value={formData.points}
          onChange={(e) => setFormData({ ...formData, points: parseInt(e.target.value) })}
          className="input-modern"
          min={1}
          required
        />
      </div>
      <div className="flex gap-3">
        <button type="submit" className="btn-primary inline-flex items-center space-x-2">
          <span>💾</span>
          <span>Save</span>
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="btn-secondary inline-flex items-center space-x-2"
        >
          <span>✕</span>
          <span>Cancel</span>
        </button>
      </div>
    </form>
  );
}
