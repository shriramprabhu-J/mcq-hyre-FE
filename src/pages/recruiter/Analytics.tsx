import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Layout } from '../../components/Layout';
import api from '../../utils/api';
import toast from 'react-hot-toast';

export default function Analytics() {
  const { id } = useParams();
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, [id]);

  const fetchAnalytics = async () => {
    try {
      const response = await api.get(`/analytics/assessment/${id}`);
      setAnalytics(response.data.data);
    } catch (error: any) {
      toast.error('Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      </Layout>
    );
  }

  if (!analytics) {
    return (
      <Layout>
        <div className="text-center">No analytics data available</div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-6xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold text-gray-900">Assessment Analytics</h1>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white shadow rounded-lg p-6">
            <h3 className="text-sm font-medium text-gray-500">Total Submissions</h3>
            <p className="text-3xl font-bold text-gray-900 mt-2">{analytics.totalSubmissions}</p>
          </div>
          <div className="bg-white shadow rounded-lg p-6">
            <h3 className="text-sm font-medium text-gray-500">Completed</h3>
            <p className="text-3xl font-bold text-gray-900 mt-2">{analytics.completedSubmissions}</p>
          </div>
          <div className="bg-white shadow rounded-lg p-6">
            <h3 className="text-sm font-medium text-gray-500">Average Score</h3>
            <p className="text-3xl font-bold text-gray-900 mt-2">{analytics.averageScore}%</p>
          </div>
          <div className="bg-white shadow rounded-lg p-6">
            <h3 className="text-sm font-medium text-gray-500">Pass Rate</h3>
            <p className="text-3xl font-bold text-gray-900 mt-2">{analytics.passRate}%</p>
          </div>
        </div>

        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-xl font-semibold mb-4">Score Distribution</h2>
          <div className="space-y-2">
            {Object.entries(analytics.scoreDistribution).map(([range, count]: [string, any]) => (
              <div key={range} className="flex items-center">
                <span className="w-24 text-sm text-gray-600">{range}%</span>
                <div className="flex-1 bg-gray-200 rounded-full h-6 mr-4">
                  <div
                    className="bg-primary-600 h-6 rounded-full flex items-center justify-center text-white text-xs"
                    style={{ width: `${(count / analytics.completedSubmissions) * 100}%` }}
                  >
                    {count}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-xl font-semibold mb-4">Top Performers</h2>
          <div className="space-y-2">
            {analytics.topPerformers.map((performer: any, index: number) => (
              <div key={index} className="flex justify-between items-center p-3 bg-gray-50 rounded">
                <span className="font-medium">#{index + 1}</span>
                <span className="text-gray-600">
                  {performer.correctAnswers}/{performer.totalQuestions} correct
                </span>
                <span className="font-bold text-primary-600">{performer.score}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
