import { createFileRoute } from "@tanstack/react-router";
import { ContactForm } from "@/components/ContactForm";
export const Route = createFileRoute("/_authenticated/contacts/new")({ component: () => <ContactForm/> });
