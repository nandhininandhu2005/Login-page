'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Mail, Lock, ArrowLeft, CheckCircle } from 'lucide-react';
import emailjs from '@emailjs/browser';

type Step = 'email' | 'otp' | 'success';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { resetPassword } = useAuth();

  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  // ✅ restore email after refresh
  useEffect(() => {
    const savedEmail = localStorage.getItem('reset_email');
    if (savedEmail) setEmail(savedEmail);
  }, []);

  // ✅ Random OTP
  const generateOTP = (): string => {
    return Math.floor(100000 + Math.random() * 900000).toString();
  };

  // ✅ SEND OTP
  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim()) {
      setErrors({ email: 'Email is required' });
      return;
    }

    setIsLoading(true);

    try {
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      if (!users.some((u: any) => u.email === email)) {
        throw new Error('Email not found');
      }

      const generatedOtp = generateOTP();

      const otpData = {
        otp: generatedOtp,
        expires: Date.now() + 2 * 60 * 1000
      };

      // ✅ SAVE EMAIL + OTP
      localStorage.setItem('reset_email', email);
      localStorage.setItem(`otp_${email}`, JSON.stringify(otpData));

      console.log("Generated OTP:", generatedOtp);

      await emailjs.send(
        'service_1juk7qs',
        'template_q1st1aa',
        {
          to_email: email,
          otp: generatedOtp,
          reply_to: email,
        },
        '5inVmtvr-utvVAO0R'
      );

      setStep('otp');
      setErrors({});
    } catch (error) {
      setErrors({ submit: 'Failed to send OTP' });
    } finally {
      setIsLoading(false);
    }
  };

  // ✅ RESET PASSWORD
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();

    const newErrors: Record<string, string> = {};

    if (!otp.trim()) newErrors.otp = 'OTP required';
    if (!newPassword) newErrors.password = 'Password required';
    if (newPassword.length < 6) newErrors.password = 'Min 6 characters';
    if (newPassword !== confirmPassword)
      newErrors.confirmPassword = 'Passwords do not match';

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    try {
     const savedEmail = localStorage.getItem('reset_email');

const storedData = localStorage.getItem(`otp_${savedEmail}`);

if (!storedData) throw new Error('OTP expired');

const { otp: savedOtp, expires } = JSON.parse(storedData);

if (Date.now() > expires) {
  localStorage.removeItem(`otp_${savedEmail}`);
  throw new Error('OTP expired');
}

const cleanEnteredOtp = otp.replace(/\s/g, '');
const cleanSavedOtp = String(savedOtp).replace(/\s/g, '');

if (cleanEnteredOtp !== cleanSavedOtp) {
  throw new Error('Invalid OTP');
}

// ✅ UPDATE PASSWORD IN LOCALSTORAGE
const users = JSON.parse(localStorage.getItem('users') || '[]');

const updatedUsers = users.map((user: any) => {
  if (user.email === savedEmail) {
    return { ...user, password: newPassword };
  }
  return user;
});

localStorage.setItem('users', JSON.stringify(updatedUsers));

// CLEANUP
localStorage.removeItem(`otp_${savedEmail}`);
localStorage.removeItem('reset_email');

setStep('success');
    } catch (error: any) {
      setErrors({ submit: error.message });
    }
  };

 return (
  <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-black via-gray-900 to-indigo-900 p-4">

    <div className="w-full max-w-md bg-white/5 backdrop-blur-2xl border border-white/10 shadow-2xl rounded-3xl p-8 text-white">

      {/* BACK */}
      {step !== 'success' && (
        <button
          onClick={() => router.push('/login')}
          className="flex items-center gap-2 mb-6 text-gray-400 hover:text-white"
        >
          <ArrowLeft size={18} /> Back to Sign In
        </button>
      )}

      {/* EMAIL */}
      {step === 'email' && (
        <form onSubmit={handleSendOTP} className="space-y-6">

          <div className="text-center">
            <div className="bg-indigo-600/20 w-14 h-14 flex items-center justify-center rounded-xl mx-auto mb-3">
              <Mail className="text-indigo-400" size={28} />
            </div>
            <h2 className="text-2xl font-bold">Forgot Password</h2>
            <p className="text-gray-400 text-sm">Enter your email to receive OTP</p>
          </div>

          <div>
            <label className="text-sm text-gray-300">Email Address</label>
            <Input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 bg-white/10 border-none text-white placeholder-gray-400 rounded-xl"
            />
          </div>

          <Button className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl">
            {isLoading ? 'Sending OTP...' : 'Send OTP'}
          </Button>

          {errors.email && <p className="text-red-400 text-sm">{errors.email}</p>}
          {errors.submit && <p className="text-red-400 text-center text-sm">{errors.submit}</p>}
        </form>
      )}

      {/* OTP */}
      {step === 'otp' && (
        <form onSubmit={handleResetPassword} className="space-y-6">

          <div className="text-center">
            <div className="bg-purple-600/20 w-14 h-14 flex items-center justify-center rounded-xl mx-auto mb-3">
              <Lock className="text-purple-400" size={28} />
            </div>
            <h2 className="text-2xl font-bold">Reset Password</h2>
            <p className="text-gray-400 text-sm">Enter OTP and new password</p>
          </div>

          <Input
            placeholder="Enter OTP"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            className="text-center tracking-[0.5em] text-lg bg-white/10 border-none text-white rounded-xl"
          />

          <Input
            type="password"
            placeholder="New Password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="bg-white/10 border-none text-white rounded-xl"
          />

          <Input
            type="password"
            placeholder="Confirm Password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="bg-white/10 border-none text-white rounded-xl"
          />

          <Button className="w-full bg-gradient-to-r from-purple-500 to-pink-600 text-white rounded-xl">
            {isLoading ? 'Resetting...' : 'Reset Password'}
          </Button>

          {errors.submit && (
            <p className="text-red-400 text-center text-sm">{errors.submit}</p>
          )}
        </form>
      )}

      {/* SUCCESS */}
      {step === 'success' && (
        <div className="text-center space-y-4">
          <CheckCircle className="mx-auto text-green-400" size={60} />
          <h2 className="text-xl font-bold">Password Reset Successful</h2>
          <Button
            onClick={() => router.push('/login')}
            className="w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl"
          >
            Go to Login
          </Button>
        </div>
      )}

    </div>
  </div>
);
}