import { createFileRoute, useParams } from "@tanstack/react-router";
import { ServiceForm } from "@/components/ServiceForm";
import { useAppData } from "@/lib/data";
import { AppShell } from "@/components/AppShell";
import { NeoCard } from "@/components/ui-x/NeoCard";

export const Route = createFileRoute("/_authenticated/services/$id")({
  component: () => {
    const { id } = useParams({ from: "/services/$id" });
    const { getServiceById, isLoading } = useAppData();
    const svc = getServiceById(id);
    if (!svc) {
      return <AppShell title="Service"><NeoCard>{isLoading ? "Loading…" : "Service not found."}</NeoCard></AppShell>;
    }
    return <ServiceForm service={svc}/>;
  },
});
