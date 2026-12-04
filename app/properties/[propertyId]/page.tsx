import { redirect } from "next/navigation";

export const instant = false;

export default async function PropertyPage({
  params,
}: PageProps<"/properties/[propertyId]">) {
  const { propertyId } = await params;
  redirect(`/properties/${propertyId}/reservations`);
}
