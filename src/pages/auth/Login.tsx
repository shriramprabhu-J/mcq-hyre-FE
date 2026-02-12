import { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { GoogleLogin } from '@react-oauth/google';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';

interface LoginForm {
  email: string;
  password: string;
}

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

export default function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get('redirect');
  const login = useAuthStore((state) => state.login);
  const googleLogin = useAuthStore((state) => state.googleLogin);
  const [loading, setLoading] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>();

  const getDefaultRedirect = () => {
    const user = useAuthStore.getState().user;
    if (user?.role === 'recruiter') return '/dashboard/recruiter';
    return '/dashboard/candidate';
  };

  const handleGoogleSuccess = async (credential: string | undefined, role: 'recruiter' | 'candidate') => {
    if (!credential) {
      toast.error('Google sign-in failed: No credential received');
      return;
    }
    
    setLoading(true);
    try {
      await googleLogin(credential, role);
      if (redirectTo && (redirectTo.startsWith('/assessment/') || redirectTo.startsWith('/dashboard') || redirectTo.startsWith('/submissions'))) {
        navigate(redirectTo, { replace: true });
      } else {
        navigate(getDefaultRedirect(), { replace: true });
      }
      toast.success('Welcome! 🎉');
    } catch (error: any) {
      // Handle connection errors
      if (error.code === 'ERR_NETWORK' || error.message?.includes('ERR_CONNECTION_REFUSED')) {
        toast.error('Cannot connect to server. Please ensure the backend is running.');
        console.error('Backend connection error. Check if server is running on:', import.meta.env.VITE_API_URL || 'http://localhost:5000/api');
      } else {
        toast.error(error.response?.data?.error || error.message || 'Google sign-in failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data: LoginForm) => {
    setLoading(true);
    try {
      await login(data.email, data.password);
      if (redirectTo && (redirectTo.startsWith('/assessment/') || redirectTo.startsWith('/dashboard') || redirectTo.startsWith('/submissions'))) {
        navigate(redirectTo, { replace: true });
      } else {
        navigate(getDefaultRedirect(), { replace: true });
      }
      toast.success('Welcome back! 🎉');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-primary-50 via-white to-primary-50">
      <div className="max-w-md w-full animate-fade-in">
        {/* Logo & Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-primary-600 to-primary-800 rounded-2xl shadow-lg mb-4">
            <span className="text-3xl font-bold text-white">M</span>
          </div>
          <h2 className="text-4xl font-bold text-gray-900 mb-2">Welcome Back</h2>
          <p className="text-gray-600">Sign in to your account to continue</p>
        </div>

        {/* Login Card */}
        <div className="card-modern card-hover">
          <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
            {/* Email Field */}
            <div>
              <label htmlFor="email" className="block text-sm font-semibold text-gray-700 mb-2">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                  </svg>
                </div>
                <input
                  {...register('email', {
                    required: 'Email is required',
                    pattern: { value: /^\S+@\S+$/i, message: 'Invalid email' },
                  })}
                  type="email"
                  id="email"
                  className="input-modern pl-10"
                  placeholder="you@example.com"
                />
              </div>
              {errors.email && (
                <p className="mt-2 text-sm text-red-600 flex items-center">
                  <span className="mr-1">⚠️</span>
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <label htmlFor="password" className="block text-sm font-semibold text-gray-700 mb-2">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <input
                  {...register('password', {
                    required: 'Password is required',
                    minLength: { value: 8, message: 'Password must be at least 8 characters' },
                  })}
                  type="password"
                  id="password"
                  className="input-modern pl-10"
                  placeholder="••••••••"
                />
              </div>
              {errors.password && (
                <p className="mt-2 text-sm text-red-600 flex items-center">
                  <span className="mr-1">⚠️</span>
                  {errors.password.message}
                </p>
              )}
            </div>

            {/* Remember & Forgot */}
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                />
                <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-700">
                  Remember me
                </label>
              </div>
              <Link
                to="/forgot-password"
                className="text-sm font-medium text-primary-600 hover:text-primary-700 transition-colors"
              >
                Forgot password?
              </Link>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full flex items-center justify-center space-x-2"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <span>→</span>
                </>
              )}
            </button>
          </form>

          {/* Google Sign-In */}
          {googleClientId && (
            <>
              <div className="mt-6">
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-300"></div>
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-2 bg-white text-gray-500">Or continue with Google</span>
                  </div>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col items-center">
                  <span className="text-xs font-medium text-gray-600 mb-1">As Recruiter</span>
                  <GoogleLogin
                    theme="outline"
                    size="medium"
                    text="signin_with"
                    onSuccess={(res) => {
                      if (res.credential) {
                        handleGoogleSuccess(res.credential, 'recruiter');
                      } else {
                        toast.error('Google sign-in failed: No credential received');
                      }
                    }}
                    onError={() => {
                      toast.error('Google sign-in failed. Please try again.');
                    }}
                    useOneTap={false}
                    context="signin"
                  />
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-xs font-medium text-gray-600 mb-1">As Candidate</span>
                  <GoogleLogin
                    theme="outline"
                    size="medium"
                    text="signin_with"
                    onSuccess={(res) => {
                      if (res.credential) {
                        handleGoogleSuccess(res.credential, 'candidate');
                      } else {
                        toast.error('Google sign-in failed: No credential received');
                      }
                    }}
                    onError={() => {
                      toast.error('Google sign-in failed. Please try again.');
                    }}
                    useOneTap={false}
                    context="signin"
                  />
                </div>
              </div>
            </>
          )}

          {/* Divider */}
          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">New to the platform?</span>
              </div>
            </div>
          </div>

          {/* Register Link */}
          <div className="mt-6 text-center">
            <Link
              to={redirectTo ? `/register?redirect=${encodeURIComponent(redirectTo)}` : '/register'}
              className="btn-secondary w-full inline-flex items-center justify-center space-x-2"
            >
              <span>Create Account</span>
              <span>✨</span>
            </Link>
          </div>
        </div>

        {/* Footer */}
        <p className="mt-8 text-center text-sm text-gray-600">
          By signing in, you agree to our{' '}
          <a href="#" className="text-primary-600 hover:text-primary-700 font-medium">
            Terms of Service
          </a>{' '}
          and{' '}
          <a href="#" className="text-primary-600 hover:text-primary-700 font-medium">
            Privacy Policy
          </a>
        </p>
      </div>
    </div>
  );
}
