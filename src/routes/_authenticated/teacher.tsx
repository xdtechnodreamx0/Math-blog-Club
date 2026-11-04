import { createFileRoute, Link } from "@tanstack/react-router";
import { Suspense } from "react";
import { PageHeader, Section } from "@/components/club/Bits";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { AwardsEditor, DayNotesEditor, PhotosEditor, PlanningNotes, RosterEditor } from "@/components/teacher/ContentEditors";
import { AccountsManager, PromptNotebooks, StaffNotes } from "@/components/teacher/PeopleTools";
import { useAuth } from "@/hooks/use-auth";
import { canEditContent, canManageAccounts, mainRole, ROLE_LABEL } from "@/lib/accounts";
import { clubContentQuery } from "@/lib/club-content";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/teacher")({
  head: () => pageMeta("Teacher page", "Private page for the teacher and mentors to update the Math Blog Club site."),
  loader: ({ context }) => context.queryClient.ensureQueryData(clubContentQuery),
  component: TeacherPage,
});

function TeacherPage() {
  const auth = useAuth();
  if (!auth.ready) return <p className="p-10 text-center text-muted-foreground">Loading…</p>;
  if (!canEditContent(auth.roles)) {
    return (
      <>
        <PageHeader eyebrow="🔒 Teacher page" emoji="🍎" title="This page is for the teacher and mentors" />
        <Section>
          <div className="card-fun mx-auto max-w-md p-8 text-center">
            <p>Your own page has your prompt notebook.</p>
            <Button asChild className="mt-5">
              <Link to="/me">Go to my page</Link>
            </Button>
          </div>
        </Section>
      </>
    );
  }
  const role = mainRole(auth.roles);
  const teacher = canManageAccounts(auth.roles);

  const tabs = [
    { id: "days", label: "📝 Day notes", el: <DayNotesEditor /> },
    { id: "awards", label: "🏆 Awards", el: <AwardsEditor /> },
    { id: "photos", label: "📸 Photos", el: <PhotosEditor /> },
    { id: "roster", label: "🧒 Roster", el: <RosterEditor /> },
    ...(teacher ? [{ id: "accounts", label: "🔑 Accounts", el: <AccountsManager /> }] : []),
    { id: "notebooks", label: "💬 Notebooks", el: <PromptNotebooks /> },
    { id: "notes", label: "🗒️ Private notes", el: <StaffNotes /> },
    { id: "planning", label: "📋 Planning", el: <PlanningNotes /> },
  ];

  return (
    <>
      <PageHeader
        eyebrow={`🔒 ${role ? ROLE_LABEL[role] : "Staff"} page`}
        emoji="🍎"
        title={`Welcome, ${auth.profile?.display_name ?? "teacher"}!`}
        intro="Update the site here. Changes show on the public pages straight away."
      />
      <Section>
        <Tabs defaultValue="days" className="mx-auto max-w-5xl">
          <TabsList className="mb-6 flex h-auto flex-wrap justify-start gap-1 rounded-2xl p-1.5">
            {tabs.map((t) => (
              <TabsTrigger key={t.id} value={t.id} className="min-h-10 rounded-xl px-4 text-sm font-bold">
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {tabs.map((t) => (
            <TabsContent key={t.id} value={t.id}>
              <Suspense fallback={<p className="text-muted-foreground">Loading…</p>}>{t.el}</Suspense>
            </TabsContent>
          ))}
        </Tabs>
      </Section>
    </>
  );
}
