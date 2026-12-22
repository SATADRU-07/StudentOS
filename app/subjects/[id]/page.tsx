import { Suspense } from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { SubjectDetailView } from "@/components/pages/subject-management-views";
import { LoadingSkeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Subject Details",
};

async function SubjectDetailLoader({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const { id } = await paramsPromise;
  return <SubjectDetailView subjectId={id} />;
}

export default function SubjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <AppShell>
      <Suspense fallback={<LoadingSkeleton cards={3} />}>
        <SubjectDetailLoader paramsPromise={params} />
      </Suspense>
    </AppShell>
  );
}
