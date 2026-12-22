"use client";

import { useState } from "react";
import Link from "next/link";
import { LogOut, Settings, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useWorkspace } from "@/context/workspace-context";

export { AiAssistantView } from "./ai-assistant-view";

const INPUT_CLASS =
  "w-full rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-sm text-[var(--sos-text-primary)] focus:border-[var(--sos-accent-purple)] focus:outline-none";

export function SettingsView() {
  const {
    authMode,
    isAuthenticated,
    profile,
    academicDetails,
    updateProfileSettings,
    signOut,
  } = useWorkspace();

  const [fullName, setFullName] = useState(profile.name);
  const [college, setCollege] = useState(academicDetails.college);
  const [degree, setDegree] = useState(academicDetails.degree);
  const [department, setDepartment] = useState(academicDetails.department);
  const [academicYear, setAcademicYear] = useState(academicDetails.academicYear);
  const [semesterName, setSemesterName] = useState(academicDetails.semesterName);
  const [target, setTarget] = useState(profile.attendanceTarget);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await updateProfileSettings({
      fullName: fullName.trim() || profile.name,
      college,
      degree,
      department,
      academicYear,
      semesterName,
      attendanceTarget: target,
    });
    setSaving(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Manage your profile, academic setup, attendance threshold, and authentication session."
        badge={
          <Badge variant={isAuthenticated ? "success" : "warning"}>
            {isAuthenticated
              ? "Account Synced"
              : authMode === "unconfigured"
              ? "Auth Setup Needed"
              : "Not Signed In"}
          </Badge>
        }
        actions={
          isAuthenticated ? (
            <Button variant="secondary" size="sm" onClick={() => void signOut()}>
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign out
            </Button>
          ) : (
            <Link href="/login">
              <Button variant="primary" size="sm">
                Sign in with Google
              </Button>
            </Link>
          )
        }
      />

      <form onSubmit={handleSave} className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="space-y-4 p-6">
          <div className="flex items-center gap-2">
            <Settings className="h-4 w-4 text-[var(--sos-accent-purple)]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[var(--sos-text-primary)]">
              Profile & Academic Info
            </h2>
          </div>

          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs text-[var(--sos-text-secondary)]">Full Name</label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[var(--sos-text-secondary)]">College / University</label>
              <input
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs text-[var(--sos-text-secondary)]">Degree</label>
                <input
                  value={degree}
                  onChange={(e) => setDegree(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[var(--sos-text-secondary)]">Department</label>
                <input
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs text-[var(--sos-text-secondary)]">Academic Year</label>
                <input
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[var(--sos-text-secondary)]">Current Semester</label>
                <input
                  value={semesterName}
                  onChange={(e) => setSemesterName(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </div>
        </Card>

        <Card className="flex flex-col justify-between space-y-4 p-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[var(--sos-accent-cyan)]" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-[var(--sos-text-primary)]">
                Academic Thresholds & Account
              </h2>
            </div>

            <div className="rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/70 p-3">
              <p className="text-[11px] text-[var(--sos-text-muted)]">Account Email</p>
              <p className="mt-0.5 font-mono text-xs text-[var(--sos-text-primary)]">
                {profile.email}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="att-target" className="text-[var(--sos-text-secondary)]">
                  Minimum Attendance Target (%)
                </label>
                <span className="font-mono font-semibold text-[var(--sos-accent-cyan)]">
                  {target}%
                </span>
              </div>
              <input
                id="att-target"
                type="range"
                min={50}
                max={95}
                value={target}
                onChange={(e) => setTarget(Number(e.target.value))}
                className="w-full accent-[var(--sos-accent-purple)]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[var(--sos-border)] pt-4">
            <Button type="submit" size="sm" variant="primary" disabled={saving}>
              {saving ? "Saving..." : "Save Profile & Settings"}
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
