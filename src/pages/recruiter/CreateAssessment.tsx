import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Layout } from '../../components/Layout';
import api from '../../utils/api';
import toast from 'react-hot-toast';

interface QuestionGenerationForm {
  topic: string;
  subtopic: string;
  level: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  numberOfQuestions: number;
}

export default function CreateAssessment() {
  const navigate = useNavigate();
  const [generating, setGenerating] = useState(false);
  const [assessmentId, setAssessmentId] = useState<string | null>(null);
  const [generatedCount, setGeneratedCount] = useState(0);

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<QuestionGenerationForm>();

  const selectedLevel = watch('level');
  const numberOfQuestions = watch('numberOfQuestions') || 10;

  const onGenerate = async (data: QuestionGenerationForm) => {
    setGenerating(true);
    try {
      const payload = {
        topic: data.topic.trim(),
        subtopic: data.subtopic.trim(),
        level: data.level,
        numberOfQuestions: parseInt(data.numberOfQuestions.toString()),
      };

      const response = await api.post('/assessments/create-and-generate', payload);

      setAssessmentId(response.data.data.assessment._id);
      setGeneratedCount(response.data.data.generated);
      toast.success(`Successfully generated ${response.data.data.generated} questions! 🎉`);
    } catch (error: any) {
      let errorMessage = 'Failed to generate assessment';
      if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.response?.data?.errors && Array.isArray(error.response.data.errors)) {
        errorMessage = error.response.data.errors.map((e: any) => e.message || e).join(', ');
      }
      toast.error(errorMessage, { duration: 5000 });
    } finally {
      setGenerating(false);
    }
  };

  const publishAndGenerateLink = async () => {
    if (!assessmentId) return;

    try {
      const publishResponse = await api.post(`/assessments/${assessmentId}/publish`);
      const result = publishResponse.data.data;
      const assessment = result.assessment || result;
      const inviteToken = result.inviteToken || assessment.inviteToken;

      if (inviteToken) {
        const inviteLink = `${window.location.origin}/assessment/${inviteToken}`;

        try {
          await navigator.clipboard.writeText(inviteLink);
          toast.success('Assessment published! Invite link copied to clipboard 📋');
        } catch (clipboardError) {
          toast.success('Assessment published successfully!');
          toast.success(`Invite Link: ${inviteLink}`, {
            duration: 10000,
          });
        }

        setTimeout(() => {
          navigate(`/assessments/${assessmentId}`);
        }, 2000);
      } else {
        toast.success('Assessment published successfully!');
        navigate(`/assessments/${assessmentId}`);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to publish assessment');
    }
  };

  if (assessmentId) {
    return (
      <Layout>
        <div className="max-w-3xl mx-auto animate-fade-in">
          <div className="space-y-6">
            {/* Success Card */}
            <div className="card-modern bg-gradient-to-br from-green-50 to-green-100 border-green-300">
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0">
                  <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center">
                    <span className="text-3xl">✅</span>
                  </div>
                </div>
                <div className="flex-1">
                  <h3 className="text-2xl font-bold text-green-900 mb-2">
                    Successfully Generated {generatedCount} Questions!
                  </h3>
                  <p className="text-green-700">
                    Your assessment has been created and AI-generated questions are ready to use.
                  </p>
                </div>
              </div>
            </div>

            {/* Next Steps */}
            <div className="card-modern">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Next Steps</h2>
              <div className="space-y-4">
                <button
                  onClick={publishAndGenerateLink}
                  className="btn-primary w-full flex items-center justify-center space-x-2 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800"
                >
                  <span>🚀</span>
                  <span>Publish Assessment & Generate Invite Link</span>
                </button>
                <button
                  onClick={() => navigate(`/assessments/${assessmentId}`)}
                  className="btn-secondary w-full flex items-center justify-center space-x-2"
                >
                  <span>👁️</span>
                  <span>View Assessment Details</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  const levelConfig = {
    beginner: { color: 'from-green-500 to-green-600', icon: '🌱', label: 'Beginner' },
    intermediate: { color: 'from-yellow-500 to-yellow-600', icon: '📚', label: 'Intermediate' },
    advanced: { color: 'from-orange-500 to-orange-600', icon: '🔥', label: 'Advanced' },
    expert: { color: 'from-red-500 to-red-600', icon: '⚡', label: 'Expert' },
  };

  return (
    <Layout>
      <div className="max-w-3xl mx-auto animate-fade-in">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Create Assessment</h1>
          <p className="text-gray-600 text-lg">
            Enter details below and let AI generate questions for you automatically
          </p>
        </div>

        {/* Form Card */}
        <div className="card-modern">
          <div className="mb-6 pb-6 border-b border-gray-200">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center">
                <span className="text-2xl">🤖</span>
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">AI Question Generator</h2>
                <p className="text-sm text-gray-600">Powered by Google Gemini AI</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit(onGenerate)} className="space-y-6">
            {/* Topic */}
            <div>
              <label htmlFor="topic" className="block text-sm font-semibold text-gray-700 mb-2">
                Topic <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <span className="text-gray-400">📖</span>
                </div>
                <input
                  {...register('topic', { required: 'Topic is required', minLength: 2 })}
                  type="text"
                  id="topic"
                  placeholder="e.g., Python Programming, JavaScript, Data Structures"
                  className="input-modern pl-12"
                />
              </div>
              {errors.topic && (
                <p className="mt-2 text-sm text-red-600 flex items-center">
                  <span className="mr-1">⚠️</span>
                  {errors.topic.message}
                </p>
              )}
            </div>

            {/* Subtopic */}
            <div>
              <label htmlFor="subtopic" className="block text-sm font-semibold text-gray-700 mb-2">
                Subtopic <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <span className="text-gray-400">📝</span>
                </div>
                <input
                  {...register('subtopic', { required: 'Subtopic is required', minLength: 2 })}
                  type="text"
                  id="subtopic"
                  placeholder="e.g., Arrays, Functions, OOP Concepts"
                  className="input-modern pl-12"
                />
              </div>
              {errors.subtopic && (
                <p className="mt-2 text-sm text-red-600 flex items-center">
                  <span className="mr-1">⚠️</span>
                  {errors.subtopic.message}
                </p>
              )}
            </div>

            {/* Level & Questions Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Difficulty Level */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Difficulty Level <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['beginner', 'intermediate', 'advanced', 'expert'] as const).map((level) => {
                    const config = levelConfig[level];
                    const isSelected = selectedLevel === level;
                    return (
                      <label
                        key={level}
                        className={`relative flex flex-col items-center p-4 border-2 rounded-xl cursor-pointer transition-all duration-200 ${
                          isSelected
                            ? 'border-primary-600 bg-primary-50 shadow-md'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <input
                          {...register('level', { required: 'Level is required' })}
                          type="radio"
                          value={level}
                          className="sr-only"
                        />
                        <span className="text-2xl mb-2">{config.icon}</span>
                        <span className="text-xs font-semibold text-gray-900">{config.label}</span>
                      </label>
                    );
                  })}
                </div>
                {errors.level && (
                  <p className="mt-2 text-sm text-red-600 flex items-center">
                    <span className="mr-1">⚠️</span>
                    {errors.level.message}
                  </p>
                )}
              </div>

              {/* Number of Questions */}
              <div>
                <label htmlFor="numberOfQuestions" className="block text-sm font-semibold text-gray-700 mb-2">
                  Number of Questions <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <span className="text-gray-400">❓</span>
                  </div>
                  <input
                    {...register('numberOfQuestions', {
                      required: 'Number of questions is required',
                      min: { value: 1, message: 'Minimum 1 question' },
                      max: { value: 50, message: 'Maximum 50 questions' },
                      valueAsNumber: true,
                    })}
                    type="number"
                    id="numberOfQuestions"
                    min="1"
                    max="50"
                    defaultValue={10}
                    className="input-modern pl-12"
                  />
                </div>
                {errors.numberOfQuestions && (
                  <p className="mt-2 text-sm text-red-600 flex items-center">
                    <span className="mr-1">⚠️</span>
                    {errors.numberOfQuestions.message}
                  </p>
                )}
                <div className="mt-3">
                  <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                    <span>1</span>
                    <span>50</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-gradient-to-r from-primary-500 to-primary-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${(numberOfQuestions / 50) * 100}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Generate Button */}
            <button
              type="submit"
              disabled={generating}
              className="btn-primary w-full flex items-center justify-center space-x-3 text-lg py-4"
            >
              {generating ? (
                <>
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
                  <span>Generating Questions with AI...</span>
                </>
              ) : (
                <>
                  <span>🤖</span>
                  <span>Generate Assessment</span>
                  <span>✨</span>
                </>
              )}
            </button>

            {/* Info */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm text-blue-800 flex items-start">
                <span className="mr-2">💡</span>
                <span>
                  AI will generate {numberOfQuestions} high-quality MCQ questions based on your topic and difficulty level.
                  This may take 30-60 seconds.
                </span>
              </p>
            </div>
          </form>
        </div>
      </div>
    </Layout>
  );
}
