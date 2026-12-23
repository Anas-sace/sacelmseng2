import React, { useState } from 'react';
import { Loader2, ArrowRight, AlertTriangle, Copy, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  auth,
  signInWithGooglePopup,
  loginWithEmail,
  registerWithEmail,
} from '../lib/firebase';
import {
  updateUserProfile,
  logUserActivity,
  fetchUserProfile,
  fetchUserAssessments,
} from '../lib/store';
import { SaceCricosEmblem } from '../components/BrandMark';

interface AuthErrorState {
  kind: 'generic' | 'unauthorized-domain';
  message: string;
  hostname?: string;
}

function mapGoogleAuthError(err: unknown): AuthErrorState {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';
  const msg = err instanceof Error ? err.message : String(err ?? '');

  if (code === 'auth/unauthorized-domain' || msg.includes('auth/unauthorized-domain')) {
    const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
    return {
      kind: 'unauthorized-domain',
      hostname,
      message: `This domain (${hostname}) is not authorized in Firebase Authentication. Add it in Firebase Console → Authentication → Settings → Authorized domains.`,
    };
  }

  if (
    code === 'auth/popup-blocked' ||
    code === 'auth/cancelled-popup-request' ||
    msg.includes('auth/popup-blocked') ||
    msg.includes('auth/cancelled-popup-request')
  ) {
    return {
      kind: 'generic',
      message:
        'Sign-in popup was blocked in this embedded preview. Please open the preview in a new tab to continue with Google, or use Email & Password sign-in below.',
    };
  }

  if (code === 'auth/popup-closed-by-user' || msg.includes('popup-closed')) {
    return {
      kind: 'generic',
      message: 'Sign-in popup was closed. Please try again.',
    };
  }

  return {
    kind: 'generic',
    message: msg || 'Google sign-in could not be completed. Please try again.',
  };
}

const AuthErrorBanner: React.FC<{ error: AuthErrorState }> = ({ error }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!error.hostname) return;
    try {
      await navigator.clipboard.writeText(error.hostname);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback copy via temporary input
      const input = document.createElement('input');
      input.value = error.hostname;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (error.kind === 'unauthorized-domain') {
    return (
      <div
        role="alert"
        className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-xs text-amber-950 leading-relaxed"
      >
        <div className="flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-amber-900">Domain not authorized for Google Sign-In</p>
            <p className="mt-1 text-amber-900/90">
              This domain (<span className="font-mono font-medium break-all">{error.hostname}</span>) is not authorized in Firebase Authentication. Add it in{' '}
              <span className="font-medium">Firebase Console → Authentication → Settings → Authorized domains</span>.
            </p>
            {error.hostname && (
              <div className="mt-2.5 flex items-center gap-2">
                <code className="flex-1 truncate rounded-md border border-amber-200 bg-white px-2.5 py-1 font-mono text-[11px] text-[#1C1524]">
                  {error.hostname}
                </code>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100/70 transition-colors shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Domain
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="alert"
      className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 leading-relaxed"
    >
      {error.message}
    </div>
  );
};

export const LoginPage: React.FC = () => {
  const { navigate, showToast } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<AuthErrorState | null>(null);

  const routeAfterAuth = async (uid: string) => {
    try {
      const [freshProfile, freshAssessments] = await Promise.all([
        fetchUserProfile(uid),
        fetchUserAssessments(uid),
      ]);
      if (!freshProfile?.onboardingCompleted) {
        navigate({ view: 'onboarding' });
      } else if (!freshProfile?.assessmentCompleted && freshAssessments.length === 0) {
        navigate({ view: 'assessment' });
      } else {
        navigate({ view: 'dashboard', tab: 'home' });
      }
    } catch {
      navigate({ view: 'onboarding' });
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGooglePopup();
      showToast('Signed in successfully.', 'success');
      if (auth.currentUser) {
        await routeAfterAuth(auth.currentUser.uid);
      } else {
        navigate({ view: 'onboarding' });
      }
    } catch (err) {
      setError(mapGoogleAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const cred = await loginWithEmail(email.trim(), password);
      showToast('Welcome back to SACE LMS.', 'success');
      await routeAfterAuth(cred.user.uid);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('operation-not-allowed')) {
        setError({
          kind: 'generic',
          message:
            'Email/Password sign-in is not yet enabled in Firebase Console. Use Continue with Google below for instant sign-in.',
        });
      } else {
        setError({
          kind: 'generic',
          message: 'Invalid email or password. Please check your credentials or continue with Google.',
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="rounded-2xl border border-[#E4DCEB] bg-white p-8 shadow-sm">
        <div className="flex items-start justify-between gap-4 mb-3">
          <div>
            <div className="h-1 w-16 rounded-full bg-[#520380] mb-3" />
            <h1 className="font-display text-2xl font-bold text-[#1C1524]">Sign in to SACE LMS</h1>
            <p className="mt-1.5 text-sm text-[#5C5366]">
              Access your courses, daily planner, Practice Lab, and certificates.
            </p>
          </div>
          <SaceCricosEmblem className="h-14 w-auto object-contain shrink-0" />
        </div>

        {error && <AuthErrorBanner error={error} />}

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogle}
          className="mt-6 w-full inline-flex items-center justify-center gap-2.5 rounded-lg border border-[#E7E3EC] bg-white px-4 py-2.5 text-sm font-semibold text-[#1C1524] hover:bg-[#FAF9FC] transition-colors"
        >
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#F6F0FA] text-xs font-bold text-[#520380]">
            G
          </span>
          Continue with Google
        </button>

        <div className="my-5 flex items-center gap-3 text-xs text-[#5C5366]">
          <div className="h-px flex-1 bg-[#E7E3EC]" />
          <span>or email sign in</span>
          <div className="h-px flex-1 bg-[#E7E3EC]" />
        </div>

        <form onSubmit={handleEmailLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#5C5366] mb-1">Email address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-[#E7E3EC] px-3.5 py-2.5 text-sm focus:border-[#520380] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5C5366] mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-[#E7E3EC] px-3.5 py-2.5 text-sm focus:border-[#520380] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#520380] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#3B025C] disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Sign In
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#5C5366]">
          New to SACE?{' '}
          <button
            type="button"
            onClick={() => navigate({ view: 'register' })}
            className="font-semibold text-[#520380] hover:underline"
          >
            Create a student account
          </button>
        </p>
      </div>
    </div>
  );
};

export const RegisterPage: React.FC = () => {
  const { navigate, pendingAssessment, showToast } = useApp();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<AuthErrorState | null>(null);

  const handleGoogle = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGooglePopup();
      if (auth.currentUser) {
        const [freshProfile, freshAssessments] = await Promise.all([
          fetchUserProfile(auth.currentUser.uid).catch(() => null),
          fetchUserAssessments(auth.currentUser.uid).catch(() => []),
        ]);
        if (!freshProfile?.onboardingCompleted) {
          showToast('Account ready! Complete onboarding next.', 'success');
          navigate({ view: 'onboarding' });
        } else if (!freshProfile?.assessmentCompleted && freshAssessments.length === 0) {
          showToast('Welcome back! Complete your English assessment next.', 'success');
          navigate({ view: 'assessment' });
        } else {
          showToast('Welcome back to SACE LMS!', 'success');
          navigate({ view: 'dashboard', tab: 'home' });
        }
      } else {
        navigate({ view: 'onboarding' });
      }
    } catch (err) {
      setError(mapGoogleAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError({ kind: 'generic', message: 'Password must be at least 6 characters.' });
      return;
    }
    setLoading(true);
    try {
      const cred = await registerWithEmail(fullName.trim(), email.trim(), password);
      if (mobile.trim()) {
        await updateUserProfile(cred.user.uid, { fullName: fullName.trim(), mobile: mobile.trim() }).catch(() => {});
      }
      showToast('Verification email sent. Complete onboarding next!', 'success');
      navigate({ view: 'onboarding' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('operation-not-allowed')) {
        setError({
          kind: 'generic',
          message:
            'Email/Password registration is not yet enabled in Firebase Console. Click Continue with Google above for instant verified sign-up.',
        });
      } else {
        setError({
          kind: 'generic',
          message: 'Could not register with those details. Try Continue with Google above.',
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-2xl border border-[#E4DCEB] bg-white p-8 shadow-sm">
        <div className="flex items-start justify-between gap-4 mb-3">
          <div>
            <div className="h-1 w-16 rounded-full bg-[#E8A322] mb-3" />
            <h1 className="font-display text-2xl font-bold text-[#1C1524]">Create your SACE account</h1>
            <p className="mt-1.5 text-sm text-[#5C5366]">
              {pendingAssessment
                ? `Register now to save your CEFR ${pendingAssessment.cefrLevel} assessment results automatically.`
                : 'Complete onboarding → placement assessment → recommended courses.'}
            </p>
          </div>
          <SaceCricosEmblem className="h-14 w-auto object-contain shrink-0" />
        </div>

        {error && <AuthErrorBanner error={error} />}

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogle}
          className="mt-6 w-full inline-flex items-center justify-center gap-2.5 rounded-lg border border-[#E7E3EC] bg-white px-4 py-2.5 text-sm font-semibold text-[#1C1524] hover:bg-[#FAF9FC]"
        >
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#F6F0FA] text-xs font-bold text-[#520380]">
            G
          </span>
          Continue with Google
        </button>

        <div className="my-5 flex items-center gap-3 text-xs text-[#5C5366]">
          <div className="h-px flex-1 bg-[#E7E3EC]" />
          <span>or register with email</span>
          <div className="h-px flex-1 bg-[#E7E3EC]" />
        </div>

        <form onSubmit={handleRegister} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-[#5C5366] mb-1">Full name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-lg border border-[#E7E3EC] px-3.5 py-2 text-sm focus:border-[#520380] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5C5366] mb-1">Email address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-[#E7E3EC] px-3.5 py-2 text-sm focus:border-[#520380] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5C5366] mb-1">Mobile number</label>
            <input
              type="tel"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="+61 ..."
              className="w-full rounded-lg border border-[#E7E3EC] px-3.5 py-2 text-sm focus:border-[#520380] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5C5366] mb-1">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-[#E7E3EC] px-3.5 py-2 text-sm focus:border-[#520380] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#520380] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#3B025C] disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Create Account
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-[#5C5366]">
          Already registered?{' '}
          <button
            type="button"
            onClick={() => navigate({ view: 'login' })}
            className="font-semibold text-[#520380] hover:underline"
          >
            Sign in
          </button>
        </p>
      </div>
    </div>
  );
};

export const OnboardingPage: React.FC = () => {
  const {
    firebaseUser,
    profile,
    navigate,
    refreshUserData,
    seedStarterPlannerForUser,
    showToast,
    plannerTasks,
  } = useApp();
  const [goals, setGoals] = useState(profile?.learningGoals || 'Build confident spoken English for work and study');
  const [country, setCountry] = useState(profile?.country || 'Australia');
  const [cefr, setCefr] = useState<'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2' | 'Unassessed'>(
    profile?.cefrLevel || 'Unassessed'
  );
  const [examInterest, setExamInterest] = useState<'IELTS' | 'PTE' | 'Both' | 'General English'>(
    profile?.examInterest || 'General English'
  );
  const [targetOutcome, setTargetOutcome] = useState(profile?.targetOutcome || 'Reach CEFR B2 fluency');
  const [schedule, setSchedule] = useState(profile?.preferredSchedule || 'Weekday mornings');
  const [format, setFormat] = useState(profile?.preferredFormat || 'Self-paced video & practice');
  const [dailyMinutes, setDailyMinutes] = useState(profile?.dailyMinutes || 30);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      navigate({ view: 'login' });
      return;
    }
    setSaving(true);
    try {
      await updateUserProfile(firebaseUser.uid, {
        learningGoals: goals.trim(),
        country: country.trim(),
        cefrLevel: cefr,
        examInterest,
        targetOutcome: targetOutcome.trim(),
        preferredSchedule: schedule,
        preferredFormat: format,
        dailyMinutes: Number(dailyMinutes) || 30,
        onboardingCompleted: true,
        lastActiveAt: new Date().toISOString(),
      });
      if (plannerTasks.length === 0) {
        await seedStarterPlannerForUser(firebaseUser.uid, examInterest, cefr);
      }
      await logUserActivity({
        userId: firebaseUser.uid,
        userName: profile?.fullName || firebaseUser.displayName || '',
        userEmail: profile?.email || firebaseUser.email || '',
        action: 'Completed Onboarding',
        category: 'profile',
        details: `Goal: ${targetOutcome.trim()} · Interest: ${examInterest} · Daily target: ${dailyMinutes} min`,
      });
      await refreshUserData();
      showToast('Onboarding saved! Now complete your quick placement assessment.', 'success');
      // Mandatory step after onboarding: English Proficiency Assessment -> Courses
      navigate({ view: 'assessment' });
    } catch {
      showToast('Could not save onboarding preferences. Please try again.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <div className="rounded-2xl border border-[#E7E3EC] bg-white overflow-hidden shadow-sm">
        <div className="bg-[#520380] px-8 py-5 text-white">
          <p className="text-xs font-bold uppercase tracking-wider text-[#FFB025]">
            Step 1 of 3 · Profile &amp; Goals → Next: Assessment → Courses
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold">
            Personalise your SACE learning journey
          </h1>
          <p className="mt-1 text-xs text-white/85">
            After saving, you will complete a quick 6-skill English assessment before exploring recommended courses.
          </p>
        </div>
        <div className="h-1 bg-[#FFB025]" />

        <form onSubmit={handleSave} className="p-8 space-y-5">
          <div>
            <label className="block text-xs font-medium text-[#5C5366] mb-1">Primary learning goals</label>
            <textarea
              rows={2}
              value={goals}
              onChange={(e) => setGoals(e.target.value)}
              className="w-full rounded-lg border border-[#E7E3EC] p-3 text-sm focus:border-[#520380] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5C5366] mb-1">Current English level</label>
              <select
                value={cefr}
                onChange={(e) => setCefr(e.target.value as typeof cefr)}
                className="w-full rounded-lg border border-[#E7E3EC] bg-white px-3 py-2.5 text-sm"
              >
                <option value="Unassessed">Not sure yet (recommended)</option>
                <option value="A1">A1 — Beginner</option>
                <option value="A2">A2 — Elementary</option>
                <option value="B1">B1 — Intermediate</option>
                <option value="B2">B2 — Upper Intermediate</option>
                <option value="C1">C1 — Advanced</option>
                <option value="C2">C2 — Proficient</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5366] mb-1">Exam preparation interest</label>
              <select
                value={examInterest}
                onChange={(e) => setExamInterest(e.target.value as typeof examInterest)}
                className="w-full rounded-lg border border-[#E7E3EC] bg-white px-3 py-2.5 text-sm"
              >
                <option value="General English">General English</option>
                <option value="IELTS">IELTS Academic</option>
                <option value="PTE">PTE Academic</option>
                <option value="Both">Both IELTS &amp; PTE</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5C5366] mb-1">Preferred schedule</label>
              <select
                value={schedule}
                onChange={(e) => setSchedule(e.target.value)}
                className="w-full rounded-lg border border-[#E7E3EC] bg-white px-3 py-2.5 text-sm"
              >
                <option>Weekday mornings</option>
                <option>Weekday evenings</option>
                <option>Weekends</option>
                <option>Flexible daily bursts</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5366] mb-1">Daily target (minutes)</label>
              <select
                value={dailyMinutes}
                onChange={(e) => setDailyMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-[#E7E3EC] bg-white px-3 py-2.5 text-sm"
              >
                <option value={15}>15 minutes / day</option>
                <option value={30}>30 minutes / day</option>
                <option value={45}>45 minutes / day</option>
                <option value={60}>60 minutes / day</option>
                <option value={90}>90 minutes / day</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5C5366] mb-1">Target outcome</label>
              <input
                type="text"
                value={targetOutcome}
                onChange={(e) => setTargetOutcome(e.target.value)}
                className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5366] mb-1">Country / Location</label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5366] mb-1">Learning format</label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="w-full rounded-lg border border-[#E7E3EC] bg-white px-3 py-2.5 text-sm"
              >
                <option>Self-paced video &amp; practice</option>
                <option>Audio-first &amp; speaking drills</option>
                <option>Structured reading &amp; exam mocks</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#520380] px-5 py-3 text-sm font-semibold text-white hover:bg-[#3B025C] disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Continue to English Assessment
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
