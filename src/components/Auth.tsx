import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { motion } from 'motion/react';
import {
  User,
  Mail,
  Lock,
  ArrowRight,
  Check,
  Loader2,
  Dumbbell,
  Puzzle,
} from 'lucide-react';
import { cn } from '../lib/utils';

type AuthProps = {
  onAuthenticated?: () => void;
};

export default function Auth({ onAuthenticated }: AuthProps) {
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [gameSolved, setGameSolved] = useState(false);
  const [mathProblem, setMathProblem] = useState({
    a: 0,
    b: 0,
    result: 0,
  });
  const [userAnswer, setUserAnswer] = useState('');

  useEffect(() => {
    generateMathProblem();
  }, []);

  const generateMathProblem = () => {
    const a = Math.floor(Math.random() * 10) + 1;
    const b = Math.floor(Math.random() * 10) + 1;

    setMathProblem({ a, b, result: a + b });
    setUserAnswer('');
    setGameSolved(false);
  };

  const handleVerifyGame = () => {
    if (Number(userAnswer) === mathProblem.result && userAnswer !== '') {
      setGameSolved(true);
      setError('');
    } else {
      setError('Incorrect answer. Please try again.');
      generateMathProblem();
    }
  };

  const handleSignup = async () => {
    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      setError('Please fill in all fields.');
      return;
    }

    if (password.length < 8) {
      setError('Password must contain at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (!gameSolved) {
      setError('Please solve the verification puzzle.');
      return;
    }

    setLoading(true);
    setError('');
    setMessage('');

    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: name.trim(),
          },
          emailRedirectTo: window.location.origin,
        },
      });

      if (error) throw error;

      if (data.session) {
        setMessage('Account created successfully!');
        onAuthenticated?.();
      } else {
        setMessage(
          'Registration successful! Please check your email and click the verification link before logging in.'
        );
      }
    } catch (err: any) {
      setError(err.message || 'Unable to create your account.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }

    if (!gameSolved) {
      setError('Please solve the verification puzzle.');
      return;
    }

    setLoading(true);
    setError('');
    setMessage('');

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) throw error;

      setMessage('Login successful!');
      onAuthenticated?.();
    } catch (err: any) {
      setError(err.message || 'Unable to log in.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setError('Enter your email address first.');
      return;
    }

    setLoading(true);
    setError('');
    setMessage('');

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: window.location.origin,
        }
      );

      if (error) throw error;

      setMessage('Password reset instructions have been sent to your email.');
    } catch (err: any) {
      setError(err.message || 'Unable to send reset email.');
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (newMode: 'signup' | 'login') => {
    setMode(newMode);
    setError('');
    setMessage('');
    setPassword('');
    setConfirmPassword('');
    generateMathProblem();
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center px-6 py-12">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-sm"
      >
        <div className="flex flex-col items-center mb-10">
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-blue-600/20">
            <Dumbbell className="w-8 h-8 text-white" />
          </div>

          <h1 className="text-3xl font-bold text-white tracking-tight">
            HabitPilot AI
          </h1>

          <p className="text-zinc-500 mt-2 text-center">
            Simple habits. Real results.
          </p>
        </div>

        <div className="bg-zinc-900/50 border border-zinc-800 rounded-3xl p-8 backdrop-blur-sm shadow-xl">

          <div className="flex bg-zinc-950 p-1 rounded-xl mb-6">
            <button
              onClick={() => switchMode('signup')}
              className={cn(
                'flex-1 py-3 rounded-lg text-sm font-semibold transition-all',
                mode === 'signup'
                  ? 'bg-blue-600 text-white'
                  : 'text-zinc-500 hover:text-white'
              )}
            >
              Sign Up
            </button>

            <button
              onClick={() => switchMode('login')}
              className={cn(
                'flex-1 py-3 rounded-lg text-sm font-semibold transition-all',
                mode === 'login'
                  ? 'bg-blue-600 text-white'
                  : 'text-zinc-500 hover:text-white'
              )}
            >
              Login
            </button>
          </div>

          <div className="space-y-4">

            {mode === 'signup' && (
              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-500 uppercase">
                  Full Name
                </label>

                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />

                  <input
                    type="text"
                    placeholder="Your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl py-4 pl-12 pr-4 text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-500 uppercase">
                Email Address
              </label>

              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />

                <input
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl py-4 pl-12 pr-4 text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-500 uppercase">
                Password
              </label>

              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />

                <input
                  type="password"
                  placeholder="Minimum 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl py-4 pl-12 pr-4 text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {mode === 'signup' && (
              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-500 uppercase">
                  Confirm Password
                </label>

                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />

                  <input
                    type="password"
                    placeholder="Confirm your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl py-4 pl-12 pr-4 text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            )}

            {mode === 'login' && (
              <div className="text-right">
                <button
                  onClick={handleForgotPassword}
                  disabled={loading}
                  className="text-xs text-blue-400 hover:text-blue-300"
                >
                  Forgot Password?
                </button>
              </div>
            )}

            <div className="pt-4 border-t border-zinc-800 space-y-4">
              <div className="flex items-center gap-2">
                <Puzzle className="w-4 h-4 text-blue-500" />
                <span className="text-xs font-bold text-zinc-500 uppercase">
                  Human Verification
                </span>
              </div>

              <div
                className={cn(
                  'bg-zinc-950 border rounded-2xl p-4 flex items-center justify-between',
                  gameSolved
                    ? 'border-green-500/50'
                    : 'border-zinc-800'
                )}
              >
                <div className="text-lg font-bold text-white">
                  {mathProblem.a} + {mathProblem.b} = ?
                </div>

                {gameSolved ? (
                  <div className="flex items-center gap-2 text-green-500 font-bold text-sm">
                    <Check className="w-4 h-4" />
                    Verified
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={userAnswer}
                      onChange={(e) => setUserAnswer(e.target.value)}
                      placeholder="?"
                      className="w-16 bg-zinc-900 border border-zinc-800 rounded-xl py-2 px-3 text-center text-white"
                    />

                    <button
                      onClick={handleVerifyGame}
                      className="bg-zinc-800 hover:bg-zinc-700 text-white px-3 py-2 rounded-xl text-xs font-bold"
                    >
                      Verify
                    </button>
                  </div>
                )}
              </div>
            </div>

            <button
              onClick={mode === 'signup' ? handleSignup : handleLogin}
              disabled={loading || !gameSolved}
              className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold py-4 rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 mt-6"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  {mode === 'signup' ? 'Create Account' : 'Login'}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>

          {error && (
            <p className="text-red-500 text-xs mt-4 text-center">
              {error}
            </p>
          )}

          {message && (
            <p className="text-green-500 text-xs mt-4 text-center">
              {message}
            </p>
          )}
        </div>
      </motion.div>
    </div>
  );
}