import type { StaticImageData } from "next/image";
import authImage from "@/assets/auth-image.jpg";

export type PropertyStatus = "setup-in-progress" | "pms-ready";

export type Property = {
  id: string;
  name: string;
  type: string;
  location: string;
  code: string;
  role: string;
  status: PropertyStatus;
  isPublished: boolean;
  image?: StaticImageData;
};

export const properties: Property[] = [
  {
    id: "oceanview-apartments",
    name: "Oceanview Apartments",
    type: "Shortlet",
    location: "Victoria Island, Lagos",
    code: "STC-P-8K4D",
    role: "Property Manager",
    status: "setup-in-progress",
    isPublished: false,
    image: authImage,
  },
  {
    id: "grand-palace-hotel",
    name: "Grand Palace Hotel",
    type: "Hotel",
    location: "Ikeja, Lagos",
    code: "STC-P-3M7Q",
    role: "Front Desk",
    status: "pms-ready",
    isPublished: true,
    image: authImage,
  },
];

export function getProperty(id: string) {
  return properties.find((property) => property.id === id);
}
