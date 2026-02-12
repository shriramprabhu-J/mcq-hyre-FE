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
      if (error.code === 'ERR_NETWORK' || error.message?.includes('ERR_CONNECTION_REFUSED')) {
        toast.error('Cannot connect to server. Please ensure the backend is running.');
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
    <div className="min-h-screen flex bg-white">
      {/* Left Side - Form */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center px-4 sm:px-12 lg:px-24 xl:px-32 animate-fade-in relative z-10">
        <div className="mb-10">
          <div className="inline-flex items-center space-x-3 mb-8">
            <div className="w-10 h-10 bg-gradient-futuristic rounded-xl flex items-center justify-center text-white font-display font-bold text-xl shadow-lg shadow-primary-500/30">
              H
            </div>
            <span className="text-2xl font-display font-bold text-slate-900 tracking-tight">Hyre</span>
          </div>

          <h1 className="text-4xl font-display font-bold text-slate-900 mb-3 tracking-tight">Welcome Back</h1>
          <p className="text-slate-500 text-lg">Enter your credentials to access your workspace.</p>
        </div>

        <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
          <div>
            <label htmlFor="email" className="block text-sm font-semibold text-slate-700 mb-2">
              Email Address
            </label>
            <input
              {...register('email', {
                required: 'Email is required',
                pattern: { value: /^\S+@\S+$/i, message: 'Invalid email' },
              })}
              type="email"
              id="email"
              className="w-full px-4 py-3 rounded-xl bg-slate-50 border-transparent focus:bg-white focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 transition-all duration-300 font-medium text-slate-900 placeholder:text-slate-400"
              placeholder="you@example.com"
            />
            {errors.email && (
              <p className="mt-2 text-sm text-danger-600 flex items-center font-medium animate-pulse">
                <span className="mr-1">⚠️</span>
                {errors.email.message}
              </p>
            )}
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <label htmlFor="password" className="block text-sm font-semibold text-slate-700">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-sm font-medium text-primary-600 hover:text-primary-700 transition-colors"
              >
                Forgot password?
              </Link>
            </div>
            <input
              {...register('password', {
                required: 'Password is required',
                minLength: { value: 8, message: 'Password must be at least 8 characters' },
              })}
              type="password"
              id="password"
              className="w-full px-4 py-3 rounded-xl bg-slate-50 border-transparent focus:bg-white focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 transition-all duration-300 font-medium text-slate-900 placeholder:text-slate-400"
              placeholder="••••••••"
            />
            {errors.password && (
              <p className="mt-2 text-sm text-danger-600 flex items-center font-medium animate-pulse">
                <span className="mr-1">⚠️</span>
                {errors.password.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-4 bg-gradient-futuristic text-white rounded-xl font-bold shadow-lg shadow-primary-500/30 hover:shadow-primary-500/50 hover:-translate-y-0.5 transition-all duration-300 flex items-center justify-center space-x-2 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                <span>Signing in...</span>
              </>
            ) : (
              <span>Sign In</span>
            )}
          </button>
        </form>

        <div className="mt-8 relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-4 bg-white text-slate-500 font-medium">Or continue with</span>
          </div>
        </div>

        {googleClientId && (
          <div className="mt-8 grid grid-cols-1 gap-4">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col items-center space-y-4">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Select Role to Login</span>
              <div className="flex space-x-4">
                <div className="flex flex-col items-center group">
                  <div className="transform group-hover:scale-105 transition-transform">
                    <GoogleLogin
                      theme="outline"
                      size="large"
                      text="signin_with"
                      shape="circle"
                      logo_alignment="center"
                      onSuccess={(res) => res.credential && handleGoogleSuccess(res.credential, 'recruiter')}
                      onError={() => toast.error('Google Login Failed')}
                    />
                  </div>
                  <span className="text-xs mt-2 text-slate-600 font-medium">Recruiter</span>
                </div>
                <div className="w-px bg-slate-200 h-10 self-center"></div>
                <div className="flex flex-col items-center group">
                  <div className="transform group-hover:scale-105 transition-transform">
                    <GoogleLogin
                      theme="filled_blue"
                      size="large"
                      text="signin_with"
                      shape="circle"
                      logo_alignment="center"
                      onSuccess={(res) => res.credential && handleGoogleSuccess(res.credential, 'candidate')}
                      onError={() => toast.error('Google Login Failed')}
                    />
                  </div>
                  <span className="text-xs mt-2 text-slate-600 font-medium">Candidate</span>
                </div>
              </div>
            </div>
          </div>
        )}

        <p className="mt-10 text-center text-slate-600">
          Don't have an account?{' '}
          <Link to={redirectTo ? `/register?redirect=${encodeURIComponent(redirectTo)}` : '/register'} className="text-primary-600 font-bold hover:text-primary-700 transition-colors">
            Create free account
          </Link>
        </p>
      </div>

      {/* Right Side - Futuristic Visual */}
      <div className="hidden lg:flex w-1/2 bg-slate-50 relative overflow-hidden items-center justify-center">
        <div className="absolute inset-0 bg-gradient-futuristic opacity-10"></div>

        {/* Abstract Shapes */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-400/20 rounded-full blur-3xl animate-pulse-slow"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-secondary-400/20 rounded-full blur-3xl animate-pulse-slow delay-1000"></div>

        <div className="relative z-10 max-w-lg text-center px-8">
          <div className="w-full aspect-square bg-white/30 backdrop-blur-xl border border-white/40 rounded-3xl shadow-glass flex items-center justify-center mb-8 transform -rotate-6 hover:rotate-0 transition-transform duration-700">
            <span className="text-8xl">🚀</span>
          </div>
          <h2 className="text-3xl font-display font-bold text-slate-900 mb-4">Future of Assesment</h2>
          <p className="text-slate-600 text-lg">
            Join thousands of recruiters and candidates on the most advanced MCQ platform powered by AI.
          </p>
        </div>
      </div>
    </div>
  );
}
