import { createFileRoute, useParams } from "@tanstack/react-router";
import { StaffForm } from "@/components/StaffForm";
import { useAppData } from "@/lib/data";
import { AppShell } from "@/components/AppShell";
import { NeoCard } from "@/components/ui-x/NeoCard";

export const Route = createFileRoute("/_authenticated/staff/$id")({
  component: () => {
    const { id } = useParams({ from: "/staff/$id" });
    const { getStaffById, isLoading } = useAppData();
    const s = getStaffById(id);
    if (!s) return <AppShell title="Staff"><NeoCard>{isLoading ? "Loading…" : "Staff not found."}</NeoCard></AppShell>;
    return <StaffForm staff={s}/>;
  },
});
