import { readSession } from "@/lib/auth";
import { getAllUsers, getAllFacilities, getConsultationCounts } from "@/lib/db";
import { UsersManager } from "@/components/admin/users-manager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Users — PHC DSS",
};

export default async function AdminUsersPage() {
  const [users, facilities, consultationCounts, session] = await Promise.all([
    getAllUsers(),
    getAllFacilities(),
    getConsultationCounts(),
    readSession(),
  ]);
  return (
    <UsersManager
      users={users}
      facilities={facilities}
      consultationCounts={consultationCounts}
      currentUserId={session?.id ?? ""}
    />
  );
}