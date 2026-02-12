import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '../../components/Layout';
import api from '../../utils/api';
import toast from 'react-hot-toast';

interface Job {
  _id: string;
  title: string;
  description: string;
  status: string;
  createdAt: string;
}

interface Assessment {
  _id: string;
  title: string;
  status: string;
  totalQuestions: number;
  createdAt: string;
  jobId?: {
    title: string;
  };
}

export default function RecruiterDashboard() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [allAssessments, setAllAssessments] = useState<Assessment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [stats, setStats] = useState({
    totalAssessments: 0,
    publishedAssessments: 0,
    totalSubmissions: 0,
  });

  useEffect(() => {
    fetchData();
    fetchStats();
  }, []);

  useEffect(() => {
    filterAssessments();
  }, [searchQuery, statusFilter, allAssessments]);

  const fetchData = async () => {
    try {
      const [jobsRes, assessmentsRes] = await Promise.all([
        api.get('/jobs?limit=5'),
        api.get('/assessments?limit=100'),
      ]);

      setJobs(jobsRes.data.data.jobs);
      setAllAssessments(assessmentsRes.data.data.assessments);
      setAssessments(assessmentsRes.data.data.assessments.slice(0, 5));
    } catch (error: any) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.get('/analytics/dashboard');
      setStats(response.data.data);
    } catch (error) {
      // Stats are optional, fail silently
    }
  };

  const filterAssessments = () => {
    let filtered = [...allAssessments];

    if (searchQuery) {
      filtered = filtered.filter(
        (a) =>
          a.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          a.jobId?.title?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (statusFilter) {
      filtered = filtered.filter((a) => a.status === statusFilter);
    }

    setAssessments(filtered.slice(0, 5));
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center items-center h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-4 border-primary-200 border-t-primary-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading dashboard...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-8 animate-fade-in">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">Dashboard</h1>
            <p className="text-gray-600">Welcome back! Here's what's happening with your assessments.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/assessments/create"
              className="btn-primary inline-flex items-center space-x-2"
            >
              <span>➕</span>
              <span>Create Assessment</span>
            </Link>
            <Link
              to="/jobs/create"
              className="btn-secondary inline-flex items-center space-x-2"
            >
              <span>💼</span>
              <span>Create Job</span>
            </Link>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="card-modern card-hover bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-600 mb-1">Total Assessments</p>
                <p className="text-3xl font-bold text-blue-900">{stats.totalAssessments}</p>
              </div>
              <div className="w-16 h-16 bg-blue-500 rounded-xl flex items-center justify-center">
                <span className="text-3xl">📊</span>
              </div>
            </div>
          </div>

          <div className="card-modern card-hover bg-gradient-to-br from-green-50 to-green-100 border-green-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-green-600 mb-1">Published</p>
                <p className="text-3xl font-bold text-green-900">{stats.publishedAssessments}</p>
              </div>
              <div className="w-16 h-16 bg-green-500 rounded-xl flex items-center justify-center">
                <span className="text-3xl">✅</span>
              </div>
            </div>
          </div>

          <div className="card-modern card-hover bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-purple-600 mb-1">Total Submissions</p>
                <p className="text-3xl font-bold text-purple-900">{stats.totalSubmissions}</p>
              </div>
              <div className="w-16 h-16 bg-purple-500 rounded-xl flex items-center justify-center">
                <span className="text-3xl">📝</span>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Jobs & Assessments */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Jobs */}
          <div className="card-modern">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Recent Jobs</h2>
              <Link
                to="/jobs"
                className="text-sm font-medium text-primary-600 hover:text-primary-700 transition-colors"
              >
                View all →
              </Link>
            </div>
            {jobs.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">💼</div>
                <p className="text-gray-500 mb-4">No jobs yet</p>
                <Link to="/jobs/create" className="btn-secondary inline-flex items-center space-x-2">
                  <span>Create Your First Job</span>
                  <span>→</span>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {jobs.map((job) => (
                  <Link
                    key={job._id}
                    to={`/jobs/${job._id}`}
                    className="block p-4 rounded-lg border border-gray-200 hover:border-primary-300 hover:bg-primary-50 transition-all duration-200 group"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 group-hover:text-primary-700 transition-colors">
                          {job.title}
                        </h3>
                        <p className="text-sm text-gray-500 mt-1 line-clamp-2">{job.description}</p>
                      </div>
                      <span className={`badge badge-info ml-3 capitalize`}>{job.status}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Recent Assessments */}
          <div className="card-modern">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Recent Assessments</h2>
              <Link
                to="/assessments"
                className="text-sm font-medium text-primary-600 hover:text-primary-700 transition-colors"
              >
                View all →
              </Link>
            </div>

            {/* Search & Filter */}
            <div className="mb-4 space-y-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="🔍 Search assessments..."
                className="input-modern w-full"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="input-modern w-full"
              >
                <option value="">All Status</option>
                <option value="draft">📝 Draft</option>
                <option value="published">✅ Published</option>
              </select>
            </div>

            {assessments.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">📋</div>
                <p className="text-gray-500 mb-4">No assessments found</p>
                <Link to="/assessments/create" className="btn-primary inline-flex items-center space-x-2">
                  <span>Create Your First Assessment</span>
                  <span>✨</span>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {assessments.map((assessment) => (
                  <Link
                    key={assessment._id}
                    to={`/assessments/${assessment._id}`}
                    className="block p-4 rounded-lg border border-gray-200 hover:border-primary-300 hover:bg-primary-50 transition-all duration-200 group"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 group-hover:text-primary-700 transition-colors">
                          {assessment.title}
                        </h3>
                        <div className="flex items-center space-x-3 mt-2 text-sm text-gray-500">
                          <span className="flex items-center">
                            <span className="mr-1">❓</span>
                            {assessment.totalQuestions} questions
                          </span>
                          <span className="flex items-center capitalize">
                            <span className={`w-2 h-2 rounded-full mr-2 ${
                              assessment.status === 'published' ? 'bg-green-500' : 'bg-yellow-500'
                            }`}></span>
                            {assessment.status}
                          </span>
                        </div>
                      </div>
                      <span className="text-primary-600 group-hover:text-primary-700 ml-3">→</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
