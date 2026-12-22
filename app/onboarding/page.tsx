"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Loader2, Plus, Trash2 } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { getSupabaseConfig } from "@/lib/supabase/env";

interface DraftSubject {
  code: string;
  name: string;
  credits: number;
}

const INPUT_CLASS =
  "w-full rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-sm text-[var(--sos-text-primary)] placeholder:text-[var(--sos-text-muted)] focus:border-[var(--sos-accent-purple)] focus:outline-none";

export default function OnboardingPage() {
  const router = useRouter();
  const { isConfigured } = getSupabaseConfig();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [fullName, setFullName] = useState("");
  const [college, setCollege] = useState("");
  const [degree, setDegree] = useState("");
  const [department, setDepartment] = useState("");
  const [academicYear, setAcademicYear] = useState("2nd Year");
  const [semesterName, setSemesterName] = useState("Even Semester");
  const [attendanceTarget, setAttendanceTarget] = useState(75);

  const [subjects, setSubjects] = useState<DraftSubject[]>([]);
  const [subCode, setSubCode] = useState("");
  const [subName, setSubName] = useState("");
  const [subCredits, setSubCredits] = useState(4);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      const meta = data.user?.user_metadata;
      const detected =
        (meta?.full_name as string | undefined) ??
        (meta?.name as string | undefined) ??
        "";
      if (detected) {
        setFullName((prev) => prev || detected);
      }
    });
  }, []);

  const addDraftSubject = () => {
    if (!subCode.trim() || !subName.trim()) return;
    setSubjects((prev) => [
      ...prev,
      { code: subCode.trim().toUpperCase(), name: subName.trim(), credits: subCredits },
    ]);
    setSubCode("");
    setSubName("");
  };

  const handleFinish = async (skipSubjects = false) => {
    setError(null);
    if (!isConfigured) {
      setError("Supabase credentials are missing in .env.local. Onboarding cannot save yet.");
      return;
    }

    setLoading(true);
    const res = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: fullName.trim() || "Student",
        college,
        degree,
        department,
        academicYear,
        semesterName,
        attendanceTarget,
        subjects: skipSubjects ? [] : subjects,
      }),
    });
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    setLoading(false);

    if (!res.ok) {
      setError(body.error || "Unable to complete onboarding.");
      return;
    }

    router.push("/");
    router.refresh();
  };

  return (
    <AuthShell
      title="Personalize your workspace"
      subtitle={`Step ${step} of 3 — optional fields can be skipped anytime.`}
    >
      <div className="space-y-5">
        <div className="flex items-center gap-2">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1.5 flex-1 rounded-full ${
                s <= step ? "bg-[var(--sos-accent-purple)]" : "bg-white/10"
              }`}
            />
          ))}
        </div>

        {error ? (
          <div className="rounded-[var(--sos-radius-sm)] border border-[rgba(241,111,121,0.35)] bg-[var(--sos-status-danger-muted)] px-3.5 py-2.5 text-xs text-[#F79AA1]">
            {error}
          </div>
        ) : null}

        {step === 1 ? (
          <div className="space-y-3.5">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                Your Name
              </label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                College / University (Optional)
              </label>
              <input
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                placeholder="Your college or university"
                className={INPUT_CLASS}
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                  Degree (Optional)
                </label>
                <input
                  value={degree}
                  onChange={(e) => setDegree(e.target.value)}
                  placeholder="B.Tech"
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                  Department (Optional)
                </label>
                <input
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="Computer Science"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button variant="primary" size="sm" onClick={() => setStep(2)}>
                Next
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                  Academic Year (Optional)
                </label>
                <input
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  placeholder="2nd Year"
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                  Semester (Optional)
                </label>
                <input
                  value={semesterName}
                  onChange={(e) => setSemesterName(e.target.value)}
                  placeholder="Semester 4"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--sos-text-secondary)]">Attendance Target</span>
                <Badge variant="cyan">{attendanceTarget}%</Badge>
              </div>
              <input
                type="range"
                min={50}
                max={95}
                value={attendanceTarget}
                onChange={(e) => setAttendanceTarget(Number(e.target.value))}
                className="w-full accent-[var(--sos-accent-purple)]"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <Button variant="ghost" size="sm" onClick={() => setStep(1)}>
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </Button>
              <Button variant="primary" size="sm" onClick={() => setStep(3)}>
                Next
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
              <input
                value={subCode}
                onChange={(e) => setSubCode(e.target.value)}
                placeholder="CS204"
                className={`${INPUT_CLASS} sm:col-span-3`}
              />
              <input
                value={subName}
                onChange={(e) => setSubName(e.target.value)}
                placeholder="Subject name"
                className={`${INPUT_CLASS} sm:col-span-6`}
              />
              <input
                type="number"
                min={1}
                max={12}
                value={subCredits}
                onChange={(e) => setSubCredits(Number(e.target.value) || 3)}
                className={`${INPUT_CLASS} sm:col-span-3`}
              />
            </div>

            <Button variant="secondary" size="sm" onClick={addDraftSubject}>
              <Plus className="h-3.5 w-3.5" />
              Add Subject
            </Button>

            {subjects.length > 0 ? (
              <ul className="space-y-1.5">
                {subjects.map((sub, idx) => (
                  <li
                    key={`${sub.code}-${idx}`}
                    className="flex items-center justify-between rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-xs"
                  >
                    <span>
                      <strong className="font-mono text-[var(--sos-accent-cyan)]">{sub.code}</strong> · {sub.name} ({sub.credits} cr)
                    </span>
                    <button
                      type="button"
                      onClick={() => setSubjects((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-[var(--sos-text-muted)] hover:text-[var(--sos-status-danger)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[var(--sos-text-muted)]">
                No subjects added yet — you can skip and add them later.
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sos-border)] pt-3">
              <Button variant="ghost" size="sm" onClick={() => setStep(2)}>
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </Button>
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={loading || !isConfigured}
                  onClick={() => handleFinish(true)}
                >
                  Skip Subjects
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={loading || !isConfigured}
                  onClick={() => handleFinish(false)}
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Finish Setup
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </AuthShell>
  );
}
