import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Layout } from '../../components/Layout';
import api from '../../utils/api';
import toast from 'react-hot-toast';

export default function AssessmentResult() {
  const { id } = useParams();
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchResult();
  }, [id]);

  const fetchResult = async () => {
    try {
      const response = await api.get(`/submissions/${id}/result`);
      if (response.data.data) {
        setResult(response.data.data);
      } else {
        setTimeout(fetchResult, 3000);
      }
    } catch (error: any) {
      if (error.response?.status !== 404) {
        toast.error('Failed to load result');
      }
      setTimeout(fetchResult, 3000);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !result) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mb-4"></div>
          <p className="text-gray-600">Evaluating your assessment...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-white shadow rounded-lg p-6">
          <div className="text-center mb-6">
            <div
              className={`text-5xl font-bold mb-2 ${
                result.score >= 60 ? 'text-green-600' : 'text-red-600'
              }`}
            >
              {result.score}%
            </div>
            <p className="text-gray-600">
              {result.correctAnswers} out of {result.totalQuestions} questions correct
            </p>
            <div className="mt-4">
              <span
                className={`px-4 py-2 rounded-full text-sm font-semibold ${
                  result.score >= 60
                    ? 'bg-green-100 text-green-800'
                    : 'bg-red-100 text-red-800'
                }`}
              >
                {result.score >= 60 ? 'Passed' : 'Failed'}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white shadow rounded-lg p-6">
          <p className="text-gray-600 text-center">
            Detailed feedback is available to the recruiter. Thank you for completing the assessment!
          </p>
        </div>
      </div>
    </Layout>
  );
}
