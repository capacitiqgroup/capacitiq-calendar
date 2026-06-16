import { createFileRoute } from "@tanstack/react-router";
import { StaffForm } from "@/components/StaffForm";
export const Route = createFileRoute("/_authenticated/staff/new")({ component: () => <StaffForm/> });
