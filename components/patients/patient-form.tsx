"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "UNKNOWN"];

const patientSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  dateOfBirth: z.string().min(1, "Date of birth is required"),
  gender: z.enum(["MALE", "FEMALE", "OTHER"], {
    message: "Select a gender",
  }),
  phone: z.string().optional().or(z.literal("")),
  address: z.string().optional().or(z.literal("")),
  bloodGroup: z.enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "UNKNOWN"], {
    message: "Select a blood group",
  }),
  allergies: z.string().optional().or(z.literal("")),
  existingConditions: z.string().optional().or(z.literal("")),
});

type PatientFormValues = z.infer<typeof patientSchema>;

export function PatientForm() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState<"save" | "consult" | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PatientFormValues>({
    resolver: zodResolver(patientSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      dateOfBirth: "",
      gender: "MALE",
      phone: "",
      address: "",
      bloodGroup: "UNKNOWN",
      allergies: "",
      existingConditions: "",
    },
  });

  const onSubmit = (
    values: PatientFormValues,
    continueTo: "save" | "consult",
  ) => {
    setSubmitting(continueTo);
    const target = (values.firstName.charAt(0) + values.lastName.charAt(0)).toUpperCase();
    setTimeout(() => {
      if (continueTo === "consult") {
        router.push(
          `/consultations/new?patient=new&name=${encodeURIComponent(`${values.firstName} ${values.lastName}`)}&avatar=${target}`,
        );
      } else {
        router.push(
          `/patients?created=${encodeURIComponent(`${values.firstName} ${values.lastName}`)}`,
        );
      }
    }, 300);
  };

  const handleSave = handleSubmit((v) => onSubmit(v, "save"));
  const handleSaveAndConsult = handleSubmit((v) => onSubmit(v, "consult"));

  const field = (error: string | undefined) =>
    error ? (
      <p className="mt-1 text-xs font-label-sm text-error">{error}</p>
    ) : null;

  return (
    <form onSubmit={handleSave}>
      <Card>
        <CardContent className="space-y-6 pt-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="firstName">First name *</Label>
              <Input id="firstName" placeholder="John" {...register("firstName")} />
              {field(errors.firstName?.message)}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lastName">Last name *</Label>
              <Input id="lastName" placeholder="Doe" {...register("lastName")} />
              {field(errors.lastName?.message)}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="dateOfBirth">Date of birth *</Label>
              <Input id="dateOfBirth" type="date" {...register("dateOfBirth")} />
              {field(errors.dateOfBirth?.message)}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="gender">Gender *</Label>
              <Select id="gender" {...register("gender")}>
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
              </Select>
              {field(errors.gender?.message)}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="phone">Phone number</Label>
              <Input id="phone" placeholder="+234 801 234 5678" {...register("phone")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bloodGroup">Blood group</Label>
              <Select id="bloodGroup" {...register("bloodGroup")}>
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="address">Address</Label>
            <Input id="address" placeholder="Street, Area, City" {...register("address")} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="allergies">Allergies</Label>
            <Textarea
              id="allergies"
              placeholder="e.g. Penicillin, sulfa drugs…"
              rows={2}
              {...register("allergies")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="existingConditions">Existing conditions</Label>
            <Textarea
              id="existingConditions"
              placeholder="e.g. Asthma, hypertension, diabetes…"
              rows={2}
              {...register("existingConditions")}
            />
          </div>
        </CardContent>
      </Card>

      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Link
          href="/patients"
          className={cn(buttonVariants({ variant: "ghost" }))}
        >
          Cancel
        </Link>
        <Button
          type="submit"
          variant="secondary"
          disabled={submitting !== null}
          onClick={(e) => {
            e.preventDefault();
            handleSave();
          }}
        >
          {submitting === "save" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : null}
          Save patient
        </Button>
        <Button
          type="button"
          disabled={submitting !== null}
          onClick={(e) => {
            e.preventDefault();
            handleSaveAndConsult();
          }}
        >
          {submitting === "consult" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : null}
          Save &amp; start consultation
        </Button>
      </div>
    </form>
  );
}