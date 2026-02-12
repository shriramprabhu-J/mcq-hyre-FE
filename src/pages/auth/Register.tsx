import { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';

interface RegisterForm {
  email: string;
  password: string;
  name: string;
  role: 'recruiter' | 'candidate';
}

export default function Register() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get('redirect');
  const register = useAuthStore((state) => state.register);
  const [loading, setLoading] = useState(false);
  const {
    register: registerField,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<RegisterForm>();

  const selectedRole = watch('role');

  const onSubmit = async (data: RegisterForm) => {
    setLoading(true);
    try {
      await register(data);
      const user = useAuthStore.getState().user;
      if (redirectTo && (redirectTo.startsWith('/assessment/') || redirectTo.startsWith('/dashboard') || redirectTo.startsWith('/submissions'))) {
        navigate(redirectTo, { replace: true });
      } else if (user?.role === 'recruiter') {
        navigate('/dashboard/recruiter');
      } else {
        navigate('/dashboard/candidate');
      }
      toast.success('Account created successfully! 🎉');
    } catch (error: any) {
      let errorMessage = 'Registration failed';

      if (error.message) {
        errorMessage = error.message;
      } else if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      }

      toast.error(errorMessage, { duration: 5000 });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-white">
      {/* Left Side - Form */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center px-4 sm:px-12 lg:px-24 xl:px-32 animate-fade-in relative z-10 py-12">
        <div className="mb-8">
          <div className="inline-flex items-center space-x-3 mb-6">
            <div className="w-10 h-10 bg-gradient-futuristic rounded-xl flex items-center justify-center text-white font-display font-bold text-xl shadow-lg shadow-primary-500/30">
              H
            </div>
            <span className="text-2xl font-display font-bold text-slate-900 tracking-tight">Hyre</span>
          </div>
          <h2 className="text-4xl font-display font-bold text-slate-900 mb-3 tracking-tight">Get Started</h2>
          <p className="text-slate-500 text-lg">Create your account to begin your journey.</p>
        </div>

        <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
          <div>
            <label htmlFor="name" className="block text-sm font-semibold text-slate-700 mb-2">
              Full Name
            </label>
            <input
              {...registerField('name', {
                required: 'Name is required',
                minLength: { value: 2, message: 'Name must be at least 2 characters' },
              })}
              type="text"
              id="name"
              className="w-full px-4 py-3 rounded-xl bg-slate-50 border-transparent focus:bg-white focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 transition-all duration-300 font-medium text-slate-900 placeholder:text-slate-400"
              placeholder="John Doe"
            />
            {errors.name && (
              <p className="mt-2 text-sm text-danger-600 flex items-center font-medium animate-pulse">
                <span className="mr-1">⚠️</span>
                {errors.name.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-semibold text-slate-700 mb-2">
              Email Address
            </label>
            <input
              {...registerField('email', {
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
            <label htmlFor="password" className="block text-sm font-semibold text-slate-700 mb-2">
              Password
            </label>
            <input
              {...registerField('password', {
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
            <p className="mt-2 text-xs text-slate-400 font-medium">Must be at least 8 characters</p>
          </div>

          <div>
            <label htmlFor="role" className="block text-sm font-semibold text-slate-700 mb-3">
              I am a...
            </label>
            <div className="grid grid-cols-2 gap-4">
              <label
                className={`relative flex flex-col items-center p-4 border-2 rounded-2xl cursor-pointer transition-all duration-300 group ${selectedRole === 'recruiter'
                    ? 'border-primary-500 bg-primary-50/50 shadow-md transform scale-[1.02]'
                    : 'border-slate-100 bg-slate-50 hover:border-slate-300 hover:bg-white'
                  }`}
              >
                <input
                  {...registerField('role', { required: 'Please select a role' })}
                  type="radio"
                  value="recruiter"
                  className="sr-only"
                />
                <span className="text-3xl mb-3 transform group-hover:scale-110 transition-transform duration-300">💼</span>
                <span className={`text-sm font-bold ${selectedRole === 'recruiter' ? 'text-primary-700' : 'text-slate-700'}`}>Recruiter</span>
                <span className="text-xs text-slate-500 mt-1 font-medium">Create assessments</span>
                {selectedRole === 'recruiter' && (
                  <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-primary-500 animate-pulse"></div>
                )}
              </label>

              <label
                className={`relative flex flex-col items-center p-4 border-2 rounded-2xl cursor-pointer transition-all duration-300 group ${selectedRole === 'candidate'
                    ? 'border-primary-500 bg-primary-50/50 shadow-md transform scale-[1.02]'
                    : 'border-slate-100 bg-slate-50 hover:border-slate-300 hover:bg-white'
                  }`}
              >
                <input
                  {...registerField('role', { required: 'Please select a role' })}
                  type="radio"
                  value="candidate"
                  className="sr-only"
                />
                <span className="text-3xl mb-3 transform group-hover:scale-110 transition-transform duration-300">👤</span>
                <span className={`text-sm font-bold ${selectedRole === 'candidate' ? 'text-primary-700' : 'text-slate-700'}`}>Candidate</span>
                <span className="text-xs text-slate-500 mt-1 font-medium">Take assessments</span>
                {selectedRole === 'candidate' && (
                  <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-primary-500 animate-pulse"></div>
                )}
              </label>
            </div>
            {errors.role && (
              <p className="mt-2 text-sm text-danger-600 flex items-center font-medium animate-pulse">
                <span className="mr-1">⚠️</span>
                {errors.role.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-4 bg-gradient-futuristic text-white rounded-xl font-bold shadow-lg shadow-primary-500/30 hover:shadow-primary-500/50 hover:-translate-y-0.5 transition-all duration-300 flex items-center justify-center space-x-2 mt-6 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                <span>Creating account...</span>
              </>
            ) : (
              <span>Create Account</span>
            )}
          </button>
        </form>

        <div className="mt-8 relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-4 bg-white text-slate-500 font-medium">Already have an account?</span>
          </div>
        </div>

        <p className="mt-8 text-center">
          <Link
            to={redirectTo ? `/login?redirect=${encodeURIComponent(redirectTo)}` : '/login'}
            className="btn-secondary w-full inline-flex items-center justify-center space-x-2 py-3 rounded-xl border-2 border-slate-100 hover:border-primary-100 hover:bg-primary-50/50 text-slate-700 font-bold transition-all duration-300"
          >
            <span>Sign In</span>
            <span>→</span>
          </Link>
        </p>

        <p className="mt-8 text-center text-sm text-slate-500">
          By creating an account, you agree to our{' '}
          <a href="#" className="text-primary-600 hover:text-primary-700 font-bold hover:underline">
            Terms of Service
          </a>{' '}
          and{' '}
          <a href="#" className="text-primary-600 hover:text-primary-700 font-bold hover:underline">
            Privacy Policy
          </a>
        </p>
      </div>

      {/* Right Side - Futuristic Visual */}
      <div className="hidden lg:flex w-1/2 bg-slate-50 relative overflow-hidden items-center justify-center">
        <div className="absolute inset-0 bg-gradient-futuristic opacity-10"></div>

        {/* Abstract Shapes */}
        <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-primary-400/20 rounded-full blur-3xl animate-pulse-slow"></div>
        <div className="absolute bottom-1/4 left-1/4 w-96 h-96 bg-secondary-400/20 rounded-full blur-3xl animate-pulse-slow delay-1000"></div>

        <div className="relative z-10 max-w-lg text-center px-8">
          <div className="w-full aspect-square bg-white/30 backdrop-blur-xl border border-white/40 rounded-full shadow-glass flex items-center justify-center mb-8 transform hover:scale-105 transition-transform duration-700 p-12">
            <span className="text-8xl">✨</span>
          </div>
          <h2 className="text-3xl font-display font-bold text-slate-900 mb-4">Start Your Journey</h2>
          <p className="text-slate-600 text-lg">
            Create assessments in seconds or showcase your skills to top companies.
          </p>
        </div>
      </div>
    </div>
  );
}
