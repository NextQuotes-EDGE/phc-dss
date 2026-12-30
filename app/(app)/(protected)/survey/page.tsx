import { SurveyForm } from "@/components/survey/survey-form";

export const metadata = {
  title: "Usability Survey — PHC DSS",
};

export default function SurveyPage() {
  return (
    <div className="flex w-full flex-col gap-6">
      <SurveyForm />
    </div>
  );
}