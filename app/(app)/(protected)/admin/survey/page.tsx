import { SurveyReport } from "@/components/survey/survey-report";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Survey Report — PHC DSS",
};

export default function AdminSurveyReportPage() {
  return (
    <div className="flex w-full flex-col gap-6">
      <SurveyReport />
    </div>
  );
}