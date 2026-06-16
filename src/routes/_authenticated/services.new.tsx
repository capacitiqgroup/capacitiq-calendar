import { createFileRoute } from "@tanstack/react-router";
import { ServiceForm } from "@/components/ServiceForm";

export const Route = createFileRoute("/_authenticated/services/new")({ component: () => <ServiceForm/> });
