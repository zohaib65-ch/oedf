import { LayoutDashboardIcon } from "lucide-react";
import Link from "next/link";

import { PageHeader } from "@/components/portal/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SubmissionsChartLazy } from "@/features/dashboard/submissions-chart-lazy";
import { requireSession } from "@/server/auth/session";
import { getDashboardSummary } from "@/server/services/dashboard.service";

export default async function PortalOverviewPage() {
  const staff = await requireSession();
  const summary = await getDashboardSummary(staff);
  const scopeText =
    summary.scope === "ALL_OFFICES" ? "All offices at a glance." : "Your office at a glance.";

  return (
    <>
      <PageHeader title="Overview" description={scopeText} />
      {summary.metrics.length === 0 && !summary.submissionsByMonth ? (
        <EmptyState
          icon={LayoutDashboardIcon}
          title="Nothing to show yet"
          description="Figures for your modules appear here when they apply to your role and office."
        />
      ) : null}
      <section aria-label="Figures" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summary.metrics.map((metric) => (
          <Card key={metric.key} className={metric.isAlert ? "border-destructive" : undefined}>
            <CardHeader>
              <CardDescription>{metric.label}</CardDescription>
              <CardTitle className={metric.isAlert ? "text-3xl text-destructive" : "text-3xl"}>
                {metric.value}
                {metric.isAlert ? <span className="sr-only"> (needs attention)</span> : null}
              </CardTitle>
              {metric.href ? (
                <Link
                  href={metric.href}
                  className="text-sm font-semibold text-navy underline underline-offset-2"
                >
                  View<span className="sr-only"> {metric.label.toLowerCase()}</span>
                </Link>
              ) : null}
            </CardHeader>
          </Card>
        ))}
      </section>
      {summary.submissionsByMonth ? (
        <Card>
          <CardHeader>
            <CardTitle>Submissions per month</CardTitle>
            <CardDescription>Last 12 months, every form you can see.</CardDescription>
          </CardHeader>
          <CardContent>
            <SubmissionsChartLazy data={summary.submissionsByMonth} />
          </CardContent>
        </Card>
      ) : null}
      {summary.placements ? (
        <Card>
          <CardHeader>
            <CardTitle>Job placements</CardTitle>
            <CardDescription>This month and this year, Pakistan time.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Placements</TableHead>
                  <TableHead className="text-right">This month</TableHead>
                  <TableHead className="text-right">This year</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[
                  { key: "matched", label: "Candidates matched", ...summary.placements.matched },
                  {
                    key: "completed",
                    label: "Placements completed",
                    ...summary.placements.completed,
                  },
                ].map((row) => (
                  <TableRow key={row.key}>
                    <TableCell>{row.label}</TableCell>
                    <TableCell className="text-right tabular-nums">{row.thisMonth}</TableCell>
                    <TableCell className="text-right tabular-nums">{row.thisYear}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Link
              href="/portal/placements"
              className="mt-4 inline-block text-sm font-semibold text-navy underline underline-offset-2"
            >
              View job placements
            </Link>
          </CardContent>
        </Card>
      ) : null}
      {summary.submissionsByCategory && summary.submissionsByCategory.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Submissions by category</CardTitle>
            <CardDescription>This month and this year, Pakistan time.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">This month</TableHead>
                  <TableHead className="text-right">This year</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {summary.submissionsByCategory.map((category) => (
                  <TableRow key={category.key}>
                    <TableCell>
                      <Link
                        href={category.href}
                        className="font-semibold text-navy underline underline-offset-2"
                      >
                        {category.label}
                      </Link>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{category.thisMonth}</TableCell>
                    <TableCell className="text-right tabular-nums">{category.thisYear}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}
    </>
  );
}
