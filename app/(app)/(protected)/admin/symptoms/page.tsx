import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { buttonVariants } from "@/components/ui/button";
import { AdminDataCard, thBase, tdBase } from "@/components/admin/admin-data-card";
import { getAllSymptoms } from "@/lib/db";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Symptoms — PHC DSS",
};

export default async function AdminSymptomsPage() {
  const symptoms = await getAllSymptoms();
  const categories = [...new Set(symptoms.map((s) => s.category))];

  return (
    <div className="w-full">
      <PageHeader
        title="Symptom Catalog"
        description="Standardized symptom vocabulary used during consultation capture."
      >
        <Link href="/admin/symptoms" className={cn(buttonVariants({ variant: "default" }))}>
          <Plus className="h-4 w-4" /> Add symptom
        </Link>
      </PageHeader>

      <AdminDataCard
        title="Symptoms"
        meta={
          <span className="rounded-full bg-surface-container px-2 py-0.5 font-label-sm text-on-surface-variant">
            {symptoms.length} symptoms · {categories.length} categories
          </span>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className={thBase()}>Symptom</th>
                <th className={thBase()}>Category</th>
                <th className={thBase()}>Description</th>
                <th className={thBase("text-right")}>Status</th>
              </tr>
            </thead>
            <tbody>
              {symptoms.map((s) => (
                <tr
                  key={s.id}
                  className="border-b border-outline-variant/60 transition-colors last:border-0 hover:bg-surface-container-low"
                >
                  <td className={tdBase("font-headline-sm text-on-surface")}>
                    {s.name}
                  </td>
                  <td className={tdBase("font-medium text-on-surface")}>
                    {s.category}
                  </td>
                  <td className={tdBase()}>{s.description}</td>
                  <td className={tdBase("text-right")}>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary-container/30 px-2.5 py-0.5 font-label-sm font-medium text-on-secondary-container">
                      <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
                      Active
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminDataCard>
    </div>
  );
}